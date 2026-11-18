import type { ColorValue } from "react-native";
import { Redirect, Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/use-api";
import { Loading } from "@/components/ui";
import { C } from "@/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
function TabIcon({ name, color, size }: { name: IconName; color: ColorValue | null; size: number }) {
  return <Ionicons name={name} color={typeof color === "string" ? color : undefined} size={size} />;
}

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const cfg = useApi<{ app: { showShop: boolean } }>(user ? "config" : null);
  if (loading) return <Loading />;
  if (!user) return <Redirect href="/login" />;
  const isAdmin = user.role === "ADMIN";
  const showShop = cfg.data?.app.showShop !== false; // o admin pode esconder a loja do app

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.brand,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontWeight: "700", fontSize: 11 },
        headerStyle: { backgroundColor: C.bg },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: "800", color: C.ink },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início", headerShown: false, tabBarIcon: (p) => <TabIcon name="home-outline" {...p} /> }} />
      <Tabs.Screen name="agenda" options={{ title: "Agenda", tabBarIcon: (p) => <TabIcon name="calendar-outline" {...p} /> }} />
      <Tabs.Screen name="loja" options={{ title: "Loja", href: showShop ? undefined : null, tabBarIcon: (p) => <TabIcon name="bag-handle-outline" {...p} /> }} />
      <Tabs.Screen name="pacotes" options={{ title: "Pacotes", tabBarIcon: (p) => <TabIcon name="gift-outline" {...p} /> }} />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: (p) => <TabIcon name="person-outline" {...p} /> }} />
      {/* Aba de admin só existe para quem é admin; o servidor também bloqueia as rotas admin/* */}
      <Tabs.Screen name="admin" options={{ title: "Admin", href: isAdmin ? undefined : null, tabBarIcon: (p) => <TabIcon name="shield-checkmark-outline" {...p} /> }} />
    </Tabs>
  );
}
