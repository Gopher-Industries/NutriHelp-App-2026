/**
 * FE-42: the health plan service uses the env-based API path through baseApi.
 * Runs against the real baseApi; only fetch and SecureStore are faked.
 */
const TEST_BASE_URL = "https://api.nutrihelp.test";
process.env.EXPO_PUBLIC_API_BASE_URL = TEST_BASE_URL;

// babel-preset-expo reads EXPO_PUBLIC_* through this module; point it at process.env.
jest.mock("expo/virtual/env", () => ({ env: process.env }));
jest.mock("expo-secure-store", () => ({ getItemAsync: jest.fn() }));

const SecureStore = require("expo-secure-store");
const { setAuthToken } = require("../api/baseApi");
const {
  generateHealthPlan,
  HEALTH_GOALS,
  HEALTH_PLAN_ENDPOINTS,
  HEALTH_PLAN_ERRORS,
  HEALTH_PLAN_TIMEOUT_MS,
} = require("./healthPlanApi");
const {
  jsonResponse,
  hangingFetch,
  fetchCall,
} = require("./testUtils/mockFetch");

describe("healthPlanApi (FE-42)", () => {
  const params = {
    medicalReport: "Type 2 diabetes, BMI 31",
    healthGoal: "Weight Loss",
  };

  beforeEach(() => {
    global.fetch = jest.fn();
    SecureStore.getItemAsync.mockResolvedValue(null);
    setAuthToken(null);
    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("keeps the goal options the screen renders", () => {
    expect(HEALTH_GOALS).toEqual(["Weight Loss", "Muscle Gain", "Endurance"]);
  });

  it("posts to the plan endpoint on EXPO_PUBLIC_API_BASE_URL with the same body as before", async () => {
    global.fetch.mockResolvedValueOnce(jsonResponse({ weeks: [] }));

    await generateHealthPlan(params);

    const call = fetchCall();
    expect(call.url).toBe(`${TEST_BASE_URL}${HEALTH_PLAN_ENDPOINTS.generate}`);
    expect(call.url).not.toMatch(/onrender\.com/);
    expect(call.method).toBe("POST");
    expect(call.body).toEqual({
      medical_report: "Type 2 diabetes, BMI 31",
      health_goal: "Weight Loss",
    });
  });

  it("attaches the signed-in user's Bearer token", async () => {
    SecureStore.getItemAsync.mockResolvedValue("stored-token");
    global.fetch.mockResolvedValueOnce(jsonResponse({ weeks: [] }));

    await generateHealthPlan(params);

    expect(fetchCall().headers.Authorization).toBe("Bearer stored-token");
  });

  it("returns the plan object unchanged", async () => {
    const plan = { summary: "4-week plan", weeks: [{ week: 1 }] };
    global.fetch.mockResolvedValueOnce(jsonResponse(plan));

    await expect(generateHealthPlan(params)).resolves.toEqual(plan);
  });

  it("rejects an empty response instead of rendering nothing", async () => {
    global.fetch.mockResolvedValueOnce(jsonResponse(null));

    await expect(generateHealthPlan(params)).rejects.toThrow(
      HEALTH_PLAN_ERRORS.emptyPlan,
    );
  });

  it("shows the server's message and keeps the status", async () => {
    global.fetch.mockResolvedValueOnce(
      jsonResponse({ message: "Medical report is required" }, 400),
    );

    await expect(generateHealthPlan(params)).rejects.toMatchObject({
      message: "Medical report is required",
      status: 400,
    });
  });

  it("keeps the 90 second timeout and the warm-up message", async () => {
    jest.useFakeTimers();
    global.fetch = hangingFetch();

    const pending = generateHealthPlan(params);
    const assertion = expect(pending).rejects.toMatchObject({
      message: HEALTH_PLAN_ERRORS.timeout,
      status: 408,
    });

    await Promise.resolve();
    await Promise.resolve();
    jest.advanceTimersByTime(HEALTH_PLAN_TIMEOUT_MS);

    await assertion;
  });

  it("reports a network failure in plain language", async () => {
    global.fetch.mockRejectedValueOnce(new TypeError("Network request failed"));

    await expect(generateHealthPlan(params)).rejects.toThrow(
      HEALTH_PLAN_ERRORS.network,
    );
  });
});
