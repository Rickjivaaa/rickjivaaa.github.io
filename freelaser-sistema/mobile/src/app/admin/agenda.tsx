import { useState } from "react";
import { Alert, Linking, Platform, Text, View } from "react-native";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { STATUS_LABEL } from "@/lib/types";
import { Button, Card, Chip, ErrorBox, Loading, Muted, Screen, Title } from "@/components/ui";
import { C } from "@/theme";

type Item = { id: string; time: string; who: string; phone: string | null; what: string; unit: string; status: string; usesCredit: boolean };

const shift = (d: string, n: number) => new Date(new Date(`${d}T12:00:00-03:00`).getTime() + n * 864e5 - 3 * 3600e3).toISOString().slice(0, 10);
const today = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const label = (d: string) => new Date(`${d}T12:00:00-03:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", timeZone: "America/Bahia" });

const ACTIONS = [
  { s: "CONFIRMED", t: "Confirmar", v: "brand" as const },
  { s: "DONE", t: "Concluído", v: "accent" as const },
  { s: "NO_SHOW", t: "Faltou", v: "ghost" as const },
  { s: "CANCELED", t: "Cancelar", v: "danger" as const },
];

export default function AdminAgenda() {
  const [date, setDate] = useState(today());
  const [unit, setUnit] = useState("");
  const units = useApi<{ units: { slug: string; name: string }[] }>("config");
  const { data, error, loading, reload } = useApi<{ items: Item[] }>(`admin/agenda?date=${date}${unit ? `&unit=${unit}` : ""}`);
  const [busy, setBusy] = useState<string | null>(null);

  async function setStatus(a: Item, s: string) {
    if (s === "CANCELED") {
      const ok = Platform.OS === "web" ? (globalThis.confirm?.(`Cancelar o horário de ${a.who}?`) ?? true) : await new Promise<boolean>((r) => Alert.alert("Cancelar", `Cancelar o horário de ${a.who}?`, [{ text: "Não", onPress: () => r(false) }, { text: "Sim", style: "destructive", onPress: () => r(true) }]));
      if (!ok) return;
    }
    setBusy(a.id);
    try {
      await api(`admin/appointments/${a.id}/status`, { method: "POST", body: { status: s } });
      await reload();
    } catch (e) {
      Alert.alert("Erro", (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading && !!data}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Button small title="‹" variant="ghost" onPress={() => setDate(shift(date, -1))} />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Title size={18}>{label(date)}</Title>
        </View>
        <Button small title="›" variant="ghost" onPress={() => setDate(shift(date, 1))} />
      </View>
      {date !== today() && <Button small title="Voltar para hoje" variant="ghost" onPress={() => setDate(today())} />}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Chip label="Todas" on={!unit} onPress={() => setUnit("")} />
        {units.data?.units.map((u) => (
          <Chip key={u.slug} label={u.name} on={unit === u.slug} onPress={() => setUnit(u.slug)} />
        ))}
      </View>
      <ErrorBox msg={error} />
      {loading && !data ? <Loading /> : null}
      {data?.items.length === 0 ? <Muted>Agenda livre neste dia.</Muted> : null}
      {data?.items.map((a) => (
        <Card key={a.id} style={{ opacity: a.status === "CANCELED" ? 0.55 : 1, borderLeftWidth: 5, borderLeftColor: a.status === "CONFIRMED" ? C.success : a.status === "PENDING" ? C.accent : C.line }}>
          <Text style={{ fontWeight: "800", fontSize: 17, color: C.ink }}>
            {a.time} · {a.who}
          </Text>
          <Muted>
            {a.what} · {a.unit}
            {a.usesCredit ? " · crédito" : ""}
          </Muted>
          <Text style={{ fontWeight: "700", color: C.brand }}>{STATUS_LABEL[a.status]}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {ACTIONS.filter((x) => x.s !== a.status).map((x) => (
              <Button key={x.s} small title={x.t} variant={x.v} loading={busy === a.id} onPress={() => setStatus(a, x.s)} />
            ))}
            {a.phone && <Button small title="WhatsApp" variant="ghost" onPress={() => Linking.openURL(`https://wa.me/55${a.phone}`)} />}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
