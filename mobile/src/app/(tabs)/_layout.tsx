import { Fragment } from "react";
import { Tabs } from "expo-router";
import { useTheme } from "@/theme/ThemeProvider";
import { Shortcuts } from "@/components/Shortcuts";
import { FloatingTabs } from "@/components/FloatingTabs";

/** Home · Fitness · Treks · Store · Transform, in a bar that floats over the page. Profile, plans and classes are pushed from these. */
export default function TabsLayout() {
  const { colors, theme } = useTheme();
  return (
    <>
      <Shortcuts />
      <Tabs
        tabBar={(p) => <FloatingTabs {...p} />}
        screenLayout={({ children, route }) => <Fragment key={route.name === "store" ? theme : "same"}>{children}</Fragment>}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.black } }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="fitness" />
        <Tabs.Screen name="treks" />
        <Tabs.Screen name="store" />
        <Tabs.Screen name="transform" />
        <Tabs.Screen name="profile" options={{ href: null }} />
        <Tabs.Screen name="membership" options={{ href: null }} />
        <Tabs.Screen name="classes" options={{ href: null }} />
      </Tabs>
    </>
  );
}
