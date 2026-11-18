import { useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { AppConfig } from "@/lib/types";
import { Button, Card, Chip, ErrorBox, Field, Label, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

const CTAS: { k: AppConfig["bannerCta"]; l: string }[] = [
  { k: "avaliacao", l: "Avaliação grátis" },
  { k: "agenda", l: "Agendar sessão" },
  { k: "loja", l: "Loja" },
  { k: "site", l: "Site" },
];

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
      <Text style={{ fontWeight: "700", color: C.ink, flex: 1 }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.brand, false: C.line }} thumbColor={C.white} accessibilityLabel={label} />
    </View>
  );
}

/** O admin muda o que aparece no app, na hora, para todos os clientes. */
export default function AdminApp() {
  const { data, error, loading } = useApi<{ app: AppConfig }>("admin/app-config");
  const [draft, setCfg] = useState<AppConfig | null>(null);
  const cfg = draft ?? data?.app ?? null; // rascunho local por cima do que veio do servidor
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (loading && !cfg) return <Loading />;
  if (!cfg) return <Screen><ErrorBox msg={error} /></Screen>;
  const set = <K extends keyof AppConfig>(k: K, v: AppConfig[K]) => (setCfg({ ...cfg, [k]: v }), setMsg(null));
  const setTask = (i: number, k: "title" | "when", v: string) => set("aftercare", cfg.aftercare.map((t, j) => (j === i ? { ...t, [k]: v } : t)));

  async function save() {
    setSaving(true);
    setErr(null);
    try {
      await api("admin/app-config", { method: "PUT", body: cfg });
      setMsg("Salvo! Os clientes já veem a mudança.");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Muted>As mudanças valem na hora para todos que usam o app.</Muted>

      <Label>Aviso no topo</Label>
      <Card>
        <Field label="Texto do aviso (deixe vazio para esconder)" value={cfg.notice} onChangeText={(v) => set("notice", v)} maxLength={160} multiline placeholder="Ex.: Feriado dia 15: unidades fechadas" />
      </Card>

      <Label>Banner da tela inicial</Label>
      <Card>
        <Toggle label="Mostrar banner" value={cfg.bannerEnabled} onChange={(v) => set("bannerEnabled", v)} />
        <Field label="Título" value={cfg.bannerTitle} onChangeText={(v) => set("bannerTitle", v)} maxLength={60} />
        <Field label="Texto" value={cfg.bannerText} onChangeText={(v) => set("bannerText", v)} maxLength={160} multiline />
        <Text style={{ fontWeight: "700", fontSize: 13, color: C.ink }}>Botão leva para</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {CTAS.map((c) => (
            <Chip key={c.k} label={c.l} on={cfg.bannerCta === c.k} onPress={() => set("bannerCta", c.k)} />
          ))}
        </View>
      </Card>

      <Label>Rotina pós-laser</Label>
      <Card>
        <Muted>Aparece para o cliente por 7 dias depois de cada sessão concluída.</Muted>
        {cfg.aftercare.map((t, i) => (
          <View key={i} style={{ gap: 6, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Field label={`Tarefa ${i + 1}`} value={t.title} onChangeText={(v) => setTask(i, "title", v)} maxLength={60} />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remover tarefa ${i + 1}`} onPress={() => set("aftercare", cfg.aftercare.filter((_, j) => j !== i))} style={{ padding: 10, marginTop: 20 }}>
                <Ionicons name="trash-outline" size={22} color={C.danger} />
              </Pressable>
            </View>
            <Field label="Quando" value={t.when} onChangeText={(v) => setTask(i, "when", v)} maxLength={40} placeholder="Ex.: Dias 1 a 3" />
          </View>
        ))}
        {cfg.aftercare.length < 10 && <Button small title="+ Adicionar tarefa" variant="ghost" onPress={() => set("aftercare", [...cfg.aftercare, { title: "", when: "" }])} />}
      </Card>

      <Label>Outros</Label>
      <Card>
        <Toggle label="Mostrar atalho da loja" value={cfg.showShop} onChange={(v) => set("showShop", v)} />
      </Card>

      <ErrorBox msg={err} />
      {msg && <Text accessibilityRole="alert" style={{ backgroundColor: "#E7F6EC", color: C.success, padding: 12, borderRadius: 12, fontWeight: "800" }}>{msg}</Text>}
      <Button title="Salvar alterações" variant="brand" onPress={save} loading={saving} disabled={cfg.aftercare.some((t) => t.title.trim().length < 2)} />
    </Screen>
  );
}
