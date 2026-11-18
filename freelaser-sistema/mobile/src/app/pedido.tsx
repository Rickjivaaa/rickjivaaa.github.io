import { useState } from "react";
import { Linking, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { api, brl, fmtDateTime } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, ErrorBox, Label, Loading, Muted, Screen, Title } from "@/components/ui";
import { C } from "@/theme";

type Order = {
  id: string;
  number: number;
  status: string;
  statusLabel: string;
  channel: string;
  createdAt: string;
  subtotalCents: number;
  discountCents: number;
  cashbackUsedCents: number;
  shippingCents: number;
  totalCents: number;
  shippingLabel: string;
  trackingCode: string | null;
  hasPackage: boolean;
  items: { name: string; qty: number; unitCents: number }[];
  simulated: boolean;
};

export default function Pedido() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useApi<{ order: Order }>(id ? `orders/${id}` : null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  if (!data) return <Screen><ErrorBox msg={error} /></Screen>;
  const o = data.order;
  const waiting = o.status === "AWAITING_PAYMENT";

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const simulate = (method: string) =>
    run(async () => {
      await api(`orders/${o.id}/simulate-pay`, { method: "POST", body: { method } });
      await reload();
    });
  const pay = () =>
    run(async () => {
      const r = await api<{ payUrl: string | null }>(`orders/${o.id}/pay`, { method: "POST" });
      if (r.payUrl) Linking.openURL(r.payUrl);
    });

  return (
    <>
      <Stack.Screen options={{ title: `Pedido #${o.number}` }} />
      <Screen onRefresh={reload} refreshing={loading}>
        <Card tone={waiting ? "accent" : o.status === "PAID" ? "soft" : "white"}>
          <Text style={{ fontSize: 12, fontWeight: "800", letterSpacing: 1.2, color: C.brand }}>STATUS</Text>
          <Title size={24}>{o.statusLabel}</Title>
          <Muted>{fmtDateTime(o.createdAt)}</Muted>
          {o.trackingCode ? <Text selectable style={{ fontWeight: "700", color: C.ink }}>Rastreio: {o.trackingCode}</Text> : null}
        </Card>

        {waiting && o.simulated ? (
          <Card>
            <Text style={{ fontWeight: "800", color: C.ink }}>Pagamento de teste</Text>
            <Muted>O Mercado Pago ainda não está configurado. Escolha uma forma para simular o pagamento.</Muted>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              <Button small title="Pix" variant="brand" onPress={() => simulate("pix")} loading={busy} />
              <Button small title="Cartão" variant="ghost" onPress={() => simulate("cartao")} />
              <Button small title="Boleto" variant="ghost" onPress={() => simulate("boleto")} />
            </View>
          </Card>
        ) : null}
        {waiting && !o.simulated ? <Button title="Pagar agora" variant="brand" onPress={pay} loading={busy} /> : null}
        <ErrorBox msg={err} />

        {o.status === "PAID" && o.hasPackage ? <Button title="Agendar minhas sessões" onPress={() => router.push("/pacotes")} /> : null}

        <Label>Itens</Label>
        <Card>
          {o.items.map((i, n) => (
            <View key={n} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
              <Text style={{ flex: 1, color: C.ink }}>
                {i.qty}× {i.name}
              </Text>
              <Text style={{ fontWeight: "700", color: C.ink }}>{brl(i.unitCents * i.qty)}</Text>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: C.line }} />
          <Line k="Subtotal" v={brl(o.subtotalCents)} />
          {o.discountCents ? <Line k="Desconto" v={`– ${brl(o.discountCents)}`} /> : null}
          {o.cashbackUsedCents ? <Line k="Free Cash usado" v={`– ${brl(o.cashbackUsedCents)}`} /> : null}
          {o.shippingCents ? <Line k="Frete" v={brl(o.shippingCents)} /> : null}
          <Line k="Total" v={brl(o.totalCents)} strong />
          <Muted>{o.shippingLabel}</Muted>
        </Card>
      </Screen>
    </>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: C.ink, fontWeight: strong ? "800" : "500" }}>{k}</Text>
      <Text style={{ color: strong ? C.brand : C.ink, fontWeight: "800" }}>{v}</Text>
    </View>
  );
}
