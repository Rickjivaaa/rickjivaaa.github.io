import { Alert, Text, View } from "react-native";
import { api, fmtDateTime } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button, Card, ErrorBox, Loading, Muted, Screen } from "@/components/ui";
import { C } from "@/theme";

type Comment = { id: string; text: string; author: string; post: string; createdAt: string };

export default function AdminComentarios() {
  const { data, error, loading, reload, setData } = useApi<{ items: Comment[] }>("admin/comments");

  async function moderate(c: Comment, status: "APPROVED" | "REJECTED") {
    // tira da lista na hora; se der erro, recarrega
    setData((d) => (d ? { items: d.items.filter((x) => x.id !== c.id) } : d));
    try {
      await api(`admin/comments/${c.id}`, { method: "POST", body: { status } });
    } catch (e) {
      Alert.alert("Erro", (e as Error).message);
      reload();
    }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading && !!data}>
      <ErrorBox msg={error} />
      {loading && !data ? <Loading /> : null}
      {data?.items.length === 0 ? <Muted>Nenhum comentário aguardando moderação.</Muted> : null}
      {data?.items.map((c) => (
        <Card key={c.id}>
          <Muted>
            {c.author} em “{c.post}” · {fmtDateTime(c.createdAt)}
          </Muted>
          <Text style={{ color: C.ink, fontSize: 16 }}>{c.text}</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button small title="Aprovar" variant="brand" onPress={() => moderate(c, "APPROVED")} />
            <Button small title="Recusar" variant="danger" onPress={() => moderate(c, "REJECTED")} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
