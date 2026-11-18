import { useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { api } from "@/lib/api";
import { Button, ErrorBox, Field, Muted, Screen } from "@/components/ui";

export default function Senha() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (password !== confirm) return setErr("A confirmação não é igual à nova senha.");
    setBusy(true);
    setErr(null);
    try {
      await api("profile/password", { method: "POST", body: { current, password } });
      Alert.alert("Senha alterada", "Use a nova senha no site e no app.");
      router.back();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <ErrorBox msg={err} />
      <Field label="Senha atual" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" />
      <Field label="Nova senha" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <Field label="Repita a nova senha" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" />
      <Muted>Mínimo de 8 caracteres, com letras e números.</Muted>
      <Button title="Alterar senha" variant="brand" onPress={save} loading={busy} disabled={!current || !password || !confirm} />
    </Screen>
  );
}
