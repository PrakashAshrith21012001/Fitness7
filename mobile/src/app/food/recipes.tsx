import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { TextInput } from "@/components/Text";
import { Image } from "@/components/Img";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { RECIPES, RECIPE_CATEGORIES, RECIPE_FILTERS, fibrePer100, recipeDiet, recipeNutrition, recipesIn, searchRecipes, type HealthyRecipe } from "@f7/content";
import { HMHeader, HT, hm, tap } from "@/components/hm";
import { hasPhoto, photo } from "@/lib/photos";
import { DIET, RECIPE_ICON } from "@/lib/recipeIcon";

const TINT = Object.fromEntries(RECIPE_CATEGORIES.map((c) => [c.id, c.tint]));
/** how many a row on the first page and a list show before "See all" / "Show more" */
const ROW = 10;
const PAGE = 40;

/** Recipes — search, filters, category banners, then a row of recipes per category with See all. */
export default function Recipes() {
  const router = useRouter();
  const params = useLocalSearchParams<{ cat?: string }>();
  const cat = RECIPE_CATEGORIES.find((c) => c.id === params.cat);
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [shown, setShown] = useState(PAGE);
  const browsing = !q.trim() && !filters.length && !cat;
  const list = useMemo(() => {
    const on = RECIPE_FILTERS.filter((f) => filters.includes(f.id));
    return (q.trim() ? searchRecipes(q) : RECIPES).filter((r) => (!cat || r.category === cat.id) && on.every((f) => f.test(r)));
  }, [q, filters, cat]);
  const open = (r: HealthyRecipe) => { tap(); router.push(`/food/recipe?id=${r.id}` as never); };
  const toggle = (id: string) => {
    tap();
    setShown(PAGE);
    // veg, egg and non-veg replace each other; the rest add up
    const diet = ["veg", "egg", "nonveg"];
    setFilters((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...(diet.includes(id) ? f.filter((x) => !diet.includes(x)) : f), id]));
  };

  const pic = (r: HealthyRecipe, size: number, round: number) =>
    r.photo && hasPhoto(r.photo) ? (
      <Image source={photo(r.photo)} style={{ width: size, height: size, borderRadius: round }} resizeMode="cover" accessibilityIgnoresInvertColors />
    ) : (
      <View style={{ width: size, height: size, borderRadius: round, backgroundColor: `${TINT[r.category]}88`, borderWidth: 1, borderColor: hm.line, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={RECIPE_ICON[r.category]} size={size * 0.42} color="rgba(255,255,255,0.92)" />
      </View>
    );

  const tile = (r: HealthyRecipe) => {
    const n = recipeNutrition(r, fibrePer100);
    return (
      <Pressable key={r.id} onPress={() => open(r)} accessibilityRole="button" accessibilityLabel={`${r.name}, ${n?.perServing.kcal ?? ""} calories a serving, ${r.minutes} minutes`} style={{ width: 108, alignItems: "center" }}>
        {pic(r, 84, 28)}
        <HT size={12} color={hm.ink2} center numberOfLines={2} style={{ marginTop: 8 }}>{r.name}</HT>
        <HT size={11} color={hm.sub} center style={{ marginTop: 2 }}>{n?.perServing.kcal} Cal</HT>
      </Pressable>
    );
  };

  const row = (r: HealthyRecipe) => {
    const n = recipeNutrition(r, fibrePer100);
    const d = DIET[recipeDiet(r)];
    return (
      <Pressable key={r.id} onPress={() => open(r)} accessibilityRole="button" accessibilityLabel={`${r.name}, ${d.label}, ${n?.perServing.kcal ?? ""} calories and ${n?.perServing.protein ?? ""} grams protein a serving, ${r.minutes} minutes`} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 9 }}>
        {pic(r, 56, 18)}
        <View style={{ flex: 1 }}>
          <HT size={15} weight="500" numberOfLines={2}>{r.name}</HT>
          <HT size={12} color={hm.sub} style={{ marginTop: 3 }}>{r.minutes} min · {n?.perServing.kcal} Cal · {n?.perServing.protein} g protein</HT>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: d.color }} />
            <HT size={11} color={hm.sub}>{d.label}</HT>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color={hm.faint} />
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: hm.card }}>
      <HMHeader title={cat ? cat.label : "Recipes"} onBack={() => router.back()} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 14, marginBottom: 10, height: 40, borderRadius: 16, backgroundColor: hm.chip, paddingHorizontal: 10 }}>
        <Ionicons name="search" size={17} color={hm.sub} />
        <TextInput value={q} onChangeText={(t) => { setQ(t); setShown(PAGE); }} placeholder={`Search ${cat ? cat.label.toLowerCase() : `${RECIPES.length} recipes`}`} placeholderTextColor={hm.faint} accessibilityLabel="Search for a recipe" style={{ flex: 1, fontSize: 14, color: hm.ink, height: 38 }} />
        {q ? (
          <Pressable onPress={() => setQ("")} accessibilityRole="button" accessibilityLabel="Clear" hitSlop={8}>
            <Ionicons name="close-circle" size={17} color={hm.faint} />
          </Pressable>
        ) : null}
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 14, paddingBottom: 12 }}>
          {RECIPE_FILTERS.map((f) => {
            const on = filters.includes(f.id);
            return (
              <Pressable key={f.id} onPress={() => toggle(f.id)} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={`Filter: ${f.label}`} hitSlop={4} style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, justifyContent: "center", backgroundColor: on ? hm.ink : hm.chip }}>
                <HT size={13} weight="500" color={on ? hm.card : hm.ink2}>{f.label}</HT>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {!browsing ? (
          list.length ? (
            <>
              <HT size={12} color={hm.sub} style={{ paddingHorizontal: 14, paddingBottom: 4 }}>{list.length} {list.length === 1 ? "recipe" : "recipes"} · per serving</HT>
              {list.slice(0, shown).map(row)}
              {list.length > shown ? (
                <Pressable onPress={() => setShown((n) => n + PAGE)} accessibilityRole="button" style={{ alignSelf: "center", marginTop: 14, height: 44, borderRadius: 22, paddingHorizontal: 22, justifyContent: "center", backgroundColor: hm.chip }}>
                  <HT size={14} weight="500">Show more</HT>
                </Pressable>
              ) : null}
            </>
          ) : (
            <View style={{ alignItems: "center", marginTop: 30, paddingHorizontal: 30 }}>
              <HT size={14} color={hm.sub} center>{q.trim() ? `No recipe matches “${q.trim()}”${filters.length ? " with these filters" : ""}.` : "No recipe fits all these filters."}</HT>
              {filters.length ? (
                <Pressable onPress={() => setFilters([])} accessibilityRole="button" hitSlop={8} style={{ marginTop: 14 }}>
                  <HT size={14} weight="600">Clear filters</HT>
                </Pressable>
              ) : null}
            </View>
          )
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 14 }}>
              {RECIPE_CATEGORIES.map((c) => (
                <Pressable key={c.id} onPress={() => { tap(); router.push(`/food/recipes?cat=${c.id}` as never); }} accessibilityRole="button" accessibilityLabel={c.label} style={{ width: 170, height: 160, borderRadius: 16, overflow: "hidden", justifyContent: "flex-end" }}>
                  {c.photo && hasPhoto(c.photo) ? (
                    <>
                      <Image source={photo(c.photo)} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
                      <LinearGradient colors={["transparent", "rgba(0,0,0,0.75)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
                    </>
                  ) : (
                    <>
                      <LinearGradient colors={[`${c.tint}aa`, "rgba(8,24,20,0.75)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
                      <Ionicons name={RECIPE_ICON[c.id]} size={64} color="rgba(255,255,255,0.22)" style={{ position: "absolute", right: 12, top: 14 }} />
                    </>
                  )}
                  <View style={{ padding: 10 }}>
                    <HT size={14} weight="600" color="#fff">{c.label}</HT>
                    <HT size={12} color="rgba(255,255,255,0.85)" style={{ marginTop: 2 }}>{recipesIn(c.id).length} recipes</HT>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
            {RECIPE_CATEGORIES.map((c) => (
              <View key={c.id} style={{ marginTop: 22 }}>
                <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 14, marginBottom: 12 }}>
                  <HT size={15} weight="500" style={{ flex: 1 }}>{c.label}</HT>
                  <Pressable onPress={() => router.push(`/food/recipes?cat=${c.id}` as never)} accessibilityRole="button" accessibilityLabel={`See all ${c.label}`} hitSlop={8}>
                    <HT size={12} weight="500" color={hm.ink}>See all</HT>
                  </Pressable>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingHorizontal: 6 }}>
                  {recipesIn(c.id).slice(0, ROW).map(tile)}
                </ScrollView>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}
