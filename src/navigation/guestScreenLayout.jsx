import { StyleSheet, Text, View } from "react-native";

import { useAccessibility } from "../context/AccessibilityContext";
import { useUser } from "../context/UserContext";
import useAppTheme from "../hooks/useAppTheme";
import {
  GUEST_BLOCKED_MESSAGE,
  isGuestModeEnabled,
  isRouteAllowedForGuest,
} from "../utils/guestMode";

function NotAvailableInGuestMode() {
  const { fs } = useAccessibility();
  const { colors } = useAppTheme();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.surface }]}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`${GUEST_BLOCKED_MESSAGE}. Sign in with an account to use this feature.`}
    >
      <Text style={[styles.title, { fontSize: fs(20), color: colors.text }]}>
        {GUEST_BLOCKED_MESSAGE}
      </Text>
      <Text style={[styles.body, { fontSize: fs(15), color: colors.textSecondary }]}>
        Sign in with an account to use this feature.
      </Text>
    </View>
  );
}

// Pass as `screenLayout` on a navigator. It blocks any route that is not in
// GUEST_ALLOWED_ROUTES while a guest session is active, however the route was
// reached (button, deep link or tab). Registered users are never affected.
export default function guestScreenLayout({ route, children }) {
  return (
    <GuestRouteGate routeName={route.name}>{children}</GuestRouteGate>
  );
}

function GuestRouteGate({ routeName, children }) {
  const { isGuest } = useUser();

  if (isGuest && !isRouteAllowedForGuest(routeName)) {
    return <NotAvailableInGuestMode />;
  }
  return children;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontWeight: "800",
    textAlign: "center",
  },
  body: {
    marginTop: 8,
    textAlign: "center",
  },
});

// Only installed when the build-time flag is on, so with the flag off the
// navigators behave exactly as before.
export const screenLayoutForGuests = isGuestModeEnabled()
  ? guestScreenLayout
  : undefined;
