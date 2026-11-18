import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";
import { ApiError, BASE_URL } from "@/lib/api";
import { formatCpf, formatPhone, isValidCpf } from "@/lib/cpf";
import { Button, Chip, ErrorBox, Field, Label, Muted, Screen } from "@/components/ui";
import { ServerSetting } from "@/components/server-setting";
import { C } from "@/theme";

function Check({ on, onPress, children }: { on: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={{ flexDirection: "row", gap: 10, alignItems: "flex-start", minHeight: 44 }}>
      <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: C.brand, backgroundColor: on ? C.brand : C.white, marginTop: 2 }} />
      <Text style={{ flex: 1, color: C.ink, lineHeight: 20 }}>{children}</Text>
    </Pressable>
  );
}

export default function Cadastro() {
  const { user, register } = useAuth();
  const [f, setF] = useState({ name: "", email: "", cpf: "", phone: "", password: "" });
  const [gender, setGender] = useState<"FEMALE" | "MALE" | "">("");
  const [terms, setTerms] = useState(false);
  const [mkt, setMkt] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Redirect href="/" />;
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: k === "cpf" ? formatCpf(v) : k === "phone" ? formatPhone(v) : v });
  const cpfErr = f.cpf.replace(/\D/g, "").length === 11 && !isValidCpf(f.cpf) ? "CPF inválido" : fields.cpf;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await register({ ...f, gender, acceptTerms: terms, marketingOptIn: mkt });
    } catch (e) {
      const err = e as ApiError;
      setError(err.message);
      setFields(err.fields ?? {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Muted>A mesma conta vale no site e no app. Uma avaliação grátis por CPF.</Muted>
      <ErrorBox msg={error} />
      <Field label="Nome completo" value={f.name} onChangeText={set("name")} autoComplete="name" error={fields.name} />
      <Field label="E-mail" value={f.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" autoComplete="email" error={fields.email} />
      <Field label="CPF" value={f.cpf} onChangeText={set("cpf")} keyboardType="number-pad" placeholder="000.000.000-00" error={cpfErr} />
      <Field label="Celular" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" placeholder="(71) 90000-0000" error={fields.phone} />
      <Label>Você é</Label>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip label="Mulher" on={gender === "FEMALE"} onPress={() => setGender("FEMALE")} />
        <Chip label="Homem" on={gender === "MALE"} onPress={() => setGender("MALE")} />
      </View>
      {fields.gender ? <Text style={{ color: C.danger, fontSize: 12 }}>{fields.gender}</Text> : null}
      <Muted>Usamos para mostrar as áreas e o serviço certos no agendamento.</Muted>
      <Field label="Senha (8+ caracteres, letras e números)" value={f.password} onChangeText={set("password")} secureTextEntry autoComplete="new-password" error={fields.password} />
      <Check on={terms} onPress={() => setTerms(!terms)}>
        Li e aceito os{" "}
        <Text style={{ color: C.brand, fontWeight: "800" }} onPress={() => Linking.openURL(`${BASE_URL}/legal/termos`)}>termos de uso</Text> e a{" "}
        <Text style={{ color: C.brand, fontWeight: "800" }} onPress={() => Linking.openURL(`${BASE_URL}/legal/privacidade`)}>política de privacidade</Text> (LGPD).
      </Check>
      {fields.acceptTerms ? <Text style={{ color: C.danger, fontSize: 12 }}>{fields.acceptTerms}</Text> : null}
      <Check on={mkt} onPress={() => setMkt(!mkt)}>Quero receber promoções e novidades (opcional).</Check>
      <Button title="Criar minha conta" onPress={submit} loading={busy} disabled={!terms || !gender} />
      <ServerSetting />
    </Screen>
  );
}
