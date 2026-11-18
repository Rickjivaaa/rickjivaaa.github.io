import { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { Link, Redirect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Button, ErrorBox, Field, Muted, Screen, Title } from "@/components/ui";
import { ServerSetting } from "@/components/server-setting";
import { C } from "@/theme";

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Redirect href="/" />;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password, needsCode ? code : undefined);
    } catch (e) {
      const err = e as ApiError;
      if (err.fields?.code) setNeedsCode(true);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Screen>
          <View style={{ alignItems: "flex-start", gap: 18, marginTop: 24 }}>
            <Image source={require("../../assets/logo.png")} style={{ width: 170, height: 47 }} resizeMode="contain" accessibilityLabel="Freelaser Clinic" />
            <Title size={38}>Escolha ser Free.</Title>
            <Muted>Entre com a mesma conta do site para agendar, ver seus pacotes e cupons.</Muted>
          </View>
          <ErrorBox msg={error} />
          <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
          <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" returnKeyType="go" onSubmitEditing={() => email && password && submit()} />
          {needsCode && <Field label="Código do app autenticador (2FA)" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" />}
          <Button title="Entrar" variant="brand" onPress={submit} loading={busy} disabled={!email || !password} />
          <Text style={{ textAlign: "center", color: C.ink }}>
            Ainda não tem conta?{" "}
            <Link href="/cadastro" style={{ color: C.brand, fontWeight: "800" }}>
              Criar conta grátis
            </Link>
          </Text>
          <ServerSetting />
        </Screen>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
