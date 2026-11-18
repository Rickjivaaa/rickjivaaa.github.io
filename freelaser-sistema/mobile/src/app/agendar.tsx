import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { api, fmtDateTime } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/lib/auth";
import type { BookOption, Gender } from "@/lib/types";
import { Button, Card, Chip, ErrorBox, Label, Loading, Muted, Screen, Title } from "@/components/ui";
import { C } from "@/theme";

type Options = {
  options: BookOption[];
  canEval: boolean;
  evalUsed: boolean;
  hasCpf: boolean;
  areas: { slug: string; name: string; gender: string }[];
  units: { slug: string; name: string; address: string; maxAdvanceDays: number; closedDays: number[] }[];
};

const DEPIL: Record<Gender, string> = { FEMALE: "depilacao-feminina", MALE: "depilacao-masculina" };
const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function nextDays(n: number) {
  const base = new Date(Date.now() - 3 * 3600e3); // fuso da clínica (-03:00)
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(base.getTime() + i * 864e5);
    return { date: d.toISOString().slice(0, 10), wd: d.getUTCDay(), label: `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}` };
  });
}

/** Mesmas regras do site: avaliação grátis (1 por CPF) ou sessões de pacotes pagos. */
export default function Agendar() {
  const q = useLocalSearchParams<{ mode?: string; credito?: string; remarcar?: string }>();
  const { user, refresh } = useAuth();
  const mode = q.mode === "avaliacao" ? "avaliacao" : "pacotes";
  const { data, error, loading } = useApi<Options>(`booking/options?mode=${mode}${q.remarcar ? `&remarcar=${q.remarcar}` : ""}`);

  const [opt, setOpt] = useState<BookOption | null>(null);
  const [unit, setUnit] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [areas, setAreas] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slotState, setSlotState] = useState<{ key: string; slots: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // pré-seleciona: remarcação, crédito vindo de "Pacotes", avaliação, ou opção única
  useEffect(() => {
    if (!data || opt) return;
    const o = data.options.find((x) => x.key === q.credito) ?? (data.options.length === 1 ? data.options[0] : null);
    if (o) pick(o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function pick(o: BookOption) {
    setOpt(o);
    setAreas(o.areaSlugs ?? []);
    // gênero do perfil já vem marcado (dá para trocar no passo "Para quem?")
    setGender(o.genders.length === 1 ? o.genders[0] : user?.gender && o.genders.includes(user.gender) ? user.gender : "");
    setDate("");
    setTime("");
  }

  const service = opt ? (opt.serviceSlug ?? (gender ? DEPIL[gender] : "")) : "";
  const needsAreas = !!opt && opt.serviceSlug === null && opt.areaSlugs === null;
  const u = data?.units.find((x) => x.slug === unit);
  const days = useMemo(() => nextDays(Math.min(u?.maxAdvanceDays ?? 30, 30)), [u]);

  // horários livres: a resposta fica guardada com a "chave" da consulta; chave diferente = carregando
  const slotKey = unit && service && date && (!needsAreas || areas.length) ? `unit=${unit}&service=${service}&date=${date}&areas=${opt?.serviceSlug ? "" : areas.join(",")}` : "";
  const slots = slotState?.key === slotKey ? slotState.slots : null;
  useEffect(() => {
    if (!slotKey) return;
    let alive = true;
    api<{ slots: string[] }>(`booking/slots?${slotKey}`)
      .then((r) => alive && setSlotState({ key: slotKey, slots: r.slots }))
      .catch(() => alive && setSlotState({ key: slotKey, slots: [] }));
    return () => {
      alive = false;
    };
  }, [slotKey]);
  const pickedTime = slots?.includes(time) ? time : "";

  async function confirm() {
    if (!opt || !gender) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ startsAt: string }>("booking", {
        method: "POST",
        body: { unit, service, gender, areas: opt.serviceSlug ? [] : areas, date, time: pickedTime, creditId: opt.creditId, rescheduleId: opt.rescheduleId },
      });
      refresh(); // o primeiro agendamento grava o gênero no perfil
      Alert.alert("Agendado!", `${opt.label}\n${fmtDateTime(r.startsAt)} · ${u?.name}`);
      router.replace("/agenda");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) return <Loading />;
  if (!data) return <Screen><ErrorBox msg={error} /></Screen>;

  if (!data.options.length) {
    return (
      <Screen>
        <Title>{mode === "avaliacao" ? "Avaliação grátis" : "Sessões do pacote"}</Title>
        <Card tone="soft">
          <Text style={{ fontWeight: "800", color: C.ink, fontSize: 16 }}>
            {mode === "avaliacao" ? (!data.hasCpf ? "Falta seu CPF" : "Você já agendou sua avaliação") : "Você ainda não tem pacotes com sessões"}
          </Text>
          <Muted>
            {mode === "avaliacao"
              ? !data.hasCpf
                ? "A avaliação grátis é uma por CPF. Cadastre o seu no site (Área do Cliente → Dados pessoais)."
                : "É uma por CPF. Se cancelar ou faltar, pode marcar de novo."
              : "Compre um pacote na loja; depois do pagamento as sessões aparecem aqui."}
          </Muted>
        </Card>
      </Screen>
    );
  }

  const ready = !!opt && !!unit && !!gender && (!needsAreas || areas.length > 0) && !!date && !!pickedTime;

  return (
    <Screen>
      <Title>{opt?.kind === "reschedule" ? "Remarcar" : mode === "avaliacao" ? "Avaliação grátis" : "Agendar sessão"}</Title>
      {mode === "avaliacao" && <Muted>Sem custo e sem compromisso: você vem à clínica e recebe um plano para o seu tipo de pele e pelo.</Muted>}
      <ErrorBox msg={err} />

      {data.options.length > 1 && (
        <>
          <Label>1. O que você vai agendar?</Label>
          {data.options.map((o) => (
            <Pressable key={o.key} onPress={() => pick(o)} accessibilityRole="radio" accessibilityState={{ selected: opt?.key === o.key }}>
              <Card style={{ borderWidth: 2, borderColor: opt?.key === o.key ? C.accent : "transparent" }}>
                <Text style={{ fontWeight: "800", fontSize: 16, color: C.ink }}>{o.label}</Text>
                <Muted>{o.sub}</Muted>
              </Card>
            </Pressable>
          ))}
        </>
      )}
      {opt && data.options.length === 1 && (
        <Card tone="soft">
          <Text style={{ fontWeight: "800", color: C.brand }}>{opt.label}</Text>
          <Muted>{opt.kind === "credit" ? `Usa 1 sessão do pacote · ${opt.sub}` : opt.sub}</Muted>
        </Card>
      )}

      {opt && (
        <>
          <Label>Unidade</Label>
          <View style={{ gap: 8 }}>
            {data.units.map((x) => (
              <Chip key={x.slug} label={x.name} on={unit === x.slug} onPress={() => (setUnit(x.slug), setDate(""))} />
            ))}
          </View>

          {opt.genders.length > 1 && (
            <>
              <Label>Para quem?</Label>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {opt.genders.map((g) => (
                  <Chip key={g} label={g === "FEMALE" ? "Mulher" : "Homem"} on={gender === g} onPress={() => setGender(g)} />
                ))}
              </View>
            </>
          )}

          {needsAreas && gender && (
            <>
              <Label>Áreas</Label>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {data.areas
                  .filter((a) => a.gender === "BOTH" || a.gender === gender)
                  .map((a) => (
                    <Chip key={a.slug} label={a.name} on={areas.includes(a.slug)} onPress={() => setAreas((s) => (s.includes(a.slug) ? s.filter((x) => x !== a.slug) : [...s, a.slug]))} />
                  ))}
              </View>
            </>
          )}

          {unit && gender && (
            <>
              <Label>Dia</Label>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {days.map((d) => {
                  const closed = u?.closedDays.includes(d.wd);
                  if (closed) return null;
                  return <Chip key={d.date} label={`${WD[d.wd]} ${d.label}`} on={date === d.date} onPress={() => setDate(d.date)} />;
                })}
              </View>
            </>
          )}

          {date && (
            <>
              <Label>Horário</Label>
              {slots === null ? (
                <Loading />
              ) : slots.length === 0 ? (
                <Muted>Sem horários livres nesse dia. Escolha outro.</Muted>
              ) : (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {slots.map((t) => (
                    <Chip key={t} label={t} on={pickedTime === t} onPress={() => setTime(t)} />
                  ))}
                </View>
              )}
            </>
          )}
        </>
      )}

      <Button title={opt?.kind === "credit" ? "Confirmar (usa 1 sessão)" : "Confirmar agendamento"} variant="brand" onPress={confirm} loading={busy} disabled={!ready} />
    </Screen>
  );
}
