import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import SafetyBanner from "../../components/common/SafetyBanner";
import EducationCard from "../../components/common/EducationCard";
import useAppTheme from "../../hooks/useAppTheme";

// MOCK: sample plan from Figma UI-DM-14 until the meal plan API is connected.
const TODAYS_MEALS = [
  {
    id: "breakfast",
    name: "Berry oat bowl",
    type: "Breakfast",
    calories: 310,
    image: require("../../../assets/berry-oat-bowl.jpg"),
  },
  {
    id: "lunch",
    name: "Grilled chicken & greens",
    type: "Lunch",
    calories: 420,
    image: require("../../../assets/grilled-chicken-greens.jpg"),
  },
  {
    id: "dinner",
    name: "Baked salmon & veg",
    type: "Dinner",
    calories: 510,
  },
];

const SUGGESTED_ACTION =
  "Add a side salad to dinner tonight to bring more fibre into your plate.";

function SectionHeader({ title, tag, colors }) {
  return (
    <View style={styles.sectionHeader}>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { color: colors.textSecondary }]}
      >
        {title}
      </Text>
      {tag ? (
        <Text style={[styles.tag, { color: colors.success }]}>{tag}</Text>
      ) : null}
    </View>
  );
}

function MealCard({ meal, colors }) {
  const typeColor = {
    Breakfast: colors.warning,
    Lunch: colors.success,
    Dinner: colors.info,
  }[meal.type];

  return (
    <View
      style={[
        styles.mealCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
      accessible
      accessibilityLabel={`${meal.type}: ${meal.name}, ${meal.calories} kilocalories`}
    >
      <View style={[styles.accent, { backgroundColor: colors.success }]} />
      {meal.image ? (
        <Image
          source={meal.image}
          style={styles.mealImage}
          resizeMode="cover"
        />
      ) : null}
      <View style={styles.mealInfo}>
        <Text style={[styles.mealName, { color: colors.text }]}>
          {meal.name}
        </Text>
        <Text style={[styles.mealType, { color: typeColor }]}>{meal.type}</Text>
        <Text style={[styles.mealCalories, { color: colors.textSecondary }]}>
          {meal.calories} kcal
        </Text>
      </View>
    </View>
  );
}

export default function DiabetesMealPlanScreen() {
  const navigation = useNavigation();
  const { colors } = useAppTheme();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <SafetyBanner
        variant="safety"
        title="Not a diagnosis or treatment tool"
        message="General health-support info, not a diagnosis or treatment plan. Discuss individual requirements with a healthcare professional before changes."
      />

      <SectionHeader
        title="TODAY'S GENERATED PLAN"
        tag="ACTIONABLE"
        colors={colors}
      />
      <View style={styles.mealRow}>
        {TODAYS_MEALS.slice(0, 2).map((meal) => (
          <MealCard key={meal.id} meal={meal} colors={colors} />
        ))}
      </View>
      <MealCard meal={TODAYS_MEALS[2]} colors={colors} />

      <Pressable
        onPress={() => navigation.navigate("WeeklyPlanScreen")}
        accessibilityRole="button"
        accessibilityLabel="View full 7-day plan"
        style={styles.linkButton}
      >
        <Text style={[styles.link, { color: colors.primary }]}>
          View full 7-day plan →
        </Text>
      </Pressable>

      <SectionHeader title="GENERAL GUIDANCE" colors={colors} />
      <EducationCard
        icon="nutrition-outline"
        title="Carbs, fibre & steady energy"
        body="Pairing carbs with protein or fibre can help keep your energy steadier through the day."
      />

      <SectionHeader
        title="SUGGESTED ACTION"
        tag="ACTIONABLE"
        colors={colors}
      />
      <View
        style={[
          styles.actionCard,
          { backgroundColor: colors.surface, borderColor: colors.success },
        ]}
      >
        <View
          style={[
            styles.actionIcon,
            { backgroundColor: colors.successBackground },
          ]}
        >
          <Ionicons name="flash-outline" size={20} color={colors.success} />
        </View>
        <Text style={[styles.actionLabel, { color: colors.success }]}>
          Suggested Action
        </Text>
        <Text style={[styles.actionText, { color: colors.text }]}>
          {SUGGESTED_ACTION}
        </Text>

        {/* Preview only: saving needs the meal plan API, so the button stays disabled until then. */}
        <Pressable
          disabled
          accessibilityRole="button"
          accessibilityState={{ disabled: true }}
          accessibilityLabel="Add to today's plan, coming soon"
          style={styles.linkButton}
        >
          <Text style={[styles.link, { color: colors.textSecondary }]}>
            Add to today's plan (coming soon)
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  tag: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  mealRow: {
    flexDirection: "row",
    gap: 12,
  },
  mealCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 12,
  },
  accent: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    zIndex: 1,
  },
  mealImage: {
    width: "100%",
    height: 76,
  },
  mealInfo: {
    padding: 10,
    paddingLeft: 14,
    gap: 2,
  },
  mealName: {
    fontSize: 14,
    fontWeight: "700",
  },
  mealType: {
    fontSize: 12,
    fontWeight: "700",
  },
  mealCalories: {
    fontSize: 12,
  },
  linkButton: {
    minHeight: 44,
    justifyContent: "center",
  },
  link: {
    fontSize: 14,
    fontWeight: "700",
  },
  actionCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  actionText: {
    fontSize: 14,
    lineHeight: 20,
  },
});
