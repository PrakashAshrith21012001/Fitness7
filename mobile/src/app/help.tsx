import { useState } from "react";
import { Linking, View } from "react-native";
import { useRouter } from "expo-router";
import { faqs, wa } from "@f7/content";
import { Group, Row, Screen } from "@/components/Screen";
import { Body, Display, LimeButton } from "@/components/ui";
import { Accordion, Breadcrumbs, SearchBar } from "@/components/parts";

const APP = [
  { q: "How do I check in?", a: "Open Check in, tap Scan to check in and point your phone at the QR on the desk screen. You can also open the QR with your normal phone camera." },
  { q: "The scan says my number isn't on the list", a: "The gym has a different number for you, or you haven't been added yet. Give the desk the number you use in the app and they'll fix it in a minute." },
  { q: "The scan says the code has changed", a: "The code at the desk changes every 30 seconds. Scan the one showing now." },
  { q: "My phone has no internet", a: "Tell the desk your name. They can mark you in from their side." },
];
const has = (f: { q: string }, words: RegExp) => words.test(f.q);
const TOPICS = [
  { id: "app", label: "Check-in and the app", icon: "qr-code-outline" as const, items: APP },
  { id: "joining", label: "Joining and fees", icon: "card-outline" as const, items: faqs.filter((f) => has(f, /try|fee|freeze/i)) },
  { id: "training", label: "Training and treks", icon: "barbell-outline" as const, items: faqs.filter((f) => !has(f, /try|fee|freeze/i)) },
];

/** Help: search everything, or go topic by topic. */
export default function Help() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const t = TOPICS.find((x) => x.id === topic);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? TOPICS.flatMap((x) => x.items).filter((f) => words.every((w) => `${f.q} ${f.a}`.toLowerCase().includes(w))) : [];

  return (
    <Screen title="Help">
      <SearchBar value={q} onChange={setQ} placeholder="Search help" />
      {words.length ? (
        <View style={{ marginTop: 18 }}><Accordion key={q} items={hits} empty="No answer for that yet. Message the gym and a person will help." /></View>
      ) : t ? (
        <View style={{ marginTop: 10 }}>
          <Breadcrumbs path={[{ label: "Help", onPress: () => setTopic(null) }, { label: t.label }]} />
          <Display size="h2" style={{ marginTop: 6, marginBottom: 14 }}>{t.label}</Display>
          <Accordion items={t.items} />
        </View>
      ) : (
        <Group title="Topics">{TOPICS.map((x, i) => <Row key={x.id} first={i === 0} icon={x.icon} label={x.label} value={`${x.items.length} answers`} onPress={() => setTopic(x.id)} />)}</Group>
      )}
      <Body style={{ marginTop: 28 }}>Still stuck?</Body>
      <View style={{ gap: 10, marginTop: 10 }}>
        <LimeButton label="WhatsApp the gym" icon="logo-whatsapp" onPress={() => void Linking.openURL(wa.general()).catch(() => {})} />
        <LimeButton label="Ask F7" icon="chatbubble-ellipses" variant="outline" onPress={() => router.push("/chat")} />
      </View>
    </Screen>
  );
}
