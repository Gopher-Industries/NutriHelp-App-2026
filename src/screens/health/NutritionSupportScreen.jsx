import { useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import SafetyBanner from "../../components/common/SafetyBanner";
import EducationCard from "../../components/common/EducationCard";

// MOCK: Preview content from the UI-DM-06 Figma design.
const meals = [
  {
    id: "chicken",
    name: "Grilled chicken & greens",
    type: "Lunch",
    calories: 420,
    image: require("../../../assets/grilled-chicken-greens.jpg"),
  },
  {
    id: "oats",
    name: "Berry oat bowl",
    type: "Breakfast",
    calories: 310,
    image: require("../../../assets/berry-oat-bowl.jpg"),
  },
];

const goals = ["Veggies", "Balanced meals", "Hydration"];

const recipes = [
  {
    id: "lentil-stew",
    name: "Lentil & veg stew",
    calories: 380,
    label: "More suitable option",
    image: require("../../../assets/lentil-veg-stew.jpg"),
  },
  {
    id: "glazed-ribs",
    name: "Sticky glazed ribs",
    calories: 640,
    label: "Consider limiting",
    image: require("../../../assets/sticky-glazed-ribs.jpg"),
  },
];

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function SuitabilityLabel({ label }) {
  const isLimited = label === "Consider limiting";

  return (
    <View style={[styles.badge, isLimited && styles.limitedBadge]}>
      <Text style={[styles.badgeText, isLimited && styles.limitedBadgeText]}>
        {label}
      </Text>
    </View>
  );
}

function FoodCard({ name, type, calories, label, image }) {
  return (
    <View style={styles.foodCard}>
      <Image
        source={image}
        style={styles.foodImage}
        resizeMode="cover"
        accessible={false}
        importantForAccessibility="no"
      />

      <View style={styles.foodInfo}>
        <Text style={styles.cardTitle}>{name}</Text>
        {type && (
          <Text style={type === "Breakfast" ? styles.breakfast : styles.lunch}>
            {type}
          </Text>
        )}
        <Text style={styles.calories}>{calories} kcal</Text>
        {label && <SuitabilityLabel label={label} />}
      </View>
    </View>
  );
}

export default function NutritionSupportScreen() {
  const scrollRef = useRef(null);
  const [suggestionsExpanded, setSuggestionsExpanded] = useState(false);

  function scrollToTop() {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
      >
        <SafetyBanner variant="safety" title="Not a diagnosis or treatment tool" message="General health-support information only. Discuss individual changes with a healthcare professional." />

        <Section title="Today’s Meals">
          <View style={styles.cardRow}>
            {meals.map(({ id, ...meal }) => (
              <FoodCard key={id} {...meal} />
            ))}
          </View>
        </Section>

        <Section title="Healthy Eating Guidance">
          <EducationCard icon="nutrition-outline" title="Building a balanced plate" body="Fill half your plate with vegetables, a quarter with protein, and a quarter with wholegrain carbs." />
        </Section>

        <Section title="Nutrition Goals">
          <View style={styles.goalRow}>
            {goals.map((goal) => (
              <View key={goal} style={styles.goalChip}>
                <View style={styles.goalRing} importantForAccessibility="no" />
                <Text style={styles.goalText}>{goal}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Suggested Actions">
          <View style={[styles.panel, styles.suggestionPanel]}>
            <View
              style={styles.checkBox}
              importantForAccessibility="no-hide-descendants"
            >
              <Text style={styles.checkMark}>✓</Text>
            </View>

            <View style={styles.suggestionContent}>
              <SuitabilityLabel label="More suitable option" />
              <Text style={styles.bodyText}>
                Swap white rice for brown rice or quinoa a couple of nights this
                week.
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: suggestionsExpanded }}
                onPress={() => setSuggestionsExpanded((expanded) => !expanded)}
                style={styles.suggestionsButton}
              >
                <Text style={styles.link}>
                  {suggestionsExpanded ? "Show less" : "See more suggestions"}
                </Text>
              </Pressable>

              {suggestionsExpanded && (
                <Text style={styles.bodyText}>
                  No additional suggestions in this preview.
                </Text>
              )}
            </View>
          </View>

          <Text style={styles.disclaimer}>
            Discuss individual requirements with a healthcare professional.
          </Text>
        </Section>

        <Section title="Recipes for You">
          <View style={styles.cardRow}>
            {recipes.map(({ id, ...recipe }) => (
              <FoodCard key={id} {...recipe} />
            ))}
          </View>
        </Section>

        <Pressable
          accessibilityRole="button"
          onPress={scrollToTop}
          style={styles.backToTopButton}
        >
          <Text style={styles.link}>Back to top</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F4F6F8",
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 88,
  },
  section: { marginBottom: 14 },
  heading: {
    marginBottom: 6,
    color: "#526174",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  cardRow: { flexDirection: "row", gap: 12 },
  foodCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  foodImage: {
    width: "100%",
    height: 76,
    backgroundColor: "#E9EDF2",
  },
  foodInfo: { padding: 10, gap: 4 },
  cardTitle: { color: "#1E3154", fontSize: 14, fontWeight: "700" },
  lunch: { color: "#067647", fontSize: 12, fontWeight: "700" },
  breakfast: { color: "#935000", fontSize: 12, fontWeight: "700" },
  calories: { color: "#526174", fontSize: 12 },
  panel: {
    padding: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
  },
  bodyText: { color: "#465468", fontSize: 13, lineHeight: 19 },
  goalRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  goalChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
  },
  goalRing: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#22C55E",
  },
  goalText: { color: "#1E3154", fontSize: 11, fontWeight: "700" },
  suggestionPanel: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  suggestionContent: { flex: 1, gap: 4 },
  checkBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D9FBE7",
  },
  checkMark: { color: "#067647", fontSize: 22, fontWeight: "700" },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: "#D9FBE7",
  },
  badgeText: { color: "#065F35", fontSize: 11, fontWeight: "700" },
  limitedBadge: { backgroundColor: "#FFF1C2" },
  limitedBadgeText: { color: "#8A4400" },
  suggestionsButton: { minHeight: 44, justifyContent: "center" },
  link: { color: "#1558A6", fontSize: 13, fontWeight: "700" },
  disclaimer: {
    marginTop: 8,
    color: "#526174",
    fontSize: 12,
    lineHeight: 17,
    fontStyle: "italic",
  },
  backToTopButton: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
});