import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { brl, fmtDate } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, ErrorBox, Label, Loading, Muted, Progress, Screen } from "@/components/ui";
import { C } from "@/theme";

type Credit = { id: string; label: string; total: number; used: number; expiresAt: string | null };
type Coupon = { code: string; description: string; expiresAt: string | null; usable: boolean };
type Order = { id: string; number: number; totalCents: number; statusLabel: string; createdAt: string; trackingCode: string | null };

export default function Pacotes() {
  const credits = useApi<{ items: Credit[] }>("credits");
  const coupons = useApi<{ items: Coupon[] }>("coupons");
  const orders = useApi<{ items: Order[] }>("orders");
  const reload = () => (credits.reload(), coupons.reload(), orders.reload());

  return (
    <Screen onRefresh={reload} refreshing={credits.loading && !!credits.data}>
      <ErrorBox msg={credits.error} />
      <Label>Meus pacotes</Label>
      {credits.loading && !credits.data ? <Loading /> : null}
      {credits.data?.items.length === 0 ? (
        <Card tone="soft">
          <Text style={{ fontWeight: "800", color: C.ink }}>Você ainda não tem pacotes</Text>
          <Muted>Compre na loja; depois do pagamento as sessões aparecem aqui para agendar.</Muted>
          <View style={{ flexDirection: "row" }}>
            <Button small title="Ver pacotes na loja" variant="brand" onPress={() => router.push("/loja")} />
          </View>
        </Card>
      ) : null}
      {credits.data?.items.map((c) => {
        const left = c.total - c.used;
        return (
          <Card key={c.id}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: C.ink }}>{c.label}</Text>
            <Progress value={c.used / c.total} />
            <Muted>
              {left} de {c.total} sessões disponíveis{c.expiresAt ? ` · até ${fmtDate(c.expiresAt)}` : ""}
            </Muted>
            {left > 0 && (
              <View style={{ flexDirection: "row" }}>
                <Button small title={`Agendar sessão (${left} ${left === 1 ? "restante" : "restantes"})`} onPress={() => router.push(`/agendar?mode=pacotes&credito=${c.id}`)} />
              </View>
            )}
          </Card>
        );
      })}

      <Label>Cupons e prêmios</Label>
      {coupons.data?.items.length === 0 ? <Muted>Nenhum cupom por aqui ainda.</Muted> : null}
      {coupons.data?.items.map((c) => (
        <Card key={c.code} tone={c.usable ? "accent" : "white"} style={{ opacity: c.usable ? 1 : 0.55 }}>
          <Text selectable style={{ fontSize: 22, fontWeight: "800", color: C.brand, letterSpacing: 1 }}>{c.code}</Text>
          <Text style={{ color: C.ink }}>{c.description}</Text>
          <Muted>{c.usable ? (c.expiresAt ? `Válido até ${fmtDate(c.expiresAt)}` : "Sem validade") : "Usado ou expirado"}</Muted>
        </Card>
      ))}

      <Label>Pedidos da loja</Label>
      {orders.data?.items.length === 0 ? <Muted>Nenhum pedido.</Muted> : null}
      {orders.data?.items.map((o) => (
        <Pressable key={o.id} onPress={() => router.push(`/pedido?id=${o.id}`)} accessibilityRole="button" style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line, flexDirection: "row", justifyContent: "space-between" }}>
          <View>
            <Text style={{ fontWeight: "800", color: C.ink }}>Pedido #{o.number}</Text>
            <Muted>
              {fmtDate(o.createdAt)} · {o.statusLabel}
              {o.trackingCode ? ` · rastreio ${o.trackingCode}` : ""}
            </Muted>
          </View>
          <Text style={{ fontWeight: "800", color: C.ink }}>{brl(o.totalCents)}</Text>
        </Pressable>
      ))}
    </Screen>
  );
}
