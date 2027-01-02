import { Tabs } from "expo-router";
import { Backdrop, toneFor } from "@/components/Backdrop";
import { Shortcuts } from "@/components/Shortcuts";
import { FloatingTabs } from "@/components/FloatingTabs";

/** Home · Fitness · Treks · Store · Transform, in a bar that floats over the page. Profile, plans and classes are pushed from these. */
export default function TabsLayout() {
  return (
    <>
      <Shortcuts />
      <Tabs
        tabBar={(p) => <FloatingTabs {...p} />}
        screenLayout={({ children, route }) => <Backdrop tone={toneFor(route.name, true)}>{children}</Backdrop>}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "transparent" } }}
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
