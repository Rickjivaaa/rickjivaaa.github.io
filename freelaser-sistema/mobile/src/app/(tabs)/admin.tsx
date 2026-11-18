import { Linking, Pressable, Text, View } from "react-native";
import { Redirect, router, type Href } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "@/lib/auth";
import { BASE_URL, brl } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, ErrorBox, Label, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Dash = { today: string; appts: number; orders: number; paidCents: number; newUsers: number; pendingComments: number; ordersToHandle: number };
type IconName = React.ComponentProps<typeof Ionicons>["name"];

function Tile({ icon, title, sub, href, badge }: { icon: IconName; title: string; sub: string; href: Href; badge?: number }) {
  return (
    <Pressable onPress={() => router.push(href)} accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`}>
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={icon} size={24} color={C.brand} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "800", fontSize: 16, color: C.ink }}>{title}</Text>
          <Muted>{sub}</Muted>
        </View>
        {badge ? (
          <View style={{ minWidth: 26, height: 26, borderRadius: 13, backgroundColor: C.accent, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}>
            <Text style={{ fontWeight: "800", color: C.ink }}>{badge}</Text>
          </View>
        ) : (
          <Ionicons name="chevron-forward" size={20} color={C.muted} />
        )}
      </Card>
    </Pressable>
  );
}

export default function Admin() {
  const { user } = useAuth();
  const dash = useApi<Dash>(user?.role === "ADMIN" ? "admin/dashboard" : null);
  if (user?.role !== "ADMIN") return <Redirect href="/" />;
  const d = dash.data;

  const stats = [
    { n: d?.appts ?? "–", l: "agendamentos hoje" },
    { n: d ? brl(d.paidCents) : "–", l: `pago hoje (${d?.orders ?? 0} pedidos)` },
    { n: d?.newUsers ?? "–", l: "novos clientes" },
  ];

  return (
    <Screen onRefresh={dash.reload} refreshing={dash.loading && !!d}>
      <ErrorBox msg={dash.error} />
      <Label>Hoje</Label>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {stats.map((s) => (
          <Card key={s.l} tone="soft" style={{ flex: 1, padding: 14 }}>
            <Text style={{ fontSize: String(s.n).length > 6 ? 16 : 22, fontWeight: "800", color: C.brand }}>
              {s.n}
            </Text>
            <Text style={{ fontSize: 12, color: C.ink, fontWeight: "600" }}>{s.l}</Text>
          </Card>
        ))}
      </View>

      <Label>Gerenciar</Label>
      <Tile icon="calendar-outline" title="Agenda da clínica" sub="Confirmar, concluir, falta ou cancelar" href="/admin/agenda" />
      <Tile icon="cube-outline" title="Pedidos da loja" sub="Status e código de rastreio" href="/admin/pedidos" badge={d?.ordersToHandle} />
      <Tile icon="chatbubbles-outline" title="Comentários do blog" sub="Aprovar ou recusar" href="/admin/comentarios" badge={d?.pendingComments} />
      <Tile icon="wallet-outline" title="Free Cash e Jornada" sub="Cashback do app, pontos e prêmios" href="/admin/recompensas" />
      <Tile icon="phone-portrait-outline" title="Conteúdo do app" sub="Banner, aviso, rotina pós-laser, loja" href="/admin/app" />

      <Muted>Produtos, preços, unidades, mini game e textos do site continuam no painel completo.</Muted>
      <Button title="Abrir painel completo (site)" variant="ghost" onPress={() => Linking.openURL(`${BASE_URL}/admin`)} />
    </Screen>
  );
}
