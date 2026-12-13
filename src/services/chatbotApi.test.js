/**
 * FE-42: the chatbot uses the env-based API path through baseApi.
 * Runs against the real baseApi; only fetch and SecureStore are faked.
 */
const TEST_BASE_URL = "https://api.nutrihelp.test";
process.env.EXPO_PUBLIC_API_BASE_URL = TEST_BASE_URL;

// babel-preset-expo reads EXPO_PUBLIC_* through this module; point it at process.env.
jest.mock("expo/virtual/env", () => ({ env: process.env }));
jest.mock("expo-secure-store", () => ({ getItemAsync: jest.fn() }));

const SecureStore = require("expo-secure-store");
const {
  AUTH_TOKEN_KEY,
  setAuthToken,
  setUnauthorizedHandler,
} = require("../api/baseApi");
const {
  sendChatMessage,
  CHATBOT_ENDPOINTS,
  CHATBOT_ERRORS,
  CHATBOT_TIMEOUT_MS,
} = require("./chatbotApi");
const {
  jsonResponse,
  textResponse,
  hangingFetch,
  fetchCall,
} = require("./testUtils/mockFetch");

describe("chatbotApi (FE-42)", () => {
  beforeEach(() => {
    global.fetch = jest.fn();
    SecureStore.getItemAsync.mockResolvedValue(null);
    setAuthToken(null);
    setUnauthorizedHandler(null);
    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe("request", () => {
    it("posts to the chat endpoint on EXPO_PUBLIC_API_BASE_URL, not a hard-coded host", async () => {
      global.fetch.mockResolvedValueOnce(jsonResponse({ msg: "Hi there" }));

      await sendChatMessage("Hello");

      const call = fetchCall();
      expect(call.url).toBe(`${TEST_BASE_URL}${CHATBOT_ENDPOINTS.chat}`);
      expect(call.url).not.toMatch(/onrender\.com/);
      expect(call.method).toBe("POST");
      expect(call.headers["Content-Type"]).toBe("application/json");
      expect(call.body).toEqual({ query: "Hello" });
    });

    it("trims the message before sending", async () => {
      global.fetch.mockResolvedValueOnce(jsonResponse({ msg: "ok" }));

      await sendChatMessage("   What should I eat?  \n");

      expect(fetchCall().body).toEqual({ query: "What should I eat?" });
    });

    it.each([[""], ["   "], [null], [undefined], [42]])(
      "rejects an empty or invalid message (%p) without calling the server",
      async (input) => {
        await expect(sendChatMessage(input)).rejects.toThrow(
          CHATBOT_ERRORS.emptyMessage,
        );
        expect(global.fetch).not.toHaveBeenCalled();
      },
    );
  });

  describe("auth", () => {
    it("attaches the stored login token as a Bearer header", async () => {
      SecureStore.getItemAsync.mockResolvedValue("stored-token");
      global.fetch.mockResolvedValueOnce(jsonResponse({ msg: "ok" }));

      await sendChatMessage("Hello");

      expect(SecureStore.getItemAsync).toHaveBeenCalledWith(AUTH_TOKEN_KEY);
      expect(fetchCall().headers.Authorization).toBe("Bearer stored-token");
    });

    it("prefers the current session token over the stored one", async () => {
      setAuthToken("session-token");
      SecureStore.getItemAsync.mockResolvedValue("stored-token");
      global.fetch.mockResolvedValueOnce(jsonResponse({ msg: "ok" }));

      await sendChatMessage("Hello");

      expect(fetchCall().headers.Authorization).toBe("Bearer session-token");
    });

    it("sends no Authorization header when nobody is signed in", async () => {
      global.fetch.mockResolvedValueOnce(jsonResponse({ msg: "ok" }));

      await sendChatMessage("Hello");

      expect(fetchCall().headers).not.toHaveProperty("Authorization");
    });

    it("uses the shared 401 handling (session expiry)", async () => {
      const onUnauthorized = jest.fn();
      setUnauthorizedHandler(onUnauthorized);
      SecureStore.getItemAsync.mockResolvedValue("expired-token");
      global.fetch.mockResolvedValueOnce(
        jsonResponse({ message: "Token expired" }, 401),
      );

      await expect(sendChatMessage("Hello")).rejects.toMatchObject({
        message: "Token expired",
        status: 401,
      });
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });
  });

  describe("response", () => {
    it("returns the reply text from { msg }", async () => {
      global.fetch.mockResolvedValueOnce(
        jsonResponse({ msg: "  Drink more water.  " }),
      );

      await expect(sendChatMessage("Hello")).resolves.toBe("Drink more water.");
    });

    it("accepts a plain-text reply", async () => {
      global.fetch.mockResolvedValueOnce(textResponse("Plain reply"));

      await expect(sendChatMessage("Hello")).resolves.toBe("Plain reply");
    });

    it.each([
      [{}],
      [{ msg: "" }],
      [{ msg: 123 }],
      [{ data: { msg: "nested" } }],
    ])(
      "never returns an object or blank reply to the UI (%p)",
      async (body) => {
        global.fetch.mockResolvedValueOnce(jsonResponse(body));

        await expect(sendChatMessage("Hello")).rejects.toThrow(
          CHATBOT_ERRORS.emptyReply,
        );
      },
    );
  });

  describe("errors", () => {
    it("shows the server's message and keeps the status", async () => {
      global.fetch.mockResolvedValueOnce(
        jsonResponse({ error: "AI service is temporarily unavailable" }, 503),
      );

      await expect(sendChatMessage("Hello")).rejects.toMatchObject({
        message: "AI service is temporarily unavailable",
        status: 503,
      });
    });

    it("falls back to a friendly message when the server sends none", async () => {
      global.fetch.mockResolvedValueOnce(jsonResponse(null, 500));

      const error = await sendChatMessage("Hello").catch((e) => e);
      expect(error.message).toBe("Request failed with status 500");
      expect(error.status).toBe(500);
    });

    it("times out after CHATBOT_TIMEOUT_MS with a friendly message", async () => {
      jest.useFakeTimers();
      global.fetch = hangingFetch();

      const pending = sendChatMessage("Hello");
      const assertion = expect(pending).rejects.toMatchObject({
        message: CHATBOT_ERRORS.timeout,
        status: 408,
      });

      await Promise.resolve();
      await Promise.resolve();
      jest.advanceTimersByTime(CHATBOT_TIMEOUT_MS - 1);
      expect(global.fetch).toHaveBeenCalledTimes(1);
      jest.advanceTimersByTime(1);

      await assertion;
    });

    it("reports a network failure in plain language", async () => {
      global.fetch.mockRejectedValueOnce(
        new TypeError("Network request failed"),
      );

      await expect(sendChatMessage("Hello")).rejects.toThrow(
        CHATBOT_ERRORS.network,
      );
    });

    it("can be cancelled by the caller", async () => {
      global.fetch = hangingFetch();
      const controller = new AbortController();

      const pending = sendChatMessage("Hello", { signal: controller.signal });
      await Promise.resolve();
      await Promise.resolve();
      controller.abort();

      await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    });
  });
});
