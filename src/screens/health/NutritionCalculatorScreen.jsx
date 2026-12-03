
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import NutritionPieChart from "../../components/charts/NutritionPieChart";
import { useAccessibility } from "../../context/AccessibilityContext";
import useAppTheme from "../../hooks/useAppTheme";
import { colors as chartColors } from "../../theme";

// MOCK: Illustrative energy contributions in kcal
// from protein, carbohydrates and fats.
// These values are not personalised nutritional requirements.

const SAMPLE_PIE_DATA = [
  {
    label: "Protein",
    value: 120,
    colour: chartColors.successStrong,
  },
  {
    label: "Carbs",
    value: 240,
    colour: chartColors.warning,
  },
  {
    label: "Fat",
    value: 80,
    colour: chartColors.info,
  },
];

export default function NutritionCalculatorScreen() {
  const { colors } = useAppTheme();
  const { fs } = useAccessibility();

  return (
    <ScrollView
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
        },
      ]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text
        accessibilityRole="header"
        style={[
          styles.heading,
          {
            color: colors.text,
            fontSize: fs(22),
          },
        ]}
      >
        Nutrition Calculator
      </Text>

      <Text
        style={[
          styles.description,
          {
            color: colors.textSecondary,
            fontSize: fs(13),
            lineHeight: fs(20),
          },
        ]}
      >
        Explore an example breakdown of energy (kcal)
        from protein, carbohydrates and fats.
      </Text>

      {/* Sample data disclosure */}

      <View
        style={[
          styles.notice,
          {
            backgroundColor: colors.surfaceSecondary,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons
          name="information-circle-outline"
          size={24}
          color={colors.primary}
          accessible={false}
        />

        <View style={styles.noticeContent}>
          <Text
            style={[
              styles.noticeTitle,
              {
                color: colors.text,
                fontSize: fs(14),
              },
            ]}
          >
            Sample data
          </Text>

          <Text
            style={{
              color: colors.textSecondary,
              fontSize: fs(12),
              lineHeight: fs(19),
            }}
          >
            Personalised nutrition calculations are not
            connected yet. The figures below are example
            energy values, not your nutritional
            requirements.
          </Text>
        </View>
      </View>

      {/* Nutrition chart */}

      <View
        accessible
        accessibilityLabel="Sample energy breakdown. Total 440 kilocalories. Protein 120 kilocalories, 27 percent. Carbohydrates 240 kilocalories, 55 percent. Fat 80 kilocalories, 18 percent."
      >
        <NutritionPieChart data={SAMPLE_PIE_DATA} />
      </View>

      {/* Example energy breakdown */}

      <View
        style={[
          styles.breakdownCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text
          accessibilityRole="header"
          style={[
            styles.breakdownTitle,
            {
              color: colors.text,
              fontSize: fs(15),
            },
          ]}
        >
          Example energy breakdown
        </Text>

        {SAMPLE_PIE_DATA.map((item, index) => (
          <View
            key={item.label}
            style={[
              styles.breakdownRow,
              {
                borderBottomColor: colors.border,
                borderBottomWidth:
                  index === SAMPLE_PIE_DATA.length - 1
                    ? 0
                    : StyleSheet.hairlineWidth,
              },
            ]}
          >
            <View style={styles.breakdownLabel}>
              <View
                style={[
                  styles.colourDot,
                  {
                    backgroundColor: item.colour,
                  },
                ]}
              />

              <Text
                style={{
                  color: colors.text,
                  fontSize: fs(13),
                }}
              >
                {item.label}
              </Text>
            </View>

            <Text
              style={{
                color: colors.text,
                fontSize: fs(13),
                fontWeight: "600",
              }}
            >
              {item.value} kcal
            </Text>
          </View>
        ))}

        <View
          style={[
            styles.totalRow,
            {
              borderTopColor: colors.border,
            },
          ]}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: fs(14),
              fontWeight: "700",
            }}
          >
            Total energy
          </Text>

          <Text
            style={{
              color: colors.success,
              fontSize: fs(14),
              fontWeight: "700",
            }}
          >
            {SAMPLE_PIE_DATA.reduce(
              (sum, item) => sum + item.value,
              0
            )}{" "}
            kcal
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 32,
  },

  heading: {
    fontWeight: "700",
    marginBottom: 10,
  },

  description: {
    marginBottom: 20,
  },

  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginBottom: 20,
  },

  noticeContent: {
    flex: 1,
  },

  noticeTitle: {
    fontWeight: "700",
    marginBottom: 6,
  },

  breakdownCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginTop: 20,
  },

  breakdownTitle: {
    fontWeight: "700",
    marginBottom: 12,
  },

  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    gap: 12,
  },

  breakdownLabel: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 10,
  },

  colourDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },

  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    paddingTop: 16,
    marginTop: 6,
    gap: 12,
  },
});
