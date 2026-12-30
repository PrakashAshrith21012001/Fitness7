import { useEffect } from "react";
import * as QuickActions from "expo-quick-actions";
import { useQuickActionRouting, type RouterAction } from "expo-quick-actions/router";

/** Press and hold the app icon: straight to the scanner, the food log or the camera. Works from the next installed build. */
export function Shortcuts() {
  useQuickActionRouting();
  useEffect(() => {
    void QuickActions.setItems<RouterAction>([
      { id: "scan", title: "Scan to check in", icon: "shortcut_scan", params: { href: "/scan" } },
      { id: "food", title: "Log a meal", icon: "shortcut_food", params: { href: "/food/log" } },
      { id: "weight", title: "Log my weight", icon: "shortcut_weight", params: { href: "/progress" } },
    ]).catch(() => {});
  }, []);
  return null;
}
