import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { BASE_URL, setServerUrl } from "@/lib/api";
import { Button, Field, Muted } from "@/components/ui";
import { C } from "@/theme";

/** Endereço do site usado pelo app. Trocar aqui evita gerar outro APK quando o IP do computador muda. */
export function ServerSetting() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(BASE_URL);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(value: string) {
    const used = await setServerUrl(value);
    setUrl(used);
    setMsg(null);
    try {
      const r = await fetch(`${used}/api/mobile/config`);
      setMsg(r.ok ? "Conectado!" : `O servidor respondeu com erro ${r.status}.`);
      if (r.ok) setOpen(false);
    } catch {
      setMsg("Não consegui conectar nesse endereço. Confira o IP e se o celular está no mesmo Wi-Fi.");
    }
  }

  if (!open)
    return (
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={8} style={{ alignItems: "center", paddingVertical: 8 }}>
        <Text style={{ color: C.muted, fontSize: 12 }}>
          Servidor: {BASE_URL} · <Text style={{ color: C.brand, fontWeight: "700" }}>Alterar</Text>
        </Text>
        {msg ? <Text style={{ color: C.success, fontSize: 12, fontWeight: "700" }}>{msg}</Text> : null}
      </Pressable>
    );

  return (
    <View style={{ gap: 8, backgroundColor: C.white, padding: 14, borderRadius: 16 }}>
      <Field label="Endereço do servidor" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="http://192.168.1.10:3000" />
      <Muted>Use o endereço que abre o site no navegador do celular.</Muted>
      {msg ? <Text style={{ color: C.danger, fontWeight: "700" }}>{msg}</Text> : null}
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Button small title="Salvar e testar" variant="brand" onPress={() => save(url)} />
        <Button small title="Voltar ao padrão" variant="ghost" onPress={() => save("")} />
        <Button small title="Fechar" variant="ghost" onPress={() => setOpen(false)} />
      </View>
    </View>
  );
}
