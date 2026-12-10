import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import useAppTheme from "../../hooks/useAppTheme";

const VARIANTS = {
  safety: { icon: "shield-checkmark-outline", fg: "success", bg: "successBackground", label: "Safety notice" },
  caution: { icon: "warning-outline", fg: "warning", bg: "warningBackground", label: "Caution" },
  info: { icon: "information-circle-outline", fg: "info", bg: "infoBackground", label: "Information" },
};

export default function SafetyBanner({
  variant = "info",
  title,
  message,
  showIcon = true,
  dismissible = false,
  onDismiss,
  style,
}) {
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(true);

  if (!visible || !message) {
    return null;
  }

  const config = VARIANTS[variant] || VARIANTS.info;
  const accent = colors[config.fg];
  const background = colors[config.bg];

  const handleDismiss = () => {
    setVisible(false);
    if (onDismiss) {
      onDismiss();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: background, borderColor: accent }, style]}>
      {showIcon && (
        <Ionicons name={config.icon} size={22} color={accent} style={styles.icon} />
      )}

      <View
        style={styles.textWrap}
        accessible
        accessibilityRole="alert"
        accessibilityLabel={`${config.label}. ${title ? title + ". " : ""}${message}`}
      >
        {title ? <Text style={[styles.title, { color: colors.text }]}>{title}</Text> : null}
        <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
      </View>

      {dismissible && (
        <Pressable
          onPress={handleDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notice"
          hitSlop={12}
          style={styles.close}
        >
          <Ionicons name="close" size={20} color={colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  icon: {
    marginRight: 10,
    marginTop: 1,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 2,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
  },
  close: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "flex-start",
    marginLeft: 4,
    marginTop: -10,
    marginRight: -10,
    paddingTop: 10,
  },
});