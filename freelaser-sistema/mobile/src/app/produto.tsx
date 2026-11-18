import { useState } from "react";
import { Alert, Image, ScrollView, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { api, brl, imgUrl } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Chip, ErrorBox, Label, Loading, Muted, Screen, Title } from "@/components/ui";
import { C } from "@/theme";

type Product = {
  id: string;
  name: string;
  description: string;
  images: string[];
  type: "PHYSICAL" | "PACKAGE" | "GIFT_CARD";
  sessions: number | null;
  priceCents: number;
  finalCents: number;
  stock: number;
  variants: { id: string; name: string; finalCents: number; stock: number }[];
};

export default function Produto() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error, loading } = useApi<{ product: Product }>(slug ? `shop/product?slug=${slug}` : null);
  const [variant, setVariant] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  if (!data) return <Screen><ErrorBox msg={error} /></Screen>;
  const p = data.product;
  const v = p.variants.find((x) => x.id === variant);
  const price = v?.finalCents ?? p.finalCents;
  const stock = v ? v.stock : p.stock;
  const needsVariant = p.variants.length > 0 && !v;

  async function add() {
    setBusy(true);
    setErr(null);
    try {
      await api("cart", { method: "POST", body: { productId: p.id, variantId: v?.id ?? null, qty } });
      Alert.alert("Adicionado ao carrinho", p.name, [
        { text: "Continuar comprando", style: "cancel" },
        { text: "Ver carrinho", onPress: () => router.push("/carrinho") },
      ]);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: p.name }} />
      <Screen>
        {p.images.length ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ borderRadius: 20 }}>
            {p.images.map((src) => (
              <Image key={src} source={{ uri: imgUrl(src)! }} style={{ width: 340, aspectRatio: 1, borderRadius: 20, marginRight: 10, backgroundColor: C.brandSoft }} resizeMode="cover" accessibilityIgnoresInvertColors />
            ))}
          </ScrollView>
        ) : null}
        <Title size={26}>{p.name}</Title>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}>
          <Text style={{ fontSize: 26, fontWeight: "800", color: C.brand }}>{brl(price)}</Text>
          {!v && p.finalCents < p.priceCents ? <Text style={{ color: C.muted, textDecorationLine: "line-through" }}>{brl(p.priceCents)}</Text> : null}
        </View>
        {p.type === "PACKAGE" && p.sessions ? <Muted>{p.sessions} sessões viram créditos na sua conta depois do pagamento.</Muted> : null}
        {p.type === "GIFT_CARD" ? <Muted>Você recebe um código de vale-presente para dar a quem quiser.</Muted> : null}

        {p.variants.length ? (
          <>
            <Label>Opção</Label>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {p.variants.map((x) => (
                <Chip key={x.id} label={x.stock > 0 ? x.name : `${x.name} (esgotado)`} on={variant === x.id} onPress={() => x.stock > 0 && setVariant(x.id)} />
              ))}
            </View>
          </>
        ) : null}

        <Label>Quantidade</Label>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Button small variant="ghost" title="–" onPress={() => setQty(Math.max(1, qty - 1))} />
          <Text style={{ fontSize: 20, fontWeight: "800", color: C.ink, minWidth: 30, textAlign: "center" }} accessibilityLabel={`Quantidade ${qty}`}>{qty}</Text>
          <Button small variant="ghost" title="+" onPress={() => setQty(Math.min(20, stock, qty + 1))} />
        </View>

        <ErrorBox msg={err} />
        <Button title={stock <= 0 ? "Esgotado" : needsVariant ? "Escolha uma opção" : "Adicionar ao carrinho"} onPress={add} loading={busy} disabled={stock <= 0 || needsVariant} />

        <Label>Descrição</Label>
        <Text style={{ color: C.ink, lineHeight: 22 }}>{p.description}</Text>
      </Screen>
    </>
  );
}
