import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { TextInput } from "@/components/Text";
import { Image } from "@/components/Img";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "@/components/Text";
import { Glass } from "@/components/motion";
import { photo } from "@/lib/photos";
import { brand, contact } from "@f7/content";
import { radius, type } from "@/theme";
import { OnPhoto, useColors } from "@/theme/ThemeProvider";
import { useSession, prettyPhone } from "@/state/session";
import { isConfigured } from "@/lib/supabase";
import { useGoogleIdToken, googleConfigured } from "@/lib/auth";
import { Body, LimeButton } from "@/components/ui";
import { phoneProblem, tidyPhone } from "@f7/content/phone";
import { DrawCheck } from "@/components/extras";

/**
 * Sign in. One field, one button, then the two sign-ins that remove friction
 * (Hick's law: three ways in, not seven). Phone first because that is how a
 * Dharmapuri gym already talks to its members.
 *
 * With Supabase configured, "Continue" sends an SMS code and a 6-digit field
 * appears under the number — the only thing that moved. Google and Apple go
 * through Supabase too. Without keys (local mode) every button behaves as the
 * prototype did.
 */
export default function Login() {
  return <OnPhoto><SignIn /></OnPhoto>;
}

function SignIn() {
  const colors = useColors();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { signIn, pendingPhone, verifyCode, cancelPending } = useSession();
  const google = useGoogleIdToken();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const codeRef = useRef<TextInput>(null);

  const [leftPhone, setLeftPhone] = useState(false);
  const phoneNote = phoneProblem(phone, leftPhone);
  const valid = /^[6-9]\d{9}$/.test(phone.replace(/\D/g, ""));
  const codeValid = /^\d{6}$/.test(code);

  // Resend countdown while a code is pending
  useEffect(() => {
    if (!pendingPhone) return;
    setResendIn(30);
    setCode("");
    const t = setInterval(() => setResendIn((s) => (s > 0 ? s - 1 : 0)), 1000);
    const focus = setTimeout(() => codeRef.current?.focus(), 250);
    return () => {
      clearInterval(t);
      clearTimeout(focus);
    };
  }, [pendingPhone]);

  const fail = (msg: string) => {
    setError(msg);
    setBusy(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  };

  const go = async (provider: "phone" | "google" | "apple", identity: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await signIn({ provider, identity });
      setBusy(false);
    } catch (e) {
      const msg = String((e as Error)?.message ?? e);
      if (msg.includes("google-not-configured")) fail("Google sign-in isn't set up yet — use your mobile number.");
      else if (msg.includes("cancelled")) setBusy(false);
      else if (/rate|too many|429/i.test(msg)) fail("Too many tries — wait a minute and try again.");
      else fail("Couldn't sign you in. Try again, or message us on WhatsApp.");
    }
  };

  const goGoogle = async () => {
    if (!isConfigured) return go("google", "google@member");
    if (!googleConfigured) return fail("Google sign-in isn't set up yet — use your mobile number.");
    setBusy(true);
    setError(null);
    try {
      const idToken = await google.prompt();
      setBusy(false);
      if (idToken) await go("google", idToken);
    } catch {
      fail("Google didn't respond. Try your mobile number.");
    }
  };

  const verify = async () => {
    if (!codeValid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await verifyCode(code);
      // On success the session provider hydrates and the route gate moves on.
    } catch {
      fail("That code didn't match. Check the SMS and try again.");
    }
  };

  const social = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        {
          minHeight: 52,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
        },
        pressed && { borderColor: colors.green },
      ]}
    >
      <Ionicons name={icon} size={18} color={colors.white} />
      <Body size="title" muted={false} style={{ fontWeight: "600" }}>{label}</Body>
    </Pressable>
  );

  const fieldStyle = (bad: boolean) => ({
    flexDirection: "row" as const,
    alignItems: "center" as const,
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: bad ? "#ffb3a8" : colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
  });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: "transparent" }}>
      <StatusBar style="light" />
      <Image source={photo("fitedit-strength-coach")} style={{ position: "absolute", left: 0, right: 0, top: 0, width: "100%", height: height * 0.72 }} resizeMode="cover" contentPosition="top" eager accessibilityIgnoresInvertColors />
      <LinearGradient pointerEvents="none" colors={["rgba(16,12,10,0.5)", "rgba(16,12,10,0)", "rgba(23,17,14,0.75)", "#17110e"]} locations={[0, 0.2, 0.52, 0.72]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "space-between" }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Image source={require("@/assets/brand/logo-dark.png")} style={{ width: 128, height: 62, marginTop: insets.top + 16, marginLeft: 22 }} resizeMode="contain" accessibilityLabel={brand.fullName} />
        <Glass onPhoto radius={40} intensity={46} style={{ marginTop: Math.max(140, height * 0.3), paddingTop: 30, paddingHorizontal: 24, paddingBottom: insets.bottom + 22, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 31, lineHeight: 37, fontWeight: "300", textAlign: "center", letterSpacing: -0.4 }}>Train <Text style={{ fontWeight: "600" }}>with a coach</Text>{"\n"}beside you</Text>
        <Body style={{ marginTop: 10, textAlign: "center" }}>Sign in with the number the gym has for you. New here? The same number gets you a free trial.</Body>

        <View style={{ marginTop: 20 }}>
          <View style={fieldStyle(!!error && !pendingPhone)}>
            <Body size="title" muted={false} style={{ marginRight: 10 }}>+91</Body>
            <TextInput
              value={phone}
              onChangeText={(v) => { setPhone(tidyPhone(v)); setError(null); if (pendingPhone) cancelPending(); }}
              onFocus={() => setLeftPhone(false)}
              onBlur={() => setLeftPhone(true)}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              placeholder="98765 43210"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Mobile number"
              editable={!pendingPhone}
              style={{ flex: 1, minWidth: 0, color: colors.white, ...type.title, paddingVertical: 14, opacity: pendingPhone ? 0.7 : 1 }}
              returnKeyType="done"
              onSubmitEditing={() => valid && go("phone", `+91${phone.replace(/\D/g, "")}`)}
            />
            {pendingPhone ? (
              <Pressable onPress={cancelPending} accessibilityRole="button" accessibilityLabel="Change number" hitSlop={10}>
                <Body size="small" style={{ color: "#7df0b8", fontWeight: "600" }}>Change</Body>
              </Pressable>
            ) : valid ? <DrawCheck size={22} color="#7df0b8" delay={0} /> : null}
          </View>
          {phoneNote ? <Body size="small" style={{ color: "#ffb3a8", marginTop: 8 }}>{phoneNote}</Body> : null}

          {pendingPhone ? (
            <View style={{ marginTop: 16 }}>
              <Body size="micro" style={{ marginBottom: 8 }}>Code from the SMS</Body>
              <View style={fieldStyle(!!error)}>
                <TextInput
                  ref={codeRef}
                  value={code}
                  onChangeText={(v) => { setCode(v.replace(/\D/g, "").slice(0, 6)); setError(null); }}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="sms-otp"
                  placeholder="6-digit code"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="SMS code"
                  style={{ flex: 1, color: colors.white, ...type.title, paddingVertical: 14, letterSpacing: 4 }}
                  returnKeyType="done"
                  onSubmitEditing={verify}
                />
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
                <Body size="small">Sent to {prettyPhone(pendingPhone)}</Body>
                <Pressable
                  onPress={() => resendIn === 0 && go("phone", pendingPhone)}
                  disabled={resendIn > 0}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <Body size="small" style={{ color: resendIn > 0 ? colors.muted : "#7df0b8", fontWeight: "600" }}>
                    {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                  </Body>
                </Pressable>
              </View>
            </View>
          ) : null}

          {error ? <Body size="small" style={{ color: "#ffb3a8", marginTop: 8 }}>{error}</Body> : null}
        </View>

        {pendingPhone ? (
          <LimeButton
            label={busy ? "Checking…" : "Verify"}
            icon="checkmark"
            onPress={verify}
            style={{ marginTop: 16, opacity: codeValid && !busy ? 1 : 0.5 }}
          />
        ) : (
          <LimeButton
            label={busy ? "Signing in…" : "Continue"}
            icon="arrow-forward"
            onPress={() => valid && go("phone", `+91${phone.replace(/\D/g, "")}`)}
            style={{ marginTop: 16, opacity: valid && !busy ? 1 : 0.5 }}
          />
        )}

        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 14 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
          <Body size="small">or</Body>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
        </View>

        <View style={{ gap: 12 }}>
          {social("Continue with Google", "logo-google", goGoogle)}
          {Platform.OS === "ios" ? social("Continue with Apple", "logo-apple", () => go("apple", "apple")) : null}
        </View>

        <Body size="small" style={{ textAlign: "center", marginTop: 18 }}>
          By continuing you agree to be contacted about your membership on {contact.phoneDisplay}. No marketing lists.
        </Body>
        </Glass>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
