// babel-preset-expo reads EXPO_PUBLIC_* through this module; point it at process.env.
jest.mock("expo/virtual/env", () => ({ env: process.env }));

const mockStore = new Map();

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k) => (mockStore.has(k) ? mockStore.get(k) : null)),
    setItem: jest.fn(async (k, v) => {
      mockStore.set(k, v);
    }),
    removeItem: jest.fn(async (k) => {
      mockStore.delete(k);
    }),
    getAllKeys: jest.fn(async () => Array.from(mockStore.keys())),
    multiRemove: jest.fn(async (keys) => {
      keys.forEach((k) => mockStore.delete(k));
    }),
  },
}));

jest.mock("expo-crypto", () => ({
  randomUUID: () => "11111111-2222-3333-4444-555555555555",
}));

const {
  GUEST_ALLOWED_ROUTES,
  GUEST_SESSION_DURATION_MS,
  GUEST_SESSION_STORAGE_KEY,
  clearGuestData,
  createGuestSession,
  createUnauthorizedHandler,
  isGuestModeEnabled,
  isGuestSessionValid,
  isRouteAllowedForGuest,
  restoreGuestSession,
  saveGuestSession,
} = require("./guestMode");

describe("guestMode", () => {
  const originalFlag = process.env.EXPO_PUBLIC_GUEST_MODE;

  beforeEach(() => {
    mockStore.clear();
    process.env.EXPO_PUBLIC_GUEST_MODE = "true";
  });

  afterAll(() => {
    if (originalFlag === undefined) delete process.env.EXPO_PUBLIC_GUEST_MODE;
    else process.env.EXPO_PUBLIC_GUEST_MODE = originalFlag;
  });

  describe("flag", () => {
    it("is off by default and for anything other than the string true", () => {
      delete process.env.EXPO_PUBLIC_GUEST_MODE;
      expect(isGuestModeEnabled()).toBe(false);
      process.env.EXPO_PUBLIC_GUEST_MODE = "false";
      expect(isGuestModeEnabled()).toBe(false);
      process.env.EXPO_PUBLIC_GUEST_MODE = "1";
      expect(isGuestModeEnabled()).toBe(false);
      process.env.EXPO_PUBLIC_GUEST_MODE = "true";
      expect(isGuestModeEnabled()).toBe(true);
    });

    it("does not restore a stored guest when the flag is off", async () => {
      await saveGuestSession(createGuestSession());
      process.env.EXPO_PUBLIC_GUEST_MODE = "false";
      expect(await restoreGuestSession()).toBeNull();
    });
  });

  describe("createGuestSession", () => {
    it("builds a guest with a fixed 24h expiry", () => {
      const session = createGuestSession(1_000);
      expect(session).toEqual({
        id: "guest-11111111-2222-3333-4444-555555555555",
        name: "Guest",
        role: "guest",
        isGuest: true,
        createdAt: 1_000,
        expiresAt: 1_000 + GUEST_SESSION_DURATION_MS,
      });
      expect(session).not.toHaveProperty("token");
    });
  });

  describe("restoreGuestSession", () => {
    it("restores a session that has not expired", async () => {
      const session = createGuestSession();
      await saveGuestSession(session);
      expect(await restoreGuestSession()).toEqual(session);
    });

    it("rejects an expired session and wipes it", async () => {
      const session = createGuestSession(Date.now() - GUEST_SESSION_DURATION_MS - 5_000);
      await saveGuestSession(session);
      mockStore.set("nutrihelp.shoppingList.v1", "[]");

      expect(await restoreGuestSession()).toBeNull();
      expect(mockStore.has(GUEST_SESSION_STORAGE_KEY)).toBe(false);
      expect(mockStore.has("nutrihelp.shoppingList.v1")).toBe(false);
    });

    it("rejects a session whose expiry was stretched past 24h", async () => {
      const session = createGuestSession();
      const stretched = { ...session, expiresAt: session.expiresAt + 60_000 };
      await saveGuestSession(stretched);
      expect(isGuestSessionValid(stretched)).toBe(false);
      expect(await restoreGuestSession()).toBeNull();
    });

    it("rejects malformed stored data", async () => {
      mockStore.set(GUEST_SESSION_STORAGE_KEY, "{not json");
      expect(await restoreGuestSession()).toBeNull();
      expect(mockStore.has(GUEST_SESSION_STORAGE_KEY)).toBe(false);
    });
  });

  describe("clearGuestData", () => {
    it("clears guest data and leaves auth and accessibility keys alone", async () => {
      await saveGuestSession(createGuestSession());
      mockStore.set("nutrihelp.shoppingList.v1", "[]");
      mockStore.set("nutrihelp.daily_meals.2026-01-01", "{}");
      mockStore.set("nutrihelp.water_intake.today", "{}");
      mockStore.set("nutrihelp.recentRecipeSearches", "[]");
      mockStore.set("nutrihelp.auth.user", "registered-user");
      mockStore.set("nutrihelp.accessibility.fontSizeKey", "large");

      await clearGuestData();

      expect(Array.from(mockStore.keys()).sort()).toEqual([
        "nutrihelp.accessibility.fontSizeKey",
        "nutrihelp.auth.user",
      ]);
    });
  });

  describe("allowlist", () => {
    it("allows the demo-safe screens", () => {
      ["HomeScreen", "WeeklyPlanScreen", "RecipeListScreen", "FAQScreen", "HealthToolsScreen", "ShoppingListScreen"].forEach(
        (name) => expect(isRouteAllowedForGuest(name)).toBe(true)
      );
    });

    it("blocks account, appointments, community, diabetes and chatbot screens", () => {
      [
        "ProfileScreen",
        "SettingsScreen",
        "EditProfileScreen",
        "DeleteAccountScreen",
        "AppointmentsScreen",
        "BookAppointmentScreen",
        "FeedScreen",
        "CreatePostScreen",
        "Type2DiabetesScreen",
        "DiabetesMealPlanScreen",
        "HealthPlanScreen",
        "ChatScreen",
      ].forEach((name) => expect(isRouteAllowedForGuest(name)).toBe(false));
    });

    it("is a single frozen constant", () => {
      expect(Object.isFrozen(GUEST_ALLOWED_ROUTES)).toBe(true);
    });
  });

  describe("createUnauthorizedHandler", () => {
    it("does not log a guest out on 401", async () => {
      const logout = jest.fn();
      const handler = createUnauthorizedHandler({ isGuest: () => true, logout });
      await handler();
      expect(logout).not.toHaveBeenCalled();
    });

    it("still logs registered users out on 401", async () => {
      const logout = jest.fn();
      const handler = createUnauthorizedHandler({ isGuest: () => false, logout });
      await handler();
      expect(logout).toHaveBeenCalledTimes(1);
    });
  });
});
