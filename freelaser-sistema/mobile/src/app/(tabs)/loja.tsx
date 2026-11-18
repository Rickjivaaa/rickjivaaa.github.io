import { useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { router, Stack } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { brl, imgUrl } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Chip, ErrorBox, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Item = { slug: string; name: string; image: string | null; priceCents: number; finalCents: number; type: string; soldOut: boolean };
type Shop = { categories: { slug: string; name: string }[]; active: string | null; items: Item[] };
type Rewards = { name: string; cashbackEnabled: boolean; cashbackPercent: number; cashCents: number };

/** Loja dentro do app: mesmo catálogo e mesmo carrinho do site. Compras aqui geram Free Cash. */
export default function Loja() {
  const [cat, setCat] = useState<string | null>(null);
  const shop = useApi<Shop>(`shop${cat ? `?cat=${cat}` : ""}`);
  const rw = useApi<Rewards>("rewards");
  const active = cat ?? shop.data?.active;

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <CartButton /> }} />
      <Screen onRefresh={() => (shop.reload(), rw.reload())} refreshing={shop.loading && !!shop.data}>
        {rw.data?.cashbackEnabled ? (
          <Pressable onPress={() => router.push("/recompensas")} accessibilityRole="button" style={{ flexDirection: "row", gap: 10, alignItems: "center", backgroundColor: C.brandSoft, padding: 14, borderRadius: 16 }}>
            <Ionicons name="wallet-outline" size={22} color={C.brand} />
            <Text style={{ flex: 1, color: C.ink, fontWeight: "600" }}>
              Comprando pelo app, {rw.data.cashbackPercent}% volta como <Text style={{ fontWeight: "800", color: C.brand }}>{rw.data.name}</Text>. Seu saldo: {brl(rw.data.cashCents)}
            </Text>
          </Pressable>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {shop.data?.categories.map((c) => (
            <Chip key={c.slug} label={c.name} on={active === c.slug} onPress={() => setCat(c.slug)} />
          ))}
        </ScrollView>

        <ErrorBox msg={shop.error} />
        {shop.loading && !shop.data ? <Loading /> : null}
        {shop.data && !shop.data.items.length ? <Muted>Nada nesta categoria por enquanto.</Muted> : null}

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {shop.data?.items.map((p) => (
            <Pressable key={p.slug} onPress={() => router.push(`/produto?slug=${p.slug}`)} accessibilityRole="button" accessibilityLabel={`${p.name}, ${brl(p.finalCents)}`} style={{ width: "47.5%", backgroundColor: C.white, borderRadius: 18, overflow: "hidden", opacity: p.soldOut ? 0.6 : 1 }}>
              {imgUrl(p.image) ? <Image source={{ uri: imgUrl(p.image)! }} style={{ width: "100%", aspectRatio: 1, backgroundColor: C.brandSoft }} resizeMode="cover" /> : <View style={{ width: "100%", aspectRatio: 1, backgroundColor: C.brandSoft }} />}
              <View style={{ padding: 12, gap: 4 }}>
                <Text numberOfLines={2} style={{ fontWeight: "700", color: C.ink, minHeight: 36 }}>{p.name}</Text>
                {p.finalCents < p.priceCents ? <Text style={{ color: C.muted, fontSize: 12, textDecorationLine: "line-through" }}>{brl(p.priceCents)}</Text> : null}
                <Text style={{ fontWeight: "800", color: C.brand, fontSize: 16 }}>{p.soldOut ? "Esgotado" : brl(p.finalCents)}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </Screen>
    </>
  );
}

export function CartButton() {
  return (
    <Pressable onPress={() => router.push("/carrinho")} accessibilityRole="button" accessibilityLabel="Carrinho" style={{ padding: 10, marginRight: 6 }}>
      <Ionicons name="bag-outline" size={24} color={C.brand} />
    </Pressable>
  );
}
