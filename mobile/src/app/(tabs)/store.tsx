import { useMemo, useRef, useState } from "react";
import { Linking, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { Text, TextInput } from "@/components/Text";
import { Image } from "@/components/Img";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { dealProducts, inr, products, productsIn, storeCategories, waLink, type Product } from "@f7/content";
import { store as sc } from "@/theme/ThemeProvider";
import { productImage } from "@/lib/storeImages";
import { CartPill, DealCard, ProductCard } from "@/components/ProductCard";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Dot, GoButton, IconBtn, Mist, PillRow, softShadow } from "@/components/look";
import { Glass } from "@/components/motion";
import { useCart } from "@/state/cart";
import { isDark } from "@/theme/mode";
import { SectionTitle, ST } from "@/components/StoreUI";
import { RecentList } from "@/components/extras";
import { useRecents } from "@/lib/recents";

/** The shop: a few picks in full, the essentials, every shelf, then the deals. */

const ESSENTIALS: [string, string, string][] = [
  ["shaker", "Shaker", "#cfe0ea"], ["massage-gun", "Massage gun", "#ffe3a8"], ["db-5", "Dumbbells", "#cdeedd"], ["yoga-mat", "Yoga mat", "#f6d6df"],
  ["gym-bag", "Duffle bag", "#d9dde3"], ["jump-rope", "Jump rope", "#d3f0e2"], ["gloves", "Gloves", "#e3defa"],
];

const SECTIONS: { title: string; categories: string[]; tiles: [string, string] }[] = [
  { title: "Women's Activewear", categories: ["womens"], tiles: ["New arrivals", "T-Shirts"] },
  { title: "Footwear", categories: ["footwear"], tiles: ["Trainers", "Runners"] },
  { title: "Recovery Zone", categories: ["recovery"], tiles: ["Massage Guns", "Rollers"] },
  { title: "Accessories", categories: ["bottles", "yoga", "weights"], tiles: ["Bottles", "Sports & Gym"] },
  { title: "Cardio Equipment", categories: ["cardio"], tiles: ["Walkpads", "Ropes & Bands"] },
];

export default function StoreHome() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const scroller = useRef<ScrollView>(null);
  const input = useRef<TextInput>(null);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [slide, setSlide] = useState(0);
  const past = useRecents("store");
  const [dealsY, setDealsY] = useState(0);
  const heroW = width - 72;
  const tile = (width - 32 - 20) / 3;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [] as Product[];
    return products.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q));
  }, [query]);

  const deals = useMemo(() => dealProducts(), []);
  const heroes = useMemo(() => ["whey-1kg", "creatine", "massage-gun", "trainer-shoe"].map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[], []);
  const { bill } = useCart();
  const insets = useSafeAreaInsets();
  const pill = (label: string, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ height: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: "center", backgroundColor: sc.bg }, softShadow, pressed && { opacity: 0.75 }]}>
      <ST size={14.5} weight="500">{label}</ST>
    </Pressable>
  );
  const openSearch = () => {
    setSearching(true);
    scroller.current?.scrollTo({ y: 0, animated: true });
    setTimeout(() => input.current?.focus(), 50);
  };
  const whatsapp = () => Linking.openURL(waLink("Hi Fitness 7! I want to order from the store. Could you help me with availability and delivery?")).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: sc.bg2 }}>
      <StatusBar style={isDark() ? "light" : "dark"} />
      <Mist tone="blue" />
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: 10, flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Text accessibilityRole="header" style={{ flex: 1, color: sc.ink, fontSize: 29, fontWeight: "600", letterSpacing: -0.4 }}>For you</Text>
        <IconBtn icon="search-outline" label="Search" onPress={openSearch} />
        <IconBtn icon="menu-outline" label="Menu" onPress={() => router.push("/store/menu")} />
        <IconBtn icon="bag-outline" label="Cart" badge={bill.count} onPress={() => router.push("/store/cart")} />
      </View>
      <ScrollView ref={scroller} contentContainerStyle={{ paddingBottom: 200 }} keyboardShouldPersistTaps="handled">
        {searching ? (
          <View style={{ paddingHorizontal: 12, paddingTop: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: sc.line, borderRadius: 16, paddingHorizontal: 12, height: 44, backgroundColor: sc.bg2 }}>
              <Ionicons name="search-outline" size={18} color={sc.muted} />
              <TextInput ref={input} value={query} onChangeText={setQuery} placeholder='Search "whey protein"' placeholderTextColor={sc.muted} style={{ flex: 1, fontSize: 15, color: sc.ink }} accessibilityLabel="Search products" returnKeyType="search" onSubmitEditing={() => results.length && past.keep(query)} />
              <Pressable onPress={() => { setQuery(""); setSearching(false); }} accessibilityRole="button" accessibilityLabel="Close search" hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={sc.muted} />
              </Pressable>
            </View>
            {query.trim() ? (
              results.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 14 }}>
                  {results.map((p) => <View key={p.id} onTouchEnd={() => past.keep(query)}><ProductCard p={p} width={(width - 36) / 2} /></View>)}
                </View>
              ) : (
                <ST muted style={{ marginTop: 14 }}>No products match “{query}”.</ST>
              )
            ) : <RecentList list={past.list} onPick={setQuery} onClear={past.clear} ink={sc.ink} sub={sc.muted} />}
          </View>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 14 }}>
          {([["Protein", "nutrition"], ["Recovery", "recovery"], ["Weights", "weights"], ["Yoga", "yoga"]] as const).map(([label, id]) => pill(label, () => router.push({ pathname: "/store/category/[id]", params: { id } })))}
          {pill("Deals", () => scroller.current?.scrollTo({ y: dealsY, animated: true }))}
          {pill("F7 Express", () => router.push("/store/express"))}
          {pill("My orders", () => router.push("/store/orders"))}
          {pill("Account", () => router.push("/store/account"))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} onScroll={(e) => setSlide(Math.max(0, Math.min(heroes.length - 1, Math.round(e.nativeEvent.contentOffset.x / (heroW + 12)))))} scrollEventThrottle={32} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 12 }} snapToInterval={heroW + 12} decelerationRate="fast">
          {heroes.map((p) => <HeroProduct key={p.id} p={p} width={heroW} />)}
        </ScrollView>
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 6 }}>
          {heroes.map((b, i) => <View key={b.id} style={{ width: i === slide ? 34 : 24, height: 4, borderRadius: 2, backgroundColor: i === slide ? sc.ink : sc.line }} />)}
        </View>

        <SectionTitle title="Gym essentials" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 11, paddingHorizontal: 16, paddingBottom: 14 }}>
          {ESSENTIALS.map(([id, name, tint]) => {
            const p = products.find((x) => x.id === id);
            if (!p) return null;
            return (
              <Pressable key={id} onPress={() => router.push({ pathname: "/store/product/[id]", params: { id } })} accessibilityRole="button" accessibilityLabel={`${name}, ${inr(p.priceINR)}`} style={({ pressed }) => [{ width: 122, height: 212, borderRadius: 61, overflow: "hidden", backgroundColor: sc.bg }, softShadow, pressed && { opacity: 0.85 }]}>
                <LinearGradient colors={isDark() ? ["#3a4144", "#1e2122"] : [tint, "#ffffff"]} locations={[0.1, 0.9]} style={{ flex: 1, alignItems: "center", paddingTop: 24, paddingHorizontal: 10 }}>
                  <Image source={productImage(p.image)} style={{ width: 98, height: 98 }} resizeMode="contain" />
                  <ST size={15} weight="600" center numberOfLines={1} style={{ marginTop: 10 }}>{name}</ST>
                  <ST size={14} muted center>{inr(p.priceINR)}</ST>
                </LinearGradient>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Everything Fitness 7 */}
        <SectionTitle title="Everything Fitness 7" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 16 }}>
          {storeCategories.map((c) => (
            <Pressable key={c.id} onPress={() => router.push({ pathname: "/store/category/[id]", params: { id: c.id } })} accessibilityRole="button" accessibilityLabel={c.name} style={({ pressed }) => [{ width: tile }, pressed && { opacity: 0.8 }]}>
              <View style={{ width: tile, height: tile, borderRadius: 24, overflow: "hidden", backgroundColor: c.tint }}>
                <Image source={productImage(c.image)} style={{ width: tile, height: tile }} resizeMode="cover" />
              </View>
              <ST size={13} weight="500" center style={{ marginTop: 6 }} numberOfLines={1}>{c.name}</ST>
            </Pressable>
          ))}
        </View>

        {/* Deal of the Day */}
        <View onLayout={(e) => setDealsY(e.nativeEvent.layout.y)}>
          <DealRail deals={deals} />
        </View>

        {/* Sections */}
        {SECTIONS.map((s) => {
          const items = s.categories.flatMap((c) => productsIn(c));
          const cats = storeCategories.filter((c) => s.categories.includes(c.id));
          return (
            <View key={s.title}>
              <SectionTitle title={s.title} />
              <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 16, marginBottom: 12 }}>
                {s.tiles.map((label, i) => {
                  const c = cats[Math.min(i, cats.length - 1)];
                  const img = items[i * 2]?.image ?? c.image;
                  return (
                    <Pressable key={label} onPress={() => router.push({ pathname: "/store/category/[id]", params: { id: c.id } })} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ flex: 1, height: 200, borderRadius: 24, overflow: "hidden", backgroundColor: c.tint }, pressed && { opacity: 0.85 }]}>
                      <Image source={productImage(img)} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                      <View style={{ position: "absolute", top: 10, left: 10, backgroundColor: sc.bg, paddingHorizontal: 13, paddingVertical: 6, borderRadius: 16 }}>
                        <ST size={13.5} weight="600">{label}</ST>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 12 }}>
                {items.slice(0, 6).map((p) => <DealCard key={p.id} p={p} width={150} />)}
              </ScrollView>
            </View>
          );
        })}
        <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
          <PillRow icon="logo-whatsapp" title="Order on WhatsApp" sub="Ask what is in stock today" right={<Dot icon="chevron-forward" />} onPress={whatsapp} />
        </View>
      </ScrollView>

      <CartPill bottom={Math.max(insets.bottom, 12) + 84} />
    </View>
  );
}

/** One product on its own card: a glass panel with what matters, and one button. */
function HeroProduct({ p, width }: { p: Product; width: number }) {
  const router = useRouter();
  const { qty, add } = useCart();
  const n = qty(p.id);
  const [name, kind] = p.name.replace("Fitness 7 ", "").split(" · ");
  const dark = isDark();
  return (
    <Pressable onPress={() => router.push({ pathname: "/store/product/[id]", params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={`${p.name}, ${inr(p.priceINR)}`} style={[{ width, height: 330, borderRadius: 32, borderCurve: "continuous", overflow: "hidden", backgroundColor: dark ? "#2a3033" : "#cfdae1" }, softShadow]}>
      <LinearGradient colors={dark ? ["#3a4347", "#23282a"] : ["#c9d5dd", "#e6edf1"]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <Image source={productImage(p.image)} style={{ position: "absolute", right: -26, top: 62, width: 226, height: 226 }} resizeMode="contain" />
      <Glass radius={24} intensity={28} strength="light" style={{ position: "absolute", left: 12, top: 12, bottom: 12, width: Math.min(208, width * 0.66), padding: 16, justifyContent: "space-between" }}>
        <View>
          <ST size={22} weight="600" numberOfLines={2}>{name}</ST>
          <ST size={14} muted style={{ marginTop: 2 }}>{[kind, p.unit].filter(Boolean).join(", ")}</ST>
          <View style={{ gap: 7, marginTop: 12, alignItems: "flex-start" }}>
            {(p.notes ?? []).slice(0, 2).map((x) => <View key={x} style={{ backgroundColor: dark ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.85)", borderRadius: 14, paddingHorizontal: 11, paddingVertical: 5 }}><ST size={12.5}>{x}</ST></View>)}
          </View>
        </View>
        <View>
          <ST size={23} weight="600" style={{ marginBottom: 10 }}>{inr(p.priceINR)}</ST>
          <GoButton label={n ? `In bag, ${n}` : "Add to bag"} icon={n ? "bag-check-outline" : "add"} onPress={() => (n ? router.push("/store/cart") : add(p.id))} />
        </View>
      </Glass>
    </Pressable>
  );
}

function DealRail({ deals }: { deals: Product[] }) {
  const ref = useRef<ScrollView>(null);
  const [x, setX] = useState(0);
  const step = 178;
  const scrollBy = (dx: number) => {
    const nx = Math.max(0, x + dx);
    setX(nx);
    ref.current?.scrollTo({ x: nx, animated: true });
  };
  return (
    <View style={{ marginTop: 22 }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8, marginBottom: 10 }}>
        <Pressable onPress={() => scrollBy(-step * 2)} accessibilityRole="button" accessibilityLabel="Previous deals" hitSlop={8} style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="chevron-back" size={20} color={sc.ink} />
        </Pressable>
        <ST size={20} weight="600" style={{ flex: 1, marginLeft: 8 }}>Deals today</ST>
        <Pressable onPress={() => scrollBy(step * 2)} accessibilityRole="button" accessibilityLabel="Next deals" hitSlop={8} style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="chevron-forward" size={20} color={sc.ink} />
        </Pressable>
      </View>
      <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setX(e.nativeEvent.contentOffset.x)} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 12 }}>
        {deals.map((p) => <DealCard key={p.id} p={p} />)}
      </ScrollView>
    </View>
  );
}
