import { useState } from "react";
import { Linking, Pressable, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "@/lib/auth";
import { api, BASE_URL } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, Label, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Cfg = { contact: { whatsapp: string; whatsappMessage: string; instagram: string; sac: string }; units: { slug: string; name: string; address: string; hours: string; mapUrl: string | null }[]; app: { showShop: boolean } };

export default function Perfil() {
  const { user, logout } = useAuth();
  const cfg = useApi<Cfg>("config");
  const prof = useApi<{ profile: { marketingOptIn: boolean } }>("profile");
  const [mktDraft, setMktDraft] = useState<boolean | null>(null);
  const mkt = mktDraft ?? prof.data?.profile.marketingOptIn ?? false;
  const setMkt = (v: boolean) => {
    setMktDraft(v);
    api("profile/privacy", { method: "PUT", body: { marketingOptIn: v } }).catch(() => setMktDraft(!v));
  };
  return (
    <Screen>
      <Card>
        <Text style={{ fontSize: 20, fontWeight: "800", color: C.ink }}>{user?.name}</Text>
        <Muted>{user?.email}</Muted>
        {!user?.hasCpf && <Muted style={{ color: C.danger }}>Cadastre seu CPF em “Meus dados” para agendar a avaliação grátis.</Muted>}
      </Card>

      <Label>Minha conta</Label>
      <Card style={{ gap: 0, paddingVertical: 6 }}>
        <Row icon="person-outline" title="Meus dados" sub="Nome, celular, CPF, gênero" onPress={() => router.push("/conta/dados")} />
        <Row icon="location-outline" title="Endereços" sub="Para entregas da loja" onPress={() => router.push("/conta/enderecos")} />
        <Row icon="lock-closed-outline" title="Senha" sub="Trocar a senha de acesso" onPress={() => router.push("/conta/senha")} />
        <Row icon="wallet-outline" title="Free Cash e Jornada" sub="Saldo, pontos e indicações" onPress={() => router.push("/recompensas")} last />
      </Card>
      <Muted>A conta é a mesma do site: o que você muda aqui aparece lá também.</Muted>

      <Label>Privacidade</Label>
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Text style={{ flex: 1, color: C.ink, fontWeight: "600" }}>Receber promoções e novidades</Text>
          <Switch value={mkt} onValueChange={setMkt} trackColor={{ true: C.brand, false: C.line }} thumbColor={C.white} accessibilityLabel="Receber promoções e novidades" />
        </View>
      </Card>

      <Label>Unidades</Label>
      {cfg.data?.units.map((u) => (
        <Card key={u.slug}>
          <Text style={{ fontWeight: "800", fontSize: 16, color: C.ink }}>{u.name}</Text>
          <Muted>{u.address}</Muted>
          <Muted>{u.hours}</Muted>
          {u.mapUrl && (
            <View style={{ flexDirection: "row" }}>
              <Button small title="Como chegar" variant="ghost" onPress={() => Linking.openURL(u.mapUrl!)} />
            </View>
          )}
        </Card>
      ))}

      <Label>Atendimento</Label>
      {cfg.data && (
        <View style={{ gap: 10 }}>
          <Button title="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${cfg.data!.contact.whatsapp}?text=${encodeURIComponent(cfg.data!.contact.whatsappMessage)}`)} />
          <Button title="Instagram" variant="ghost" onPress={() => Linking.openURL(cfg.data!.contact.instagram)} />
          <Muted>SAC: {cfg.data.contact.sac}</Muted>
        </View>
      )}
      <Button title="Privacidade e exclusão de conta" variant="ghost" onPress={() => Linking.openURL(`${BASE_URL}/conta/privacidade`)} />
      <Button title="Sair" variant="danger" onPress={logout} />
    </Screen>
  );
}

type IconName = React.ComponentProps<typeof Ionicons>["name"];
function Row({ icon, title, sub, onPress, last }: { icon: IconName; title: string; sub: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`} style={{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, borderBottomWidth: last ? 0 : 1, borderColor: C.line }}>
      <Ionicons name={icon} size={22} color={C.brand} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: "800", color: C.ink }}>{title}</Text>
        <Text style={{ color: C.muted, fontSize: 13 }}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Pressable>
  );
}
