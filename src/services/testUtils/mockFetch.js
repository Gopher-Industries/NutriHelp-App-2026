/**
 * Test helpers for services that go through the real `src/api/baseApi.js`.
 * Only the network (`fetch`) and secure storage are faked, so tests also prove
 * how baseApi builds the URL, attaches auth and handles timeouts.
 */

export function jsonResponse(body, status = 200) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => "application/json; charset=utf-8" },
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

export function textResponse(body, status = 200) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => "text/plain" },
    json: async () => {
      throw new Error("not json");
    },
    text: async () => body,
  };
}

/** A fetch that never answers until its AbortSignal fires (for timeout and cancel tests). */
export function hangingFetch() {
  return jest.fn(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => {
          const error = new Error("Aborted");
          error.name = "AbortError";
          reject(error);
        });
      }),
  );
}

/** Headers, URL, method and parsed body of the n-th fetch call. */
export function fetchCall(n = 0) {
  const [url, init] = global.fetch.mock.calls[n];
  return {
    url,
    method: init.method,
    headers: init.headers,
    body: init.body ? JSON.parse(init.body) : undefined,
  };
}
