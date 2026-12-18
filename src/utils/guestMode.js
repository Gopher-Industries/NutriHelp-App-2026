// Guest "demo" mode helpers.
//
// Guest mode lets stakeholders explore the UI without an account. It is ON by
// default; set EXPO_PUBLIC_GUEST_MODE=false at build time to turn it off.
//
// Everything here is local to the device: there is no token, no network call
// and no shared account behind a guest session. Nothing in this file touches
// SecureStore or the real auth token keys.
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

export const GUEST_SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

// The guest session lives under its own key, never under the auth keys.
export const GUEST_SESSION_STORAGE_KEY = "nutrihelp.guest.session";

// Screens a guest may open. Single source of truth: anything not listed here
// shows "Not available in guest mode". Add a route name here to open it up.
export const GUEST_ALLOWED_ROUTES = Object.freeze([
  // Home and health tools
  "HomeScreen",
  "HealthToolsScreen",
  "NutritionCalculatorScreen",
  "WaterIntakeScreen",
  "GoalDetailsScreen",
  "NutritionSummaryScreen",
  // Meal plan
  "WeeklyPlanScreen",
  "DailyPlanScreen",
  "MealPlanDetailScreen",
  "MealPlanOverviewScreen",
  "RecommendedDetailsScreen",
  // Recipes
  "RecipeListScreen",
  "RecipeDetailScreen",
  "SearchRecipesScreen",
  // FAQ and shopping list
  "FAQScreen",
  "ShoppingListScreen",
]);

export const GUEST_BLOCKED_MESSAGE = "Not available in guest mode";

// Local data a guest can create through the allowed screens. These are cleared
// on exit. Auth keys ("nutrihelp.auth.*") are deliberately never matched, and
// accessibility preferences are left alone.
const GUEST_DATA_KEY_PREFIXES = [
  GUEST_SESSION_STORAGE_KEY,
  "nutrihelp.shoppingList",
  "nutrihelp.daily_meals",
  "nutrihelp.water",
  "nutrihelp.targets",
  "nutrihelp.healthConditions",
  "nutrihelp.recentRecipeSearches",
  "nutrihelp_scan_history",
  "nh-chat-messages",
];

export function isGuestModeEnabled() {
  return process.env.EXPO_PUBLIC_GUEST_MODE !== "false";
}

export function isRouteAllowedForGuest(routeName) {
  return GUEST_ALLOWED_ROUTES.includes(routeName);
}

function randomId() {
  try {
    return Crypto.randomUUID();
  } catch {
    // The id is only a label for a local demo session, it is not a secret.
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function createGuestSession(now = Date.now()) {
  return {
    id: `guest-${randomId()}`,
    name: "Guest",
    role: "guest",
    isGuest: true,
    createdAt: now,
    // Fixed from creation. Never extended.
    expiresAt: now + GUEST_SESSION_DURATION_MS,
  };
}

export function isGuestSessionValid(session, now = Date.now()) {
  return Boolean(
    session &&
      session.isGuest === true &&
      session.role === "guest" &&
      typeof session.id === "string" &&
      session.id.startsWith("guest-") &&
      typeof session.createdAt === "number" &&
      typeof session.expiresAt === "number" &&
      // Reject a tampered or clock-skewed expiry that runs past 24h from creation.
      session.expiresAt <= session.createdAt + GUEST_SESSION_DURATION_MS &&
      session.expiresAt > now
  );
}

export async function saveGuestSession(session) {
  await AsyncStorage.setItem(GUEST_SESSION_STORAGE_KEY, JSON.stringify(session));
}

// Returns a valid stored guest session, or null. An expired or malformed
// session is wiped, along with any data the guest created.
export async function restoreGuestSession(now = Date.now()) {
  if (!isGuestModeEnabled()) return null;

  let session = null;
  try {
    const raw = await AsyncStorage.getItem(GUEST_SESSION_STORAGE_KEY);
    if (!raw) return null;
    session = JSON.parse(raw);
  } catch {
    session = null;
  }

  if (isGuestSessionValid(session, now)) return session;

  await clearGuestData();
  return null;
}

// Removes the guest session and every local record a guest could have created.
export async function clearGuestData() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const doomed = keys.filter(
      (key) =>
        !key.startsWith("nutrihelp.auth") &&
        GUEST_DATA_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))
    );
    if (doomed.length > 0) {
      await AsyncStorage.multiRemove(doomed);
    }
  } catch {
    // Best effort, but always drop the session key itself.
    await AsyncStorage.removeItem(GUEST_SESSION_STORAGE_KEY).catch(() => {});
  }
}

// Wraps the unauthorized handler so a 401 never logs a guest out. A guest has
// no token, so any 401 from an API call is expected and must not end the demo.
export function createUnauthorizedHandler({ isGuest, logout }) {
  return async function handleUnauthorized() {
    if (isGuest()) return;
    return logout();
  };
}
