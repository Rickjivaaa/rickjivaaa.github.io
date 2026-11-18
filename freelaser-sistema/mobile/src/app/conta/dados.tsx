import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { router } from "expo-router";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/use-api";
import { formatCpf, formatPhone } from "@/lib/cpf";
import { Button, Chip, ErrorBox, Field, Label, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Profile = { name: string; email: string; phone: string; birthDate: string; gender: "FEMALE" | "MALE" | ""; cpf: string | null; marketingOptIn: boolean };

/** Mesmos dados da Área do Cliente do site: salvar aqui muda lá também. */
export default function Dados() {
  const { refresh } = useAuth();
  const { data, error, loading } = useApi<{ profile: Profile }>("profile");
  const [draft, setDraft] = useState<Partial<Profile> & { cpfNew?: string; birth?: string }>({});
  const [fields, setFields] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading && !data) return <Loading />;
  if (!data) return <Screen><ErrorBox msg={error} /></Screen>;
  const p = { ...data.profile, ...draft };
  // data no formato brasileiro na tela; a API recebe AAAA-MM-DD
  const birth = draft.birth ?? (p.birthDate ? p.birthDate.split("-").reverse().join("/") : "");
  const set = (k: keyof typeof draft) => (v: string) => setDraft({ ...draft, [k]: v });

  async function save() {
    const m = birth.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (birth && !m) return setFields({ birthDate: "Use o formato DD/MM/AAAA" });
    setBusy(true);
    setErr(null);
    setFields({});
    try {
      await api("profile", { method: "PUT", body: { name: p.name, phone: p.phone, gender: p.gender, birthDate: m ? `${m[3]}-${m[2]}-${m[1]}` : "", cpf: draft.cpfNew || undefined } });
      await refresh();
      Alert.alert("Dados salvos", "As mudanças já aparecem no site também.");
      router.back();
    } catch (e) {
      const x = e as ApiError;
      setErr(x.message);
      setFields(x.fields ?? {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <ErrorBox msg={err} />
      <Field label="Nome completo" value={p.name} onChangeText={set("name")} autoComplete="name" error={fields.name} />
      <Field label="E-mail (não muda)" value={p.email} editable={false} />
      {p.cpf ? (
        <>
          <Field label="CPF" value={p.cpf} editable={false} />
          <Muted>Por segurança, o CPF só pode ser alterado pelo SAC.</Muted>
        </>
      ) : (
        <Field label="CPF (necessário para a avaliação grátis)" value={draft.cpfNew ?? ""} onChangeText={(v) => setDraft({ ...draft, cpfNew: formatCpf(v) })} keyboardType="number-pad" placeholder="000.000.000-00" error={fields.cpf} />
      )}
      <Field label="Celular" value={p.phone} onChangeText={(v) => setDraft({ ...draft, phone: formatPhone(v) })} keyboardType="phone-pad" autoComplete="tel" error={fields.phone} />
      <Field label="Data de nascimento" value={birth} onChangeText={(v) => setDraft({ ...draft, birth: v.replace(/[^\d/]/g, "").slice(0, 10) })} keyboardType="numbers-and-punctuation" placeholder="DD/MM/AAAA" error={fields.birthDate} />

      <Label>Gênero</Label>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Chip label="Mulher" on={p.gender === "FEMALE"} onPress={() => setDraft({ ...draft, gender: "FEMALE" })} />
        <Chip label="Homem" on={p.gender === "MALE"} onPress={() => setDraft({ ...draft, gender: "MALE" })} />
        <Chip label="Prefiro não informar" on={!p.gender} onPress={() => setDraft({ ...draft, gender: "" })} />
      </View>
      <Text style={{ color: C.muted, fontSize: 13 }}>O gênero já vem marcado quando você agenda.</Text>

      <Button title="Salvar" variant="brand" onPress={save} loading={busy} />
    </Screen>
  );
}
