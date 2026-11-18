import { useCallback, useState } from "react";
import { Image, Linking, Switch, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { api, brl, imgUrl } from "@/lib/api";
import { Button, Card, Chip, ErrorBox, Field, Label, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Address = { id: string; label: string; street: string; number: string; district: string; city: string; cep: string; isDefault: boolean };
type Preview = {
  items: { id: string; name: string; image: string | null; unitCents: number; qty: number; stock: number; physical: boolean }[];
  shipping: { id: string; label: string; cents: number; days?: number }[];
  shippingId: string | null;
  addressId: string | null;
  totals: { subtotal: number; discount: number; shipping: number; cashback: number; total: number; couponError: string | null; needsShipping: boolean };
  cashback: { enabled: boolean; name: string; balance: number; usable: number; earnCents: number; earnPercent: number };
  addresses: Address[];
};

/** Carrinho e checkout do app. Valores sempre calculados no servidor; o Free Cash só pode ser usado aqui. */
export default function Carrinho() {
  const [data, setData] = useState<Preview | null>(null);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [shippingId, setShippingId] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const [useCash, setUseCash] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (patch: { addressId?: string | null; shippingId?: string | null; coupon?: string; useCash?: boolean } = {}) => {
      const st = { addressId, shippingId, coupon, useCash, ...patch };
      try {
        const p = await api<Preview>("checkout/preview", { method: "POST", body: { addressId: st.addressId, shippingId: st.shippingId, coupon: st.coupon, useCashback: st.useCash } });
        setData(p);
        setAddressId(p.addressId);
        setShippingId(p.shippingId);
        setErr(null);
      } catch (e) {
        setErr((e as Error).message);
      }
    },
    [addressId, shippingId, coupon, useCash],
  );

  useFocusEffect(
    useCallback(() => {
      load();
      // recarrega só ao entrar na tela; as mudanças chamam load() com o novo valor
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  async function qty(id: string, n: number) {
    await api(`cart/${id}`, { method: "POST", body: { qty: n } }).catch(() => {});
    load();
  }

  async function finish() {
    if (!data) return;
    setBusy(true);
    setErr(null);
    try {
      const pickup = shippingId?.startsWith("pickup:") || shippingId === "digital";
      const r = await api<{ orderId: string; payUrl: string | null }>("checkout", {
        method: "POST",
        body: { shippingId, addressId: pickup ? undefined : (addressId ?? undefined), coupon: coupon || undefined, useCashback: useCash },
      });
      if (r.payUrl) Linking.openURL(r.payUrl);
      router.replace(`/pedido?id=${r.orderId}`);
    } catch (e) {
      setErr((e as Error).message);
      load();
    } finally {
      setBusy(false);
    }
  }

  if (!data) return err ? <Screen><ErrorBox msg={err} /></Screen> : <Loading />;
  if (!data.items.length)
    return (
      <Screen>
        <Card tone="soft">
          <Text style={{ fontWeight: "800", fontSize: 18, color: C.ink }}>Seu carrinho está vazio</Text>
          <Muted>O carrinho é o mesmo do site: o que você adicionar lá aparece aqui.</Muted>
          <View style={{ flexDirection: "row" }}>
            <Button small title="Ver a loja" variant="brand" onPress={() => router.replace("/loja")} />
          </View>
        </Card>
      </Screen>
    );

  const t = data.totals;
  const delivery = data.shipping.filter((s) => !s.id.startsWith("pickup:") && s.id !== "digital");
  const pickups = data.shipping.filter((s) => s.id.startsWith("pickup:"));
  const ready = !!shippingId && (!t.needsShipping || shippingId.startsWith("pickup:") || !!addressId);

  return (
    <Screen>
      <Label>Itens</Label>
      {data.items.map((i) => (
        <Card key={i.id} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          {imgUrl(i.image) ? <Image source={{ uri: imgUrl(i.image)! }} style={{ width: 60, height: 60, borderRadius: 12 }} /> : null}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontWeight: "700", color: C.ink }}>{i.name}</Text>
            <Text style={{ color: C.brand, fontWeight: "800" }}>{brl(i.unitCents * i.qty)}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Button small variant="ghost" title={i.qty === 1 ? "Remover" : "–"} onPress={() => qty(i.id, i.qty - 1)} />
              <Text style={{ fontWeight: "800", color: C.ink }}>{i.qty}</Text>
              <Button small variant="ghost" title="+" onPress={() => qty(i.id, i.qty + 1)} />
            </View>
          </View>
        </Card>
      ))}

      {t.needsShipping && (
        <>
          <Label>Entrega</Label>
          {pickups.map((s) => (
            <Chip key={s.id} label={s.label} on={shippingId === s.id} onPress={() => load({ shippingId: s.id })} />
          ))}
          {data.addresses.length ? (
            <>
              <Muted>Ou receba em casa:</Muted>
              {data.addresses.map((a) => (
                <Chip key={a.id} label={`${a.label}: ${a.street}, ${a.number} — ${a.city}`} on={addressId === a.id && !shippingId?.startsWith("pickup:")} onPress={() => load({ addressId: a.id, shippingId: null })} />
              ))}
              {addressId &&
                delivery.map((s) => (
                  <Chip key={s.id} label={`${s.label} · ${s.cents ? brl(s.cents) : "grátis"}${s.days ? ` · ${s.days} dias` : ""}`} on={shippingId === s.id} onPress={() => load({ shippingId: s.id })} />
                ))}
            </>
          ) : null}
          <Button small variant="ghost" title="Cadastrar endereço" onPress={() => router.push("/conta/enderecos")} />
        </>
      )}

      <Label>Cupom</Label>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
        <View style={{ flex: 1 }}>
          <Field label="Código" value={couponInput} onChangeText={setCouponInput} autoCapitalize="characters" error={coupon && t.couponError ? t.couponError : undefined} />
        </View>
        <Button small variant="brand" title="Aplicar" onPress={() => (setCoupon(couponInput.trim()), load({ coupon: couponInput.trim() }))} />
      </View>

      {data.cashback.enabled && (
        <Card tone="soft">
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "800", color: C.ink }}>Usar {data.cashback.name}</Text>
              <Muted>
                Saldo {brl(data.cashback.balance)}
                {data.cashback.balance > 0 ? ` · até ${brl(data.cashback.usable)} neste pedido` : ""}
              </Muted>
            </View>
            <Switch value={useCash} disabled={data.cashback.usable <= 0} onValueChange={(v) => (setUseCash(v), load({ useCash: v }))} trackColor={{ true: C.brand, false: C.line }} thumbColor={C.white} accessibilityLabel={`Usar ${data.cashback.name}`} />
          </View>
          {data.cashback.earnCents > 0 ? <Text style={{ color: C.success, fontWeight: "700" }}>Esta compra devolve {brl(data.cashback.earnCents)} de {data.cashback.name}.</Text> : null}
        </Card>
      )}

      <Card>
        <Row k="Subtotal" v={brl(t.subtotal)} />
        {t.discount ? <Row k="Desconto do cupom" v={`– ${brl(t.discount)}`} /> : null}
        {t.cashback ? <Row k={data.cashback.name} v={`– ${brl(t.cashback)}`} /> : null}
        {t.needsShipping ? <Row k="Frete" v={shippingId ? (t.shipping ? brl(t.shipping) : "grátis") : "escolha acima"} /> : null}
        <Row k="Total" v={brl(t.total)} strong />
      </Card>

      <ErrorBox msg={err} />
      <Button title="Finalizar e pagar" variant="brand" onPress={finish} loading={busy} disabled={!ready} />
      <Muted>Pagamento por Pix, cartão ou boleto pelo Mercado Pago.</Muted>
    </Screen>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: C.ink, fontWeight: strong ? "800" : "500", fontSize: strong ? 18 : 15 }}>{k}</Text>
      <Text style={{ color: strong ? C.brand : C.ink, fontWeight: "800", fontSize: strong ? 18 : 15 }}>{v}</Text>
    </View>
  );
}
