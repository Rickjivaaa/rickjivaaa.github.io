import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/lib/auth";
import { C } from "@/theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: C.brand,
            headerTitleStyle: { fontWeight: "800" },
            headerStyle: { backgroundColor: C.bg },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: C.bg },
            headerBackTitle: "Voltar",
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="cadastro" options={{ title: "Criar conta" }} />
          <Stack.Screen name="agendar" options={{ title: "Agendar" }} />
          <Stack.Screen name="produto" options={{ title: "Produto" }} />
          <Stack.Screen name="carrinho" options={{ title: "Carrinho" }} />
          <Stack.Screen name="pedido" options={{ title: "Pedido" }} />
          <Stack.Screen name="recompensas" options={{ title: "Free Cash e Jornada" }} />
          <Stack.Screen name="conta/dados" options={{ title: "Meus dados" }} />
          <Stack.Screen name="conta/enderecos" options={{ title: "Endereços" }} />
          <Stack.Screen name="conta/senha" options={{ title: "Senha" }} />
          <Stack.Screen name="admin/recompensas" options={{ title: "Free Cash e Jornada" }} />
          <Stack.Screen name="admin/agenda" options={{ title: "Agenda da clínica" }} />
          <Stack.Screen name="admin/pedidos" options={{ title: "Pedidos" }} />
          <Stack.Screen name="admin/comentarios" options={{ title: "Comentários" }} />
          <Stack.Screen name="admin/app" options={{ title: "Conteúdo do app" }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
