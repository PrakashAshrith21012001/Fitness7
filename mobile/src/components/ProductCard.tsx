import { useState } from "react";
import { Pressable, ScrollView, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "@/components/Text";
import { Image } from "@/components/Img";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { inr, offPct, type Product } from "@f7/content";
import { store as sc } from "@/theme/ThemeProvider";
import { useCart } from "@/state/cart";
import { productImage } from "@/lib/storeImages";
import { ST, shadow } from "@/components/StoreUI";

/**
 * Zepto's product surfaces, one for one:
 *
 *   Stepper      pink outlined "ADD" pill → pink filled "− 1 +"
 *   ProductCard  portrait tile: pale image with "Pick" chip + ♡, ADD over
 *                the image corner, green price badge + struck MRP, "₹X OFF",
 *                name, unit, two tiny notes
 *   DealCard     cult store's deal tile: image, BESTSELLER tag, name, ★ 4.7 |
 *                20 Reviews, price MRP % OFF, ADD
 *   ProductRow   cart line: thumb, name, unit, − n + right, price with struck MRP
 *   ProductRail  horizontal scroller of ProductCards
 *   CartPill     floating "Unlock free delivery" black pill + pink "Cart · N items"
 */

const TAG: Record<NonNullable<Product["tag"]>, { label: string; bg: string; fg: string }> = {
  select: { label: "Pick", bg: "#efe6ff", fg: "#6b3fd6" },
  bestseller: { label: "Bestseller", bg: "#111", fg: "#fff" },
  new: { label: "New", bg: sc.greenSoft, fg: sc.green },
  deal: { label: "Deal", bg: sc.goldSoft, fg: "#9a6b00" },
};

export function Stepper({ id, compact, style }: { id: string; compact?: boolean; style?: StyleProp<ViewStyle> }) {
  const { qty, add, remove } = useCart();
  const n = qty(id);
  const h = compact ? 34 : 42;
  if (n === 0) {
    return (
      <Pressable onPress={() => add(id)} accessibilityRole="button" accessibilityLabel="Add to cart" hitSlop={8} style={({ pressed }) => [{ height: h, minWidth: compact ? 64 : 72, borderRadius: 20, backgroundColor: sc.ink, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 }, shadow.card, pressed && { opacity: 0.7 }, style]}>
        <Text style={{ color: sc.on, fontSize: 14, fontWeight: "600" }}>Add</Text>
      </Pressable>
    );
  }
  return (
    <View style={[{ height: h, minWidth: compact ? 70 : 72, borderRadius: 20, backgroundColor: sc.ink, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 }, shadow.card, style]}>
      <Pressable onPress={() => remove(id)} accessibilityRole="button" accessibilityLabel="Remove one" hitSlop={8} style={{ width: 24, height: h, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="remove" size={16} color={sc.on} />
      </Pressable>
      <Text style={{ color: sc.on, fontSize: 15, fontWeight: "600" }}>{n}</Text>
      <Pressable onPress={() => add(id)} accessibilityRole="button" accessibilityLabel="Add one" hitSlop={8} style={{ width: 24, height: h, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="add" size={16} color={sc.on} />
      </Pressable>
    </View>
  );
}

function Heart({ size = 16 }: { size?: number }) {
  const [on, setOn] = useState(false);
  return (
    <Pressable onPress={() => setOn((v) => !v)} accessibilityRole="button" accessibilityLabel={on ? "Remove from wishlist" : "Add to wishlist"} hitSlop={8} style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={on ? "heart" : "heart-outline"} size={size} color={on ? sc.pink : sc.muted} />
    </Pressable>
  );
}

export function PriceLine({ p, big }: { p: Product; big?: boolean }) {
  const off = p.mrpINR - p.priceINR;
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <ST size={big ? 20 : 16} weight="600">{inr(p.priceINR)}</ST>
        <ST size={big ? 13 : 11} muted strike>{inr(p.mrpINR)}</ST>
      </View>
      {off > 0 ? <ST size={big ? 14 : 13} weight="500" color={sc.green} style={{ marginTop: 2 }}>{inr(off)} off</ST> : null}
    </View>
  );
}

export function ProductCard({ p, width = 160, style }: { p: Product; width?: number; style?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  const tag = p.tag ? TAG[p.tag] : null;
  return (
    <View style={[{ width, backgroundColor: sc.bg }, style]}>
      <Pressable onPress={() => router.push({ pathname: "/store/product/[id]", params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name}>
        <View style={{ width, height: width, borderRadius: 20, backgroundColor: sc.bg2, overflow: "visible" }}>
          <Image source={productImage(p.image)} style={{ width, height: width, borderRadius: 20 }} resizeMode="cover" />
          {tag ? (
            <View style={{ position: "absolute", top: 6, left: 6, backgroundColor: tag.bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: tag.fg, fontSize: 12, fontWeight: "600" }}>{tag.label}</Text>
            </View>
          ) : null}
          <View style={{ position: "absolute", top: 2, right: 2 }}>
            <Heart />
          </View>
          <View style={{ position: "absolute", right: 6, bottom: -10 }}>
            <Stepper id={p.id} compact />
          </View>
        </View>
      </Pressable>
      <View style={{ paddingTop: 16, paddingHorizontal: 2 }}>
        <PriceLine p={p} />
        <ST size={14.5} weight="600" numberOfLines={2} style={{ marginTop: 5, minHeight: 38 }}>{p.name}</ST>
        <ST size={13} muted style={{ marginTop: 2 }}>{p.unit}</ST>
        {p.notes?.length ? (
          <ST size={12.5} color={sc.muted} numberOfLines={1} style={{ marginTop: 3 }}>{p.notes.join(" · ")}</ST>
        ) : null}
      </View>
    </View>
  );
}

/** cult store's tile: image, tag, name, rating | reviews, price MRP % OFF, ADD */
export function DealCard({ p, width = 168 }: { p: Product; width?: number }) {
  const router = useRouter();
  return (
    <View style={{ width, backgroundColor: sc.bg, borderRadius: 24, overflow: "hidden" }}>
      <Pressable onPress={() => router.push({ pathname: "/store/product/[id]", params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name}>
        <View style={{ width, height: width * 1.02, backgroundColor: sc.bg }}>
          <Image source={productImage(p.image)} style={{ width, height: width * 1.02 }} resizeMode="cover" />
          {p.tag === "bestseller" ? (
            <View style={{ position: "absolute", top: 10, left: 10, backgroundColor: "rgba(8,24,29,0.72)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
              <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>Bestseller</Text>
            </View>
          ) : null}
        </View>
        <View style={{ padding: 10, gap: 4 }}>
          <ST size={15} weight="600" numberOfLines={1}>{p.name}</ST>
          <ST size={13} muted>{p.unit}</ST>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <ST size={17} weight="600">{inr(p.priceINR)}</ST>
            <ST size={13} muted><ST size={13} muted strike>{inr(p.mrpINR)}</ST></ST>
          </View>
          <ST size={13} weight="500" color={sc.green}>{offPct(p)}% off</ST>
        </View>
      </Pressable>
      <View style={{ paddingHorizontal: 10, paddingBottom: 10 }}>
        <Stepper id={p.id} style={{ alignSelf: "stretch" }} />
      </View>
    </View>
  );
}

export function ProductRow({ p, qty }: { p: Product; qty: number }) {
  const router = useRouter();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 }}>
      <Pressable onPress={() => router.push({ pathname: "/store/product/[id]", params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name} style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: sc.bg2, overflow: "hidden" }}>
        <Image source={productImage(p.image)} style={{ width: 52, height: 52 }} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <ST size={13} weight="600" numberOfLines={2}>{p.name}</ST>
        <ST size={13} muted style={{ marginTop: 2 }}>{p.unit}</ST>
      </View>
      <View style={{ alignItems: "flex-end", gap: 6 }}>
        <Stepper id={p.id} compact />
        <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
          <ST size={13} muted strike>{inr(p.mrpINR * qty)}</ST>
          <ST size={13} weight="600">{inr(p.priceINR * qty)}</ST>
        </View>
      </View>
    </View>
  );
}

export function ProductRail({ items, width = 150, deal }: { items: Product[]; width?: number; deal?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 12, paddingBottom: 6 }}>
      {items.map((p) => (deal ? <DealCard key={p.id} p={p} width={width} /> : <ProductCard key={p.id} p={p} width={width} />))}
    </ScrollView>
  );
}

/** Floating Zepto pills: black "Unlock free delivery · Shop for ₹N more" + pink "Cart · N items". Hidden when the cart is empty. */
export function CartPill({ bottom = 16 }: { bottom?: number }) {
  const router = useRouter();
  const { bill } = useCart();
  if (bill.count === 0) return null;
  const unlocked = bill.toFreeDeliveryINR === 0;
  const nextCoupon = unlocked ? Math.max(0, 1200 - bill.itemsINR) : 0;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 12, right: 12, bottom, flexDirection: "row", gap: 10, alignItems: "flex-end" }}>
      <Pressable onPress={() => router.push("/store/cart")} accessibilityRole="button" accessibilityLabel="Offers" style={[{ flex: 1, backgroundColor: "#141414", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 }, shadow.card]}>
        <View style={{ position: "absolute", top: -9, right: 14, backgroundColor: sc.pink, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Text style={{ color: "#fff", fontSize: 11.5, fontWeight: "600" }}>Offers</Text>
          <Ionicons name="chevron-up" size={9} color="#fff" />
        </View>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={unlocked ? "pricetag-outline" : "bicycle-outline"} size={14} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>{unlocked ? (nextCoupon > 0 ? "Unlock extra ₹50 OFF" : "₹50 OFF applied") : "Unlock free delivery"}</Text>
          <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11.5 }}>{unlocked ? (nextCoupon > 0 ? `Shop for ${inr(nextCoupon)} more` : "Free delivery + coupon on") : `Shop for ${inr(bill.toFreeDeliveryINR)} more`}</Text>
        </View>
      </Pressable>
      <Pressable onPress={() => router.push("/store/cart")} accessibilityRole="button" accessibilityLabel={`Cart, ${bill.count} items`} style={[{ backgroundColor: "#ffffff", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 8 }, shadow.card]}>
        <View style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="cart" size={16} color="#15414e" />
        </View>
        <View>
          <Text style={{ color: "#15414e", fontSize: 13, fontWeight: "600" }}>Cart</Text>
          <Text style={{ color: "#15414e", fontSize: 11.5 }}>{bill.count} item{bill.count === 1 ? "" : "s"}</Text>
        </View>
      </Pressable>
    </View>
  );
}
