import { Pressable, View } from "react-native";
import type { BottomTabBarProps } from "expo-router/tabs";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glass } from "@/components/motion";
import { useColors } from "@/theme/ThemeProvider";
import { useTr } from "@/lib/lang";
import { Text } from "@/components/Text";

const ICON: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap, string]> = {
  index: ["home", "home-outline", "Home"],
  fitness: ["barbell", "barbell-outline", "Fitness"],
  treks: ["trail-sign", "trail-sign-outline", "Treks"],
  store: ["bag-handle", "bag-handle-outline", "Store"],
  transform: ["body", "body-outline", "Transform"],
};

/** Five round places in a floating bar. The one you are on is filled and names itself, so nobody has to guess an icon. */
export function FloatingTabs({ state, navigation }: BottomTabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const tr = useTr();
  const here = state.routes[state.index]?.name;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: Math.max(insets.bottom, 14), alignItems: "center" }}>
      <View style={{ borderRadius: 36 }}>
        <Glass radius={36} strength="strong" intensity={60} style={{ flexDirection: "row", padding: 6 }}>
          {state.routes.filter((r) => ICON[r.name]).map((r) => {
            const on = r.name === here;
            const [full, line, name] = ICON[r.name];
            return (
              <Pressable
                key={r.key}
                onPress={() => {
                  const e = navigation.emit({ type: "tabPress", target: r.key, canPreventDefault: true });
                  if (!on && !e.defaultPrevented) { Haptics.selectionAsync().catch(() => {}); navigation.navigate(r.name, r.params); }
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                aria-selected={on}
                accessibilityLabel={tr(name)}
                style={{ minWidth: 54, height: 58, borderRadius: 29, paddingHorizontal: on ? 14 : 6, alignItems: "center", justifyContent: "center", backgroundColor: on ? ("#ffffff") : "transparent" }}
              >
                <Ionicons name={on ? full : line} size={21} color={on ? ("#136a86") : colors.white} />
                <Text numberOfLines={1} style={{ marginTop: 2, fontSize: 11, lineHeight: 14, fontWeight: "600", color: on ? ("#136a86") : colors.muted }}>{tr(name)}</Text>
              </Pressable>
            );
          })}
        </Glass>
      </View>
    </View>
  );
}
