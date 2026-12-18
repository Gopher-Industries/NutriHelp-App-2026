import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccessibility } from "../context/AccessibilityContext";
import { useUser } from "../context/UserContext";
import { colors } from "../theme";

function splitRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (n) => String(n).padStart(2, "0");

// Compact bar at the top of MainTabs while a guest (demo) session is active.
// Left: "Guest mode" with the countdown below it. Right: the exit button.
export default function GuestBanner() {
  const { isGuest, guestExpiresAt, exitGuest } = useUser();
  const { fs, sh } = useAccessibility();
  const isDark = useColorScheme() === "dark";
  // Inactive tab label colour, used for all text and the button outline.
  const textColor = isDark ? colors.textMuted : colors.textSecondary;
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!isGuest) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isGuest]);

  const remainingMs = guestExpiresAt ? guestExpiresAt - now : 0;

  // The session timer in UserContext is the source of truth, this is a backstop.
  useEffect(() => {
    if (isGuest && guestExpiresAt && remainingMs <= 0) exitGuest();
  }, [isGuest, guestExpiresAt, remainingMs, exitGuest]);

  if (!isGuest) return null;

  const { hours, minutes, seconds } = splitRemaining(remainingMs);

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 4,
          // Same background and text colours as the bottom tab bar.
          backgroundColor: isDark ? colors.c_0b1220 : colors.white,
          borderBottomColor: isDark ? colors.textGray800 : colors.border,
        },
      ]}
    >
      <View
        style={styles.info}
        accessible
        accessibilityRole="summary"
        accessibilityLabel={`Guest mode. Time left: ${hours} hours, ${minutes} minutes.`}
      >
        <Text style={[styles.title, { fontSize: fs(16), color: textColor }]}>
          Guest mode
        </Text>
        <Text style={[styles.countdown, { fontSize: fs(14), color: textColor }]}>
          {`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`}
        </Text>
      </View>

      <Pressable
        onPress={() => exitGuest()}
        style={[
          styles.button,
          {
            minHeight: Math.max(sh(44), 44),
            backgroundColor: "transparent",
            borderColor: textColor,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Delete my data and exit"
        accessibilityHint="Deletes all guest data on this device and returns to the login screen."
      >
        <Text
          style={[styles.buttonText, { fontSize: fs(13), color: textColor }]}
        >
          Delete my data and exit
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 6,
    borderBottomWidth: 2,
  },
  info: {
    flexShrink: 1,
    marginRight: 12,
  },
  title: {
    fontWeight: "800",
  },
  countdown: {
    fontWeight: "600",
  },
  button: {
    flexShrink: 1,
    maxWidth: "55%",
    borderWidth: 2,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontWeight: "700",
    textAlign: "center",
  },
});
