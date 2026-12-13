/**
 * Health Plan API (FE-42)
 *
 * Generates an AI health plan from the user's medical summary and goal.
 *
 * Goes through the shared API client (`src/api/baseApi.js`) like every other
 * file in `src/api`: base URL from `EXPO_PUBLIC_API_BASE_URL` (no hard-coded
 * host), the signed-in user's Bearer token, and the shared timeout and errors.
 *
 * Endpoint: POST {EXPO_PUBLIC_API_BASE_URL}/ai-model/medical-report/plan/generate
 *   request  { medical_report: string, health_goal: string }
 *   response the generated plan object
 */
import { ApiError, post, toErrorMessage } from "../api/baseApi";

export const HEALTH_GOALS = ["Weight Loss", "Muscle Gain", "Endurance"];

export const HEALTH_PLAN_ENDPOINTS = Object.freeze({
  generate: "/ai-model/medical-report/plan/generate",
});

/** Plan generation is the slowest AI call and may also hit a Render cold start. */
export const HEALTH_PLAN_TIMEOUT_MS = 90_000;

export const HEALTH_PLAN_ERRORS = Object.freeze({
  timeout:
    "Request timed out. The AI is warming up — please try again in a moment.",
  network:
    "Can't reach NutriHelp right now. Check your connection and try again.",
  emptyPlan: "The AI didn't return a plan. Please try again.",
  fallback: "Something went wrong. Please try again.",
});

function toHealthPlanError(error) {
  if (error instanceof ApiError) {
    if (error.status === 408) {
      return Object.assign(new Error(HEALTH_PLAN_ERRORS.timeout), {
        status: 408,
        cause: error,
      });
    }
    return Object.assign(
      new Error(toErrorMessage(error, HEALTH_PLAN_ERRORS.fallback)),
      {
        status: error.status,
        cause: error,
      },
    );
  }
  if (error?.name === "AbortError") {
    return Object.assign(new Error("Request cancelled."), {
      name: "AbortError",
      cause: error,
    });
  }
  if (error instanceof TypeError) {
    return Object.assign(new Error(HEALTH_PLAN_ERRORS.network), {
      cause: error,
    });
  }
  return Object.assign(
    new Error(toErrorMessage(error, HEALTH_PLAN_ERRORS.fallback)),
    {
      cause: error,
    },
  );
}

/**
 * Generate a personalised health plan.
 *
 * @param {object} params
 * @param {string} params.medicalReport The user's medical summary.
 * @param {string} params.healthGoal One of HEALTH_GOALS.
 * @param {AbortSignal} [params.signal] Cancels the request.
 * @returns {Promise<object>} The plan returned by the backend.
 * @throws {Error} With a user-facing `message`; `status` is set for HTTP errors.
 */
export async function generateHealthPlan({
  medicalReport,
  healthGoal,
  signal,
} = {}) {
  let plan;
  try {
    plan = await post(
      HEALTH_PLAN_ENDPOINTS.generate,
      { medical_report: medicalReport, health_goal: healthGoal },
      { timeoutMs: HEALTH_PLAN_TIMEOUT_MS, signal },
    );
  } catch (error) {
    throw toHealthPlanError(error);
  }

  if (plan === null || plan === undefined || plan === "") {
    throw new Error(HEALTH_PLAN_ERRORS.emptyPlan);
  }
  return plan;
}
