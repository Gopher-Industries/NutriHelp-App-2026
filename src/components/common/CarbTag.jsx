import { StyleSheet, Text, View } from "react-native";

import { classifyRecipeCarbs } from "../../utils/carbClassification";

/**
 * FE-12: small carb tag on recipe cards.
 * The full approved wording ("Lower carbohydrate option" and so on) is read by
 * screen readers; the card shows a short version so it fits on the image.
 * Unclassified recipes (not lunch or dinner, or missing data) show nothing.
 */
const SHORT_LABELS = {
  lower: "Lower carb",
  moderate: "Moderate carb",
  higher: "Higher carb",
};

export function getCarbTag(recipe) {
  const result = classifyRecipeCarbs(recipe);
  if (!result.level) {
    return null;
  }
  return {
    ...result,
    shortLabel: SHORT_LABELS[result.level],
    accessibilityText: `${result.label}, about ${Math.round(
      result.carbsPerServing,
    )} grams of carbohydrate per serving`,
  };
}

export default function CarbTag({ recipe, fs, style }) {
  const tag = getCarbTag(recipe);
  if (!tag) {
    return null;
  }

  return (
    <View
      style={[styles.tag, style]}
      accessible
      accessibilityLabel={tag.accessibilityText}
    >
      <Text
        style={[styles.text, { fontSize: fs ? fs(12) : 12 }]}
        numberOfLines={1}
      >
        {tag.shortLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    position: "absolute",
    top: 8,
    left: 8,
    maxWidth: "85%",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    zIndex: 1,
    elevation: 2,
  },
  text: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
