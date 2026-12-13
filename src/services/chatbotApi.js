/**
 * Chatbot API (FE-42)
 *
 * Sends a message to the NutriHelp AI chatbot and returns its reply.
 *
 * All traffic goes through the shared API client (`src/api/baseApi.js`), the
 * same way as every other file in `src/api`. That gives the chatbot:
 *   - the base URL from `EXPO_PUBLIC_API_BASE_URL`, so dev, preview and
 *     production builds each reach their own backend (no hard-coded host);
 *   - the signed-in user's `Authorization: Bearer <token>` header, read from
 *     the in-memory session or SecureStore by `baseApi.request`;
 *   - the shared timeout, error type (`ApiError`) and 401 handling.
 *
 * Endpoint: POST {EXPO_PUBLIC_API_BASE_URL}/ai-model/chatbot/chat
 *   request  { query: string }
 *   response { msg: string }
 */
import { ApiError, post, toErrorMessage } from "../api/baseApi";

export const CHATBOT_ENDPOINTS = Object.freeze({
  chat: "/ai-model/chatbot/chat",
});

/** AI replies can be slow, especially while the Render instance wakes up. */
export const CHATBOT_TIMEOUT_MS = 60_000;

export const CHATBOT_ERRORS = Object.freeze({
  emptyMessage: "Please type a message first.",
  timeout: "Request timed out. Please try again.",
  network:
    "Can't reach NutriHelp right now. Check your connection and try again.",
  emptyReply: "The assistant didn't send a reply. Please try again.",
  fallback: "Failed to get a response. Please try again.",
});

/**
 * Pull the reply text out of the response. The backend returns `{ msg }`;
 * a plain-text body is accepted too. Anything else is not a usable reply.
 */
function extractReply(data) {
  if (typeof data === "string") return data.trim();
  if (data && typeof data.msg === "string") return data.msg.trim();
  return "";
}

/** Turn any failure into an Error with a message that is safe to show the user. */
function toChatbotError(error) {
  if (error instanceof ApiError) {
    if (error.status === 408) {
      return Object.assign(new Error(CHATBOT_ERRORS.timeout), {
        status: 408,
        cause: error,
      });
    }
    return Object.assign(
      new Error(toErrorMessage(error, CHATBOT_ERRORS.fallback)),
      {
        status: error.status,
        cause: error,
      },
    );
  }

  // The caller cancelled the request (for example the chat was closed).
  if (error?.name === "AbortError") {
    return Object.assign(new Error("Request cancelled."), {
      name: "AbortError",
      cause: error,
    });
  }

  // fetch rejects with a TypeError when the device is offline or the host is unreachable.
  if (error instanceof TypeError) {
    return Object.assign(new Error(CHATBOT_ERRORS.network), { cause: error });
  }

  return Object.assign(
    new Error(toErrorMessage(error, CHATBOT_ERRORS.fallback)),
    {
      cause: error,
    },
  );
}

/**
 * Send a chat message and return the assistant's reply.
 *
 * @param {string} query The user's message.
 * @param {object} [options]
 * @param {AbortSignal} [options.signal] Cancels the request, e.g. when the chat closes.
 * @returns {Promise<string>} The reply text.
 * @throws {Error} With a user-facing `message`; `status` is set for HTTP errors.
 */
export async function sendChatMessage(query, { signal } = {}) {
  const text = typeof query === "string" ? query.trim() : "";
  if (!text) {
    throw new Error(CHATBOT_ERRORS.emptyMessage);
  }

  let data;
  try {
    data = await post(
      CHATBOT_ENDPOINTS.chat,
      { query: text },
      { timeoutMs: CHATBOT_TIMEOUT_MS, signal },
    );
  } catch (error) {
    throw toChatbotError(error);
  }

  const reply = extractReply(data);
  if (!reply) {
    throw new Error(CHATBOT_ERRORS.emptyReply);
  }
  return reply;
}
