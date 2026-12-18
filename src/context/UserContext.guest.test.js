/**
 * Guest (demo) mode inside UserProvider. Uses the real UserContext and the real
 * baseApi; only storage, fetch, the auth endpoints and AppState are faked.
 */
process.env.EXPO_PUBLIC_API_BASE_URL = "https://api.nutrihelp.test";
process.env.EXPO_PUBLIC_GUEST_MODE = "true";

// babel-preset-expo reads EXPO_PUBLIC_* through this module; point it at process.env.
jest.mock("expo/virtual/env", () => ({ env: process.env }));

const mockAsyncStore = new Map();
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k) => (mockAsyncStore.has(k) ? mockAsyncStore.get(k) : null)),
    setItem: jest.fn(async (k, v) => {
      mockAsyncStore.set(k, v);
    }),
    removeItem: jest.fn(async (k) => {
      mockAsyncStore.delete(k);
    }),
    getAllKeys: jest.fn(async () => Array.from(mockAsyncStore.keys())),
    multiRemove: jest.fn(async (keys) => {
      keys.forEach((k) => mockAsyncStore.delete(k));
    }),
  },
}));

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
  deleteItemAsync: jest.fn(async () => {}),
}));

jest.mock("expo-crypto", () => ({ randomUUID: () => "aaaa-bbbb" }));

jest.mock("react-native", () => ({
  AppState: {
    currentState: "active",
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  },
}));

jest.mock("../api/authApi", () => ({
  logoutUser: jest.fn(async () => {}),
  refreshAccessToken: jest.fn(async () => null),
}));

const React = require("react");
const TestRenderer = require("react-test-renderer");
const SecureStore = require("expo-secure-store");
const authApi = require("../api/authApi");
const baseApi = require("../api/baseApi").default;
const { UserProvider, useUser } = require("./UserContext");
const {
  GUEST_SESSION_DURATION_MS,
  GUEST_SESSION_STORAGE_KEY,
  createGuestSession,
} = require("../utils/guestMode");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let ctx;
function Probe() {
  ctx = useUser();
  return null;
}

async function mount() {
  let renderer;
  await TestRenderer.act(async () => {
    renderer = TestRenderer.create(
      React.createElement(UserProvider, null, React.createElement(Probe))
    );
  });
  return renderer;
}

describe("UserContext guest mode", () => {
  let renderer;

  beforeEach(() => {
    // react-test-renderer logs a deprecation notice on every create(); keep real errors.
    const realError = console.error;
    jest.spyOn(console, "error").mockImplementation((...args) => {
      if (String(args[0]).includes("react-test-renderer is deprecated")) return;
      realError(...args);
    });
    mockAsyncStore.clear();
    process.env.EXPO_PUBLIC_GUEST_MODE = "true";
    global.fetch = jest.fn();
    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(async () => {
    await TestRenderer.act(async () => {
      renderer?.unmount();
    });
    renderer = null;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("starts a guest without a token, network call or SecureStore write", async () => {
    renderer = await mount();
    expect(ctx.isAuthenticated).toBe(false);

    let started;
    await TestRenderer.act(async () => {
      started = await ctx.enterGuest();
    });

    expect(started).toBe(true);
    expect(ctx.isGuest).toBe(true);
    expect(ctx.isAuthenticated).toBe(true);
    expect(ctx.token).toBeNull();
    expect(ctx.user).toMatchObject({ name: "Guest", role: "guest", isGuest: true });
    expect(ctx.guestExpiresAt - ctx.user.createdAt).toBe(GUEST_SESSION_DURATION_MS);

    // Stored under its own key, never under the real token keys.
    expect(mockAsyncStore.has(GUEST_SESSION_STORAGE_KEY)).toBe(true);
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    expect(authApi.refreshAccessToken).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("does not start a guest when the flag is off", async () => {
    process.env.EXPO_PUBLIC_GUEST_MODE = "false";
    renderer = await mount();

    let started;
    await TestRenderer.act(async () => {
      started = await ctx.enterGuest();
    });

    expect(started).toBe(false);
    expect(ctx.isGuest).toBe(false);
    expect(ctx.isAuthenticated).toBe(false);
    expect(mockAsyncStore.size).toBe(0);
  });

  it("does not log a guest out when an API call returns 401", async () => {
    renderer = await mount();
    await TestRenderer.act(async () => {
      await ctx.enterGuest();
    });

    global.fetch.mockResolvedValue({
      status: 401,
      ok: false,
      headers: { get: () => "application/json" },
      json: async () => ({ error: "unauthorized" }),
    });

    await expect(baseApi.get("/recipe")).rejects.toMatchObject({ status: 401 });

    expect(ctx.isGuest).toBe(true);
    expect(ctx.isAuthenticated).toBe(true);
    expect(authApi.logoutUser).not.toHaveBeenCalled();
    expect(mockAsyncStore.has(GUEST_SESSION_STORAGE_KEY)).toBe(true);
  });

  it("exitGuest clears guest storage and returns to signed-out without a network call", async () => {
    renderer = await mount();
    await TestRenderer.act(async () => {
      await ctx.enterGuest();
    });
    mockAsyncStore.set("nutrihelp.shoppingList.v1", "[]");
    mockAsyncStore.set("nutrihelp.daily_meals.2026-01-01", "{}");

    await TestRenderer.act(async () => {
      await ctx.exitGuest();
    });

    expect(ctx.isGuest).toBe(false);
    expect(ctx.isAuthenticated).toBe(false);
    expect(ctx.user).toBeNull();
    expect(mockAsyncStore.size).toBe(0);
    expect(authApi.logoutUser).not.toHaveBeenCalled();
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  });

  it("logout() on a guest exits locally without calling the server", async () => {
    renderer = await mount();
    await TestRenderer.act(async () => {
      await ctx.enterGuest();
    });

    await TestRenderer.act(async () => {
      await ctx.logout();
    });

    expect(ctx.isGuest).toBe(false);
    expect(authApi.logoutUser).not.toHaveBeenCalled();
  });

  it("auto exits at expiresAt", async () => {
    jest.useFakeTimers();
    renderer = await mount();
    await TestRenderer.act(async () => {
      await ctx.enterGuest();
    });
    expect(ctx.isGuest).toBe(true);

    await TestRenderer.act(async () => {
      jest.advanceTimersByTime(GUEST_SESSION_DURATION_MS - 1_000);
    });
    expect(ctx.isGuest).toBe(true);

    await TestRenderer.act(async () => {
      jest.advanceTimersByTime(2_000);
    });
    expect(ctx.isGuest).toBe(false);
    expect(mockAsyncStore.has(GUEST_SESSION_STORAGE_KEY)).toBe(false);
  });

  it("restores an unexpired guest on app start, keeping the original expiry", async () => {
    const session = createGuestSession(Date.now() - 60 * 60 * 1000);
    mockAsyncStore.set(GUEST_SESSION_STORAGE_KEY, JSON.stringify(session));

    renderer = await mount();

    expect(ctx.isGuest).toBe(true);
    expect(ctx.guestExpiresAt).toBe(session.expiresAt);
  });

  it("rejects an expired guest on app start and wipes its data", async () => {
    const session = createGuestSession(Date.now() - GUEST_SESSION_DURATION_MS - 1_000);
    mockAsyncStore.set(GUEST_SESSION_STORAGE_KEY, JSON.stringify(session));
    mockAsyncStore.set("nutrihelp.shoppingList.v1", "[]");

    renderer = await mount();

    expect(ctx.isGuest).toBe(false);
    expect(ctx.isAuthenticated).toBe(false);
    expect(mockAsyncStore.size).toBe(0);
  });

  it("ignores a stored guest when the flag is off", async () => {
    process.env.EXPO_PUBLIC_GUEST_MODE = "false";
    mockAsyncStore.set(GUEST_SESSION_STORAGE_KEY, JSON.stringify(createGuestSession()));

    renderer = await mount();

    expect(ctx.isGuest).toBe(false);
    expect(ctx.isAuthenticated).toBe(false);
  });
});
