
import { Ionicons } from "@expo/vector-icons";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Card from "../../components/common/Card";
import CalorieBarChart from "../../components/charts/CalorieBarChart";
import { useNutritionTargets } from "../../context/NutritionTargetsContext";
import { useAccessibility } from "../../context/AccessibilityContext";
import useAppTheme from "../../hooks/useAppTheme";

// MOCK: Demonstration figures only.
// These values do not represent the user's actual intake.

const SAMPLE_CALORIE_DATA = [
  { label: "Breakfast", intake: 450 },
  { label: "Lunch", intake: 650 },
  { label: "Dinner", intake: 800 },
  { label: "Snack", intake: 200 },
];

const UPCOMING_TOOLS = [
  {
    id: "bmi",
    title: "BMI Calculator",
    icon: "scale-outline",
  },
  {
    id: "bodyFat",
    title: "Body Fat Calculator",
    icon: "body-outline",
  },
  {
    id: "idealWeight",
    title: "Ideal Weight Calculator",
    icon: "fitness-outline",
  },
];

function ToolCard({
  title,
  description,
  icon,
  iconColor,
  iconBackground,
  onPress,
  children,
}) {
  const { colors } = useAppTheme();
  const { fs, sh } = useAccessibility();

  return (
    <Card
      style={[
        styles.toolCard,
        { borderColor: colors.border },
      ]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={description}
        android_ripple={{ color: "#80808020" }}
        style={[
          styles.toolRow,
          { minHeight: sh(84) },
        ]}
      >
        <View
          style={[
            styles.toolIcon,
            { backgroundColor: iconBackground },
          ]}
        >
          <Ionicons
            name={icon}
            size={25}
            color={iconColor}
            accessible={false}
          />
        </View>

        <View style={styles.toolText}>
          <Text
            style={[
              styles.toolTitle,
              {
                color: colors.text,
                fontSize: fs(15),
              },
            ]}
          >
            {title}
          </Text>

          <Text
            style={[
              styles.toolDescription,
              {
                color: colors.textSecondary,
                fontSize: fs(12),
                lineHeight: fs(18),
              },
            ]}
          >
            {description}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={19}
          color={colors.textSecondary}
          accessible={false}
        />
      </Pressable>

      {children}
    </Card>
  );
}

function UpcomingTool({ title, icon }) {
  const { colors } = useAppTheme();
  const { fs } = useAccessibility();

  return (
    <View
      accessible
      accessibilityLabel={`${title}. Coming soon.`}
      style={[
        styles.upcomingCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.upcomingIcon,
          { backgroundColor: colors.surfaceSecondary },
        ]}
      >
        <Ionicons
          name={icon}
          size={23}
          color={colors.textSecondary}
          accessible={false}
        />
      </View>

      <Text
        style={[
          styles.upcomingTitle,
          {
            color: colors.text,
            fontSize: fs(13),
          },
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          styles.upcomingStatus,
          {
            color: colors.textSecondary,
            fontSize: fs(11),
          },
        ]}
      >
        Coming soon
      </Text>
    </View>
  );
}

export default function HealthToolsScreen({ navigation }) {
  const { colors } = useAppTheme();
  const { fs } = useAccessibility();
  const { waterTarget } = useNutritionTargets();

  return (
    <SafeAreaView
      edges={["bottom"]}
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Introduction */}

        <View style={styles.introduction}>
          <View
            style={[
              styles.headerIcon,
              { backgroundColor: colors.successBackground },
            ]}
          >
            <Ionicons
              name="heart-outline"
              size={30}
              color={colors.success}
              accessible={false}
            />
          </View>

          <Text
            accessibilityRole="header"
            style={[
              styles.heading,
              {
                fontSize: fs(23),
                color: colors.text,
              },
            ]}
          >
            Take control of your health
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
            Simple tools to support your everyday health goals.
          </Text>
        </View>

        {/* Available tools */}

        <Text
          accessibilityRole="header"
          style={[
            styles.sectionTitle,
            {
              color: colors.text,
              fontSize: fs(17),
            },
          ]}
        >
          Available tools
        </Text>

        <ToolCard
          title="Nutrition Calculator"
          description="Explore an example nutritional breakdown."
          icon="calculator-outline"
          iconColor={colors.success}
          iconBackground={colors.successBackground}
          onPress={() =>
            navigation.navigate("NutritionCalculatorScreen")
          }
        >
          <View style={styles.tagContainer}>
            {["Protein", "Carbs", "Fats"].map((tag) => (
              <View
                key={tag}
                style={[
                  styles.tag,
                  {
                    backgroundColor: colors.successBackground,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: fs(11),
                    fontWeight: "600",
                    color: colors.success,
                  }}
                >
                  {tag}
                </Text>
              </View>
            ))}
          </View>

          <Text
            style={[
              styles.sampleNote,
              {
                color: colors.textSecondary,
                fontSize: fs(11),
              },
            ]}
          >
            Sample nutrition data only
          </Text>
        </ToolCard>

        <ToolCard
          title="Water Intake Tracker"
          description={`Track your hydration. Daily target: ${waterTarget} cups.`}
          icon="water-outline"
          iconColor={colors.primary}
          iconBackground={colors.surfaceSecondary}
          onPress={() =>
            navigation.navigate("WaterIntakeScreen")
          }
        />

        {/* Calorie demonstration chart */}

        <Text
          accessibilityRole="header"
          style={[
            styles.sectionTitle,
            {
              color: colors.text,
              fontSize: fs(17),
            },
          ]}
        >
          Calorie insights
        </Text>

        <View
          style={[
            styles.demoNotice,
            {
              backgroundColor: colors.surfaceSecondary,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons
            name="information-circle-outline"
            size={22}
            color={colors.primary}
            accessible={false}
          />

          <View style={styles.noticeText}>
            <Text
              style={[
                styles.noticeTitle,
                {
                  color: colors.text,
                  fontSize: fs(13),
                },
              ]}
            >
              Sample data
            </Text>

            <Text
              style={{
                color: colors.textSecondary,
                fontSize: fs(12),
                lineHeight: fs(18),
              }}
            >
              This chart shows example calorie intake and an
              illustrative comparison goal of 800 kcal per meal.
              These are not your personal figures or recommended
              targets.
            </Text>
          </View>
        </View>

        <View style={styles.chartContainer}>
          <CalorieBarChart
            data={SAMPLE_CALORIE_DATA}
            goal={800}
          />
        </View>

        {/* Future tools */}

        <Text
          accessibilityRole="header"
          style={[
            styles.sectionTitle,
            {
              color: colors.text,
              fontSize: fs(17),
            },
          ]}
        >
          Other tools
        </Text>

        <Text
          style={[
            styles.sectionDescription,
            {
              color: colors.textSecondary,
              fontSize: fs(12),
            },
          ]}
        >
          More health tools are planned for future releases.
        </Text>

        <View style={styles.upcomingGrid}>
          {UPCOMING_TOOLS.map((tool) => (
            <UpcomingTool
              key={tool.id}
              title={tool.title}
              icon={tool.icon}
            />
          ))}
        </View>

        {/* Medical disclaimer */}

        <View
          style={[
            styles.disclaimer,
            {
              backgroundColor: colors.surfaceSecondary,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons
            name="information-circle-outline"
            size={22}
            color={colors.primary}
            accessible={false}
          />

          <Text
            style={[
              styles.disclaimerText,
              {
                color: colors.text,
                fontSize: fs(12),
                lineHeight: fs(19),
              },
            ]}
          >
            These tools provide estimates only and are not a
            substitute for professional medical care.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 32,
  },

  introduction: {
    marginBottom: 26,
  },

  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  heading: {
    fontWeight: "700",
    marginBottom: 8,
  },

  description: {
    fontWeight: "400",
  },

  sectionTitle: {
    fontWeight: "700",
    marginBottom: 12,
  },

  sectionDescription: {
    marginBottom: 16,
  },

  toolCard: {
    padding: 0,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },

  toolRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 16,
  },

  toolIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    flexShrink: 0,
  },

  toolText: {
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },

  toolTitle: {
    fontWeight: "700",
  },

  toolDescription: {
    marginTop: 5,
  },

  tagContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },

  tag: {
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  sampleNote: {
    paddingHorizontal: 16,
    paddingBottom: 14,
  },

  demoNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    marginBottom: 12,
  },

  noticeText: {
    flex: 1,
  },

  noticeTitle: {
    fontWeight: "700",
    marginBottom: 4,
  },

  chartContainer: {
    marginBottom: 26,
  },

  upcomingGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 24,
  },

  upcomingCard: {
    flexGrow: 1,
    flexBasis: "45%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    minHeight: 120,
  },

  upcomingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },

  upcomingTitle: {
    fontWeight: "600",
  },

  upcomingStatus: {
    marginTop: 6,
  },

  disclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },

  disclaimerText: {
    flex: 1,
  },
});
