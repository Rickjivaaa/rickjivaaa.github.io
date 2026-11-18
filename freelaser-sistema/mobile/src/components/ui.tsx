import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { C, font } from "@/theme";

export function Screen({ children, onRefresh, refreshing = false }: { children: React.ReactNode; onRefresh?: () => void; refreshing?: boolean }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.brand} /> : undefined}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export const Title = ({ children, size = 30 }: { children: React.ReactNode; size?: number }) => <Text style={[font.title, { fontSize: size, color: C.ink }]}>{children}</Text>;
export const Label = ({ children }: { children: React.ReactNode }) => <Text style={s.label}>{children}</Text>;
export const Muted = ({ children, style }: { children: React.ReactNode; style?: object }) => <Text style={[{ color: C.muted, fontSize: 14, lineHeight: 20 }, style]}>{children}</Text>;

export function Card({ children, style, tone = "white" }: { children: React.ReactNode; style?: ViewStyle; tone?: "white" | "brand" | "accent" | "soft" }) {
  const bg = { white: C.white, brand: C.brand, accent: C.accentSoft, soft: C.brandSoft }[tone];
  return <View style={[s.card, { backgroundColor: bg }, style]}>{children}</View>;
}

export function Button({ title, onPress, variant = "accent", disabled, loading, small }: { title: string; onPress: () => void; variant?: "accent" | "brand" | "ghost" | "danger" | "light"; disabled?: boolean; loading?: boolean; small?: boolean }) {
  const v = {
    accent: { bg: C.accent, fg: C.ink, border: C.accent },
    brand: { bg: C.brand, fg: C.white, border: C.brand },
    ghost: { bg: "transparent", fg: C.brand, border: C.brand },
    danger: { bg: "transparent", fg: C.danger, border: C.danger },
    light: { bg: "transparent", fg: C.white, border: C.white },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        small && { minHeight: 40, paddingHorizontal: 14 },
        { backgroundColor: v.bg, borderColor: v.border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : <Text style={{ color: v.fg, fontWeight: "800", fontSize: small ? 13 : 15 }}>{title}</Text>}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontWeight: "700", fontSize: 13, color: C.ink }}>{label}</Text>
      <TextInput placeholderTextColor="#8A8A90" accessibilityLabel={label} style={[s.input, error ? { borderColor: C.danger } : null]} {...props} />
      {error ? <Text style={{ color: C.danger, fontSize: 12, fontWeight: "600" }}>{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[s.chip, on ? { backgroundColor: C.accent, borderColor: C.accent } : null]}>
      <Text style={{ fontWeight: "700", color: C.ink }}>{label}</Text>
    </Pressable>
  );
}

export const ErrorBox = ({ msg }: { msg?: string | null }) => (msg ? <Text accessibilityRole="alert" style={s.error}>{msg}</Text> : null);
export const Loading = () => <ActivityIndicator color={C.brand} style={{ marginTop: 40 }} />;

export function Progress({ value, color = C.accent, track = C.line }: { value: number; color?: string; track?: string }) {
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: track, overflow: "hidden" }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <View style={{ height: 10, width: `${Math.min(100, Math.max(0, value * 100))}%`, backgroundColor: color, borderRadius: 5 }} />
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase", color: C.brand },
  card: { borderRadius: 22, padding: 18, gap: 10, shadowColor: "#1D1D1F", shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 2 },
  btn: { minHeight: 48, borderRadius: 999, paddingHorizontal: 20, alignItems: "center", justifyContent: "center", borderWidth: 1.5 },
  input: { borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, minHeight: 48, fontSize: 16, backgroundColor: C.white, color: C.ink },
  chip: { paddingHorizontal: 16, minHeight: 44, justifyContent: "center", borderRadius: 999, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white },
  error: { backgroundColor: "#FDECEC", color: C.danger, padding: 12, borderRadius: 12, fontWeight: "700" },
});
