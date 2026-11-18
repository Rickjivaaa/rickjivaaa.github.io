import { useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";
import { api, brl, fmtDateTime } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, Chip, ErrorBox, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Order = { id: string; number: number; customer: string; totalCents: number; status: string; statusLabel: string; shipping: string; trackingCode: string | null; createdAt: string; items: string[] };
const FLOW = ["PAID", "PREPARING", "SHIPPED", "DELIVERED"];

function OrderCard({ o, statuses, onSaved }: { o: Order; statuses: Record<string, string>; onSaved: () => void }) {
  const [status, setStatus] = useState(o.status);
  const [tracking, setTracking] = useState(o.trackingCode ?? "");
  const [busy, setBusy] = useState(false);
  const dirty = status !== o.status || tracking !== (o.trackingCode ?? "");

  async function save() {
    setBusy(true);
    try {
      await api(`admin/orders/${o.id}`, { method: "POST", body: { status, trackingCode: tracking } });
      onSaved();
    } catch (e) {
      Alert.alert("Erro", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const options = o.status === "AWAITING_PAYMENT" ? ["AWAITING_PAYMENT", "CANCELED"] : [...FLOW, "CANCELED"];
  return (
    <Card>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ fontWeight: "800", fontSize: 17, color: C.ink }}>#{o.number} · {o.customer}</Text>
        <Text style={{ fontWeight: "800", color: C.ink }}>{brl(o.totalCents)}</Text>
      </View>
      <Muted>
        {fmtDateTime(o.createdAt)} · {o.shipping}
      </Muted>
      <Muted>{o.items.join(" · ")}</Muted>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {options.map((s) => (
          <Chip key={s} label={statuses[s]} on={status === s} onPress={() => setStatus(s)} />
        ))}
      </View>
      {o.status === "AWAITING_PAYMENT" && <Muted>O pagamento é confirmado automaticamente pelo Mercado Pago.</Muted>}
      <TextInput
        value={tracking}
        onChangeText={setTracking}
        placeholder="Código de rastreio (opcional)"
        placeholderTextColor="#8A8A90"
        autoCapitalize="characters"
        accessibilityLabel="Código de rastreio"
        style={{ borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, minHeight: 46, backgroundColor: C.white, color: C.ink }}
      />
      {dirty && <Button small title="Salvar e avisar o cliente" variant="brand" loading={busy} onPress={save} />}
    </Card>
  );
}

export default function AdminPedidos() {
  const [filter, setFilter] = useState("PAID");
  const { data, error, loading, reload } = useApi<{ statuses: Record<string, string>; items: Order[] }>(`admin/orders${filter ? `?status=${filter}` : ""}`);
  const filters = [["PAID", "Pagos"], ["PREPARING", "Separando"], ["SHIPPED", "Enviados"], ["AWAITING_PAYMENT", "Aguardando"], ["", "Todos"]];
  return (
    <Screen onRefresh={reload} refreshing={loading && !!data}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {filters.map(([k, l]) => (
          <Chip key={k || "all"} label={l} on={filter === k} onPress={() => setFilter(k)} />
        ))}
      </View>
      <ErrorBox msg={error} />
      {loading && !data ? <Loading /> : null}
      {data?.items.length === 0 ? <Muted>Nenhum pedido aqui.</Muted> : null}
      {data?.items.map((o) => (
        <OrderCard key={`${o.id}-${o.status}-${o.trackingCode}`} o={o} statuses={data.statuses} onSaved={reload} />
      ))}
    </Screen>
  );
}
