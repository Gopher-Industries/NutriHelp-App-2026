import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import useAppTheme from "../../hooks/useAppTheme";

export default function EducationCard({
  title,
  body,
  icon = "book-outline",
  label = "Education",
  style,
}) {
  const { colors } = useAppTheme();

  if (!title && !body) {
    return null;
  }

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surfaceSecondary }, style]}
      accessible
      accessibilityLabel={`${label}. ${title ? title + ". " : ""}${body || ""}`}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name={icon} size={20} color={colors.textSecondary} style={styles.icon} />
          {title ? <Text style={[styles.title, { color: colors.text }]}>{title}</Text> : null}
        </View>
        <Text style={[styles.badge, { color: colors.text, borderColor: colors.border }]}>
          {label.toUpperCase()}
        </Text>
      </View>

      {body ? <Text style={[styles.body, { color: colors.text }]}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  titleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
  },
  icon: {
    marginRight: 8,
  },
  title: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "700",
  },
  badge: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
});