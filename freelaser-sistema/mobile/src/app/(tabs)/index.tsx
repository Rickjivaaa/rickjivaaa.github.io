import { useEffect, useState } from "react";
import { Image, Linking, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/use-api";
import { BASE_URL, brl, fmtDateTime, kv } from "@/lib/api";
import type { Rewards } from "../recompensas";
import type { AppConfig } from "@/lib/types";
import { Button, Card, Label, Muted, Progress, Screen, Title } from "@/components/ui";
import { C } from "@/theme";

type Home = { next: { id: string; startsAt: string; what: string; unit: string; status: string } | null; sessionsLeft: number; coupons: number; aftercareSince: string | null };

export default function Inicio() {
  const { user } = useAuth();
  const home = useApi<Home>("home");
  const cfg = useApi<{ app: AppConfig; contact: { whatsapp: string; whatsappMessage: string } }>("config");
  const app = cfg.data?.app;
  const rw = useApi<Rewards>("rewards");

  // checklist pós-laser: marcações guardadas no aparelho, por sessão
  const key = home.data?.aftercareSince ? `fl_aftercare_${new Date(home.data.aftercareSince).getTime()}` : null;
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    if (!key) return;
    kv.get(key).then((v) => setDone(v ? JSON.parse(v) : [])).catch(() => {});
  }, [key]);
  const toggle = (i: number) => {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
    setDone(next);
    if (key) kv.set(key, JSON.stringify(next)).catch(() => {});
  };

  const goCta = () => {
    const cta = app?.bannerCta;
    if (cta === "avaliacao") router.push("/agendar?mode=avaliacao");
    else if (cta === "agenda") router.push("/agendar?mode=pacotes");
    else if (cta === "loja") router.push("/loja");
    else Linking.openURL(BASE_URL);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top"]}>
      <Screen onRefresh={() => (home.reload(), cfg.reload(), rw.reload())} refreshing={home.loading && !!home.data}>
        <Image source={require("../../../assets/logo.png")} style={{ width: 130, height: 36 }} resizeMode="contain" accessibilityLabel="Freelaser Clinic" />
        <Title size={34}>Oi, {user?.name.split(" ")[0]}!</Title>

        {app?.notice ? (
          <View style={{ flexDirection: "row", gap: 10, backgroundColor: C.accentSoft, padding: 14, borderRadius: 16 }}>
            <Ionicons name="megaphone-outline" size={20} color={C.brand} />
            <Text style={{ flex: 1, color: C.ink, fontWeight: "600" }}>{app.notice}</Text>
          </View>
        ) : null}

        <Card tone="brand">
          <Text style={{ color: "#FFD3A3", fontWeight: "800", fontSize: 12, letterSpacing: 1.2 }}>PRÓXIMA SESSÃO</Text>
          {home.data?.next ? (
            <>
              <Text style={{ color: C.white, fontSize: 24, fontWeight: "800" }}>{home.data.next.what}</Text>
              <Text style={{ color: C.white }}>
                {fmtDateTime(home.data.next.startsAt)} · {home.data.next.unit}
              </Text>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                <Button small title="Ver agenda" variant="accent" onPress={() => router.push("/agenda")} />
              </View>
            </>
          ) : (
            <>
              <Text style={{ color: C.white, fontSize: 20, fontWeight: "800" }}>Nenhuma sessão marcada</Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {(home.data?.sessionsLeft ?? 0) > 0 && <Button small title="Agendar sessão" variant="accent" onPress={() => router.push("/agendar?mode=pacotes")} />}
                <Button small title="Avaliação grátis" variant="light" onPress={() => router.push("/agendar?mode=avaliacao")} />
              </View>
            </>
          )}
        </Card>

        {app?.bannerEnabled && (
          <Card tone="accent">
            <Text style={{ fontSize: 20, fontWeight: "800", color: C.ink }}>{app.bannerTitle}</Text>
            <Muted style={{ color: "#4A3A2A" }}>{app.bannerText}</Muted>
            <View style={{ flexDirection: "row" }}>
              <Button small title={{ avaliacao: "Agendar avaliação grátis", agenda: "Agendar sessão", loja: "Ver a loja", site: "Abrir o site" }[app.bannerCta]} variant="brand" onPress={goCta} />
            </View>
          </Card>
        )}

        {home.data?.aftercareSince && app?.aftercare.length ? (
          <Card>
            <Label>Rotina pós-laser</Label>
            <Progress value={done.length / app.aftercare.length} />
            {app.aftercare.map((t, i) => (
              <Pressable key={i} onPress={() => toggle(i)} accessibilityRole="checkbox" accessibilityState={{ checked: done.includes(i) }} style={{ flexDirection: "row", gap: 12, alignItems: "center", minHeight: 44 }}>
                <Ionicons name={done.includes(i) ? "checkmark-circle" : "ellipse-outline"} size={26} color={C.brand} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", color: C.ink }}>{t.title}</Text>
                  <Text style={{ color: C.muted, fontSize: 12 }}>{t.when}</Text>
                </View>
              </Pressable>
            ))}
          </Card>
        ) : null}

        <View style={{ flexDirection: "row", gap: 12 }}>
          <Pressable onPress={() => router.push("/pacotes")} style={{ flex: 1 }} accessibilityRole="button">
            <Card tone="soft">
              <Text style={{ fontSize: 30, fontWeight: "800", color: C.brand }}>{home.data?.sessionsLeft ?? "–"}</Text>
              <Text style={{ fontWeight: "700", color: C.ink }}>sessões nos pacotes</Text>
            </Card>
          </Pressable>
          <Pressable onPress={() => router.push("/pacotes")} style={{ flex: 1 }} accessibilityRole="button">
            <Card tone="accent">
              <Text style={{ fontSize: 30, fontWeight: "800", color: C.ink }}>{home.data?.coupons ?? "–"}</Text>
              <Text style={{ fontWeight: "700", color: C.ink }}>cupons para usar</Text>
            </Card>
          </Pressable>
        </View>

        {rw.data && (rw.data.cashbackEnabled || rw.data.journeyEnabled) ? (
          <Pressable onPress={() => router.push("/recompensas")} accessibilityRole="button">
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Label>{rw.data.cashbackEnabled ? `${rw.data.name} e Jornada` : "Jornada"}</Label>
                <Ionicons name="chevron-forward" size={18} color={C.muted} />
              </View>
              <View style={{ flexDirection: "row", gap: 20 }}>
                {rw.data.cashbackEnabled && (
                  <View>
                    <Text style={{ fontSize: 26, fontWeight: "800", color: C.brand }}>{brl(rw.data.cashCents)}</Text>
                    <Muted>para usar no app</Muted>
                  </View>
                )}
                {rw.data.journeyEnabled && (
                  <View>
                    <Text style={{ fontSize: 26, fontWeight: "800", color: C.ink }}>{rw.data.points} pts</Text>
                    <Muted>nível {rw.data.level}</Muted>
                  </View>
                )}
              </View>
            </Card>
          </Pressable>
        ) : null}

        {cfg.data && (
          <Button
            title="Falar no WhatsApp"
            variant="ghost"
            onPress={() => Linking.openURL(`https://wa.me/${cfg.data!.contact.whatsapp}?text=${encodeURIComponent(cfg.data!.contact.whatsappMessage)}`)}
          />
        )}
      </Screen>
    </SafeAreaView>
  );
}
