import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, ErrorBox, Field, Label, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Address = { id: string; label: string; recipient: string; cep: string; street: string; number: string; complement: string | null; district: string; city: string; state: string; isDefault: boolean };
const EMPTY = { label: "Casa", recipient: "", cep: "", street: "", number: "", complement: "", district: "", city: "", state: "BA" };

/** Os mesmos endereços do site (Área do Cliente e checkout). */
export default function Enderecos() {
  const { data, error, loading, reload } = useApi<{ items: Address[] }>("addresses");
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof EMPTY) => (v: string) => setForm((f) => f && { ...f, [k]: v });

  // preenche rua/bairro/cidade pelo CEP (ViaCEP), igual ao checkout do site
  async function lookupCep(v: string) {
    set("cep")(v);
    const cep = v.replace(/\D/g, "");
    if (cep.length !== 8) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then((x) => x.json());
      if (!r.erro) setForm((f) => f && { ...f, cep: v, street: r.logradouro || f.street, district: r.bairro || f.district, city: r.localidade || f.city, state: r.uf || f.state });
    } catch {}
  }

  async function save() {
    if (!form) return;
    setBusy(true);
    setErr(null);
    setFields({});
    try {
      await api("addresses", { method: "POST", body: form });
      setForm(null);
      await reload();
    } catch (e) {
      const x = e as ApiError;
      setErr(x.message);
      setFields(x.fields ?? {});
    } finally {
      setBusy(false);
    }
  }

  const act = (id: string, what: "default" | "delete") => api(`addresses/${id}/${what}`, { method: "POST" }).then(reload, (e) => setErr((e as Error).message));

  if (loading && !data) return <Loading />;
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox msg={error ?? err} />
      {data?.items.length === 0 && !form ? <Muted>Nenhum endereço salvo.</Muted> : null}
      {data?.items.map((a) => (
        <Card key={a.id} tone={a.isDefault ? "soft" : "white"}>
          <Text style={{ fontWeight: "800", color: C.ink }}>
            {a.label}
            {a.isDefault ? " · principal" : ""}
          </Text>
          <Muted>
            {a.street}, {a.number}
            {a.complement ? ` — ${a.complement}` : ""} · {a.district} · {a.city}/{a.state} · CEP {a.cep}
          </Muted>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {!a.isDefault && <Button small variant="ghost" title="Tornar principal" onPress={() => act(a.id, "default")} />}
            <Button small variant="danger" title="Excluir" onPress={() => Alert.alert("Excluir endereço?", `${a.street}, ${a.number}`, [{ text: "Cancelar", style: "cancel" }, { text: "Excluir", style: "destructive", onPress: () => act(a.id, "delete") }])} />
          </View>
        </Card>
      ))}

      {form ? (
        <>
          <Label>Novo endereço</Label>
          <Field label="Nome do endereço" value={form.label} onChangeText={set("label")} placeholder="Casa, Trabalho…" error={fields.label} />
          <Field label="Quem recebe" value={form.recipient} onChangeText={set("recipient")} autoComplete="name" error={fields.recipient} />
          <Field label="CEP" value={form.cep} onChangeText={lookupCep} keyboardType="number-pad" maxLength={9} error={fields.cep} />
          <Field label="Rua" value={form.street} onChangeText={set("street")} error={fields.street} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Número" value={form.number} onChangeText={set("number")} error={fields.number} />
            </View>
            <View style={{ flex: 2 }}>
              <Field label="Complemento" value={form.complement} onChangeText={set("complement")} />
            </View>
          </View>
          <Field label="Bairro" value={form.district} onChangeText={set("district")} error={fields.district} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 3 }}>
              <Field label="Cidade" value={form.city} onChangeText={set("city")} error={fields.city} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="UF" value={form.state} onChangeText={(v) => set("state")(v.toUpperCase())} maxLength={2} autoCapitalize="characters" error={fields.state} />
            </View>
          </View>
          <Button title="Salvar endereço" variant="brand" onPress={save} loading={busy} />
          <Button title="Cancelar" variant="ghost" onPress={() => setForm(null)} />
        </>
      ) : (
        <Button title="Adicionar endereço" onPress={() => setForm(EMPTY)} />
      )}
    </Screen>
  );
}
