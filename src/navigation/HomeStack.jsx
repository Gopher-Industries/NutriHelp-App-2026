import NutritionCalculatorScreen from "../screens/health/NutritionCalculatorScreen";

import { createStackNavigator } from "@react-navigation/stack";

import GoalDetailsScreen from "../screens/home/GoalDetailsScreen";
import HomeScreen from "../screens/home/HomeScreen";
import ElderlyHomeScreen from "../screens/home/ElderlyHomeScreen";
import { useAccessibility } from "../context/AccessibilityContext";
import HealthToolsScreen from "../screens/health/HealthToolsScreen";
import WaterIntakeScreen from "../screens/health/WaterIntakeScreen";
import MealPlanOverviewScreen from "../screens/home/MealPlanOverviewScreen";
import NutritionSummaryScreen from "../screens/home/NutritionSummaryScreen";
import RecommendedDetailsScreen from "../screens/home/RecommendedDetailsScreen";
import BarcodeScannerScreen from "../screens/scan/BarcodeScannerScreen";
import DailyPlanScreen from "../screens/meal/DailyPlanScreen";
import WeeklyPlanScreen from "../screens/meal/WeeklyPlanScreen";
import FAQScreen from "../screens/home/FAQScreen";
import DiabetesMealPlanScreen from "../screens/diabetes/DiabetesMealPlanScreen";
import PlaceholderScreen from "./_PlaceholderScreen";

import { screenLayoutForGuests } from "./guestScreenLayout";
const Stack = createStackNavigator();
export default function HomeStack() {
  const { elderlyModeEnabled } = useAccessibility();

  return (
    <Stack.Navigator
      initialRouteName="HomeScreen"
      screenLayout={screenLayoutForGuests}
    >
      <Stack.Screen
        name="HomeScreen"
        component={elderlyModeEnabled ? ElderlyHomeScreen : HomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="WaterIntakeScreen"
        component={WaterIntakeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="HealthNewsScreen"
        component={PlaceholderScreen}
        options={{ title: "Health News" }}
      />
      <Stack.Screen
        name="HealthNewsDetailScreen"
        component={PlaceholderScreen}
        options={{ title: "Article" }}
      />
      <Stack.Screen
        name="HealthToolsScreen"
        component={HealthToolsScreen}
        options={{ title: "Health Tools" }}
      />
      <Stack.Screen
        name="GoalDetailsScreen"
        component={GoalDetailsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="NutritionSummaryScreen"
        component={NutritionSummaryScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="MealPlanOverviewScreen"
        component={MealPlanOverviewScreen}
        options={{ title: "Meal Plan" }}
      />
      <Stack.Screen
        name="RecommendedDetailsScreen"
        component={RecommendedDetailsScreen}
        options={{ title: "Recommended" }}
      />
      <Stack.Screen
        name="DailyPlanScreen"
        component={DailyPlanScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="WeeklyPlanScreen"
        component={WeeklyPlanScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="FAQScreen"
        component={FAQScreen}
        options={{ title: "FAQ" }}
      />
      <Stack.Screen name="DiabetesMealPlanScreen" component={DiabetesMealPlanScreen} options={{ title: "Your Meal Plan" }} />
      {/* FE-40: Diabetes Support navigation. */}
      {/* TODO: Connect the actual Diabetes Dashboard
          once the team's implementation is available. */}
      <Stack.Screen
        name="Type2DiabetesScreen"
        component={PlaceholderScreen}
        options={{ title: "Diabetes Dashboard" }}
      />

      <Stack.Screen
        name="BarcodeScannerScreen"
        component={BarcodeScannerScreen}
        options={{ title: "Scan Barcode" }}
      />

      <Stack.Screen
        name="NutritionCalculatorScreen"
        component={NutritionCalculatorScreen}
        options={{ title: "Nutrition Calculator" }}
      />
    </Stack.Navigator>
  );
}
