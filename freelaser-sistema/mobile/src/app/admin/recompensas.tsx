import { useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, ErrorBox, Field, Label, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Cfg = {
  cashbackEnabled: boolean;
  cashbackName: string;
  cashbackPercent: number;
  cashbackMaxUsePercent: number;
  cashbackValidityDays: number;
  journeyEnabled: boolean;
  pointsPerSession: number;
  pointsPerReferral: number;
  pointsPerAppOrder: number;
  steps: { points: number; title: string; rewardCents: number }[];
};

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
      <Text style={{ fontWeight: "700", color: C.ink, flex: 1 }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.brand, false: C.line }} thumbColor={C.white} accessibilityLabel={label} />
    </View>
  );
}

const num = (v: string) => Number(v.replace(/\D/g, "") || 0);
const reais = (cents: number) => String(cents / 100).replace(".", ",");
const toCents = (v: string) => Math.round(Number(v.replace(/[^\d,]/g, "").replace(",", ".") || 0) * 100);

/** O admin define o cashback do app, os pontos e as etapas da Jornada. Vale na hora. */
export default function AdminRecompensas() {
  const { data, error, loading } = useApi<{ rewards: Cfg }>("admin/rewards");
  const [draft, setDraft] = useState<Cfg | null>(null);
  const cfg = draft ?? data?.rewards ?? null;
  // texto dos valores em reais enquanto o admin digita (vírgula decimal)
  const [money, setMoney] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (loading && !cfg) return <Loading />;
  if (!cfg) return <Screen><ErrorBox msg={error} /></Screen>;
  const set = <K extends keyof Cfg>(k: K, v: Cfg[K]) => (setDraft({ ...cfg, [k]: v }), setMsg(null));
  const setStep = (i: number, patch: Partial<Cfg["steps"][number]>) => set("steps", cfg.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  async function save() {
    setSaving(true);
    setErr(null);
    try {
      const r = await api<{ rewards: Cfg }>("admin/rewards", { method: "PUT", body: cfg });
      setDraft(r.rewards);
      setMoney({});
      setMsg("Salvo! Já vale para todos os clientes.");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Label>Cashback do app</Label>
      <Card>
        <Toggle label="Cashback ativo" value={cfg.cashbackEnabled} onChange={(v) => set("cashbackEnabled", v)} />
        <Field label="Nome que o cliente vê" value={cfg.cashbackName} onChangeText={(v) => set("cashbackName", v)} maxLength={30} />
        <Field label="% que volta em cada compra pelo app" value={String(cfg.cashbackPercent)} onChangeText={(v) => set("cashbackPercent", num(v))} keyboardType="number-pad" />
        <Field label="Máximo do pedido pago com cashback (%)" value={String(cfg.cashbackMaxUsePercent)} onChangeText={(v) => set("cashbackMaxUsePercent", num(v))} keyboardType="number-pad" />
        <Field label="Validade do cashback (dias)" value={String(cfg.cashbackValidityDays)} onChangeText={(v) => set("cashbackValidityDays", num(v))} keyboardType="number-pad" />
        <Muted>Ganho e uso só em compras feitas pelo app. O frete não gera cashback.</Muted>
      </Card>

      <Label>Jornada (pontos)</Label>
      <Card>
        <Toggle label="Jornada ativa" value={cfg.journeyEnabled} onChange={(v) => set("journeyEnabled", v)} />
        <Field label="Pontos por sessão concluída" value={String(cfg.pointsPerSession)} onChangeText={(v) => set("pointsPerSession", num(v))} keyboardType="number-pad" />
        <Field label="Pontos por indicação (amiga fez a avaliação)" value={String(cfg.pointsPerReferral)} onChangeText={(v) => set("pointsPerReferral", num(v))} keyboardType="number-pad" />
        <Field label="Pontos por compra paga pelo app" value={String(cfg.pointsPerAppOrder)} onChangeText={(v) => set("pointsPerAppOrder", num(v))} keyboardType="number-pad" />
      </Card>

      <Label>Etapas e prêmios</Label>
      <Muted>Ao chegar nos pontos da etapa, o cliente ganha o valor em {cfg.cashbackName} automaticamente.</Muted>
      {cfg.steps.map((s, i) => (
        <Card key={i}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontWeight: "800", color: C.brand }}>Etapa {i + 1}</Text>
            <Pressable onPress={() => set("steps", cfg.steps.filter((_, j) => j !== i))} accessibilityRole="button" accessibilityLabel={`Remover etapa ${i + 1}`} hitSlop={10}>
              <Ionicons name="trash-outline" size={20} color={C.danger} />
            </Pressable>
          </View>
          <Field label="Nome" value={s.title} onChangeText={(v) => setStep(i, { title: v })} maxLength={40} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Pontos" value={String(s.points)} onChangeText={(v) => setStep(i, { points: num(v) })} keyboardType="number-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Prêmio (R$)" value={money[i] ?? reais(s.rewardCents)} onChangeText={(v) => (setMoney({ ...money, [i]: v }), setStep(i, { rewardCents: toCents(v) }))} keyboardType="decimal-pad" />
            </View>
          </View>
        </Card>
      ))}
      {cfg.steps.length < 10 && <Button title="Adicionar etapa" variant="ghost" onPress={() => set("steps", [...cfg.steps, { points: (cfg.steps.at(-1)?.points ?? 0) + 500, title: "Nova etapa", rewardCents: 2000 }])} />}

      <ErrorBox msg={err} />
      {msg ? <Text style={{ color: C.success, fontWeight: "700" }}>{msg}</Text> : null}
      <Button title="Salvar" variant="brand" onPress={save} loading={saving} />
    </Screen>
  );
}
