import { Share, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BASE_URL, brl, fmtDate } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, ErrorBox, Label, Loading, Muted, Progress, Screen, Title } from "@/components/ui";
import { C } from "@/theme";

export type Rewards = {
  name: string;
  cashbackEnabled: boolean;
  cashbackPercent: number;
  cashbackMaxUsePercent: number;
  journeyEnabled: boolean;
  cashCents: number;
  points: number;
  level: string;
  nextLevel: { name: string; points: number } | null;
  steps: { points: number; title: string; rewardCents: number; reached: boolean }[];
  earn: { session: number; referral: number; appOrder: number };
  referralCode: string;
  referred: number;
  history: { id: string; kind: "CASHBACK" | "POINTS"; amount: number; reason: string; createdAt: string; expiresAt: string | null }[];
};

/** Free Cash (cashback do app) + Jornada (pontos, níveis e indicações). */
export default function Recompensas() {
  const { data, error, loading, reload } = useApi<Rewards>("rewards");
  if (loading && !data) return <Loading />;
  if (!data) return <Screen><ErrorBox msg={error} /></Screen>;
  const next = data.steps.find((s) => !s.reached);
  const prev = [...data.steps].reverse().find((s) => s.reached)?.points ?? 0;

  const share = () =>
    Share.share({
      message: `Faça sua avaliação grátis na Freelaser com o meu código ${data.referralCode}: ${BASE_URL}/cadastro?indicacao=${data.referralCode}`,
    });

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      {data.cashbackEnabled && (
        <Card tone="brand">
          <Text style={{ color: "#FFD3A3", fontWeight: "800", fontSize: 12, letterSpacing: 1.2 }}>{data.name.toUpperCase()}</Text>
          <Text style={{ color: C.white, fontSize: 36, fontWeight: "800" }}>{brl(data.cashCents)}</Text>
          <Text style={{ color: C.white }}>
            {data.cashbackPercent}% de volta em toda compra pelo app. Use em até {data.cashbackMaxUsePercent}% do valor dos próximos pedidos, também só pelo app.
          </Text>
          <View style={{ flexDirection: "row" }}>
            <Button small title="Ir para a loja" variant="accent" onPress={() => router.push("/loja")} />
          </View>
        </Card>
      )}

      {data.journeyEnabled && (
        <>
          <Label>Jornada da pele lisa</Label>
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
              <Title size={26}>{data.points} pontos</Title>
              <Text style={{ fontWeight: "800", color: C.brand }}>Nível {data.level}</Text>
            </View>
            {next ? (
              <>
                <Progress value={(data.points - prev) / Math.max(1, next.points - prev)} />
                <Muted>
                  Faltam {next.points - data.points} pontos para “{next.title}” ({brl(next.rewardCents)} de {data.name}).
                </Muted>
              </>
            ) : (
              <Muted>Você completou a Jornada!</Muted>
            )}
            {data.nextLevel ? <Muted>Nível {data.nextLevel.name} com {data.nextLevel.points} pontos.</Muted> : null}
          </Card>

          {data.steps.map((s) => (
            <View key={s.points} style={{ flexDirection: "row", gap: 12, alignItems: "center" }} accessible accessibilityLabel={`${s.title}, ${s.points} pontos, ${s.reached ? "alcançada" : "a alcançar"}`}>
              <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: s.reached ? C.brand : C.white, borderWidth: 2, borderColor: C.brand }}>
                <Ionicons name={s.reached ? "checkmark" : "gift-outline"} size={22} color={s.reached ? C.white : C.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "800", color: C.ink }}>{s.title}</Text>
                <Muted>
                  {s.points} pontos · {brl(s.rewardCents)} de {data.name}
                </Muted>
              </View>
            </View>
          ))}

          <Label>Como ganhar pontos</Label>
          <Card tone="soft">
            <Text style={{ color: C.ink }}>• Sessão concluída na clínica: {data.earn.session} pontos</Text>
            <Text style={{ color: C.ink }}>• Amiga indicada que fez a avaliação: {data.earn.referral} pontos</Text>
            <Text style={{ color: C.ink }}>• Compra paga pelo app: {data.earn.appOrder} pontos</Text>
          </Card>

          <Label>Indique e ganhe</Label>
          <Card tone="accent">
            <Muted style={{ color: "#4A3A2A" }}>Seu código</Muted>
            <Text selectable style={{ fontSize: 28, fontWeight: "800", color: C.brand, letterSpacing: 2 }}>{data.referralCode}</Text>
            <Muted style={{ color: "#4A3A2A" }}>
              {data.referred} {data.referred === 1 ? "pessoa se cadastrou" : "pessoas se cadastraram"} com o seu código.
            </Muted>
            <View style={{ flexDirection: "row" }}>
              <Button small title="Compartilhar" variant="brand" onPress={share} />
            </View>
          </Card>
        </>
      )}

      <Label>Extrato</Label>
      {!data.history.length ? <Muted>Nada por aqui ainda.</Muted> : null}
      {data.history.map((h) => (
        <View key={h.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.ink, fontWeight: "600" }}>{h.reason}</Text>
            <Muted>
              {fmtDate(h.createdAt)}
              {h.expiresAt ? ` · vale até ${fmtDate(h.expiresAt)}` : ""}
            </Muted>
          </View>
          <Text style={{ fontWeight: "800", color: h.amount < 0 ? C.danger : C.success }}>
            {h.amount > 0 ? "+" : "–"}
            {h.kind === "CASHBACK" ? brl(Math.abs(h.amount)) : `${Math.abs(h.amount)} pts`}
          </Text>
        </View>
      ))}
    </Screen>
  );
}
