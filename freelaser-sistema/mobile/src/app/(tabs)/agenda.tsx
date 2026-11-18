import { useState } from "react";
import { Alert, Platform, Text, View } from "react-native";
import { router } from "expo-router";
import { api, fmtDateTime } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { STATUS_LABEL } from "@/lib/types";
import { Button, Card, ErrorBox, Label, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Item = { id: string; startsAt: string; status: string; what: string; unit: string; usesCredit: boolean };

function confirm(msg: string): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(globalThis.confirm?.(msg) ?? true);
  return new Promise((res) => Alert.alert("Confirmar", msg, [{ text: "Não", style: "cancel", onPress: () => res(false) }, { text: "Sim", style: "destructive", onPress: () => res(true) }]));
}

export default function Agenda() {
  const { data, error, loading, reload } = useApi<{ cancelMinHours: number; items: Item[] }>("appointments");
  const [now] = useState(() => Date.now());
  const upcoming = (data?.items ?? []).filter((a) => new Date(a.startsAt).getTime() > now && (a.status === "PENDING" || a.status === "CONFIRMED")).reverse();
  const history = (data?.items ?? []).filter((a) => !upcoming.includes(a));

  async function cancel(a: Item) {
    if (!(await confirm(`Cancelar ${a.what} em ${fmtDateTime(a.startsAt)}?`))) return;
    try {
      await api(`appointments/${a.id}/cancel`, { method: "POST" });
      reload();
    } catch (e) {
      Alert.alert("Não foi possível cancelar", (e as Error).message);
    }
  }

  const canChange = (a: Item) => new Date(a.startsAt).getTime() - now >= (data?.cancelMinHours ?? 24) * 3600e3;

  return (
    <Screen onRefresh={reload} refreshing={loading && !!data}>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Button title="Sessão do pacote" onPress={() => router.push("/agendar?mode=pacotes")} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Avaliação grátis" variant="ghost" onPress={() => router.push("/agendar?mode=avaliacao")} />
        </View>
      </View>
      <ErrorBox msg={error} />
      {loading && !data ? <Loading /> : null}

      <Label>Próximos</Label>
      {upcoming.length === 0 && data ? <Muted>Nenhum agendamento futuro.</Muted> : null}
      {upcoming.map((a) => (
        <Card key={a.id}>
          <Text style={{ fontSize: 20, fontWeight: "800", color: C.ink }}>{fmtDateTime(a.startsAt)}</Text>
          <Text style={{ color: C.ink }}>{a.what}</Text>
          <Muted>
            {a.unit} · {STATUS_LABEL[a.status]}
            {a.usesCredit ? " · usa crédito do pacote" : ""}
          </Muted>
          {canChange(a) ? (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button small title="Remarcar" variant="ghost" onPress={() => router.push(`/agendar?remarcar=${a.id}`)} />
              <Button small title="Cancelar" variant="danger" onPress={() => cancel(a)} />
            </View>
          ) : (
            <Muted>Alterações com menos de {data?.cancelMinHours}h: fale pelo WhatsApp.</Muted>
          )}
        </Card>
      ))}

      <Label>Histórico</Label>
      {history.length === 0 && data ? <Muted>Ainda não há histórico.</Muted> : null}
      {history.map((a) => (
        <View key={a.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }}>
          <Text style={{ fontWeight: "700", color: C.ink }}>{fmtDateTime(a.startsAt)} · {a.what}</Text>
          <Muted>
            {a.unit} · {STATUS_LABEL[a.status]}
          </Muted>
        </View>
      ))}
    </Screen>
  );
}
