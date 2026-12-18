/**
 * The "Continue as Guest" button on the login screen, behind
 * EXPO_PUBLIC_GUEST_MODE. Child components and context are stubbed to host
 * elements so only LoginScreen's own output is checked.
 */
// babel-preset-expo reads EXPO_PUBLIC_* through this module; point it at process.env.
jest.mock("expo/virtual/env", () => ({ env: process.env }));

jest.mock("react-native", () => ({
  Alert: { alert: jest.fn() },
  KeyboardAvoidingView: "KeyboardAvoidingView",
  Platform: { OS: "android" },
  Pressable: "Pressable",
  ScrollView: "ScrollView",
  StyleSheet: { create: (styles) => styles },
  Text: "Text",
  View: "View",
}));

jest.mock("expo-crypto", () => ({ randomUUID: () => "test-id" }));
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {},
}));
jest.mock("expo-web-browser", () => ({ maybeCompleteAuthSession: jest.fn() }));
jest.mock("../../utils/supabase", () => ({ __esModule: true, default: {} }));
jest.mock("../../api/baseApi", () => ({
  ApiError: class ApiError extends Error {},
  toErrorMessage: (e, fallback) => fallback,
}));
jest.mock("../../api/authApi", () => ({
  exchangeGoogleToken: jest.fn(),
  loginUser: jest.fn(),
}));

const mockEnterGuest = jest.fn(async () => true);
jest.mock("../../context/UserContext", () => ({
  useUser: () => ({ login: jest.fn(), enterGuest: mockEnterGuest }),
}));
jest.mock("../../context/AccessibilityContext", () => ({
  useAccessibility: () => ({ fs: (n) => n, sh: (n) => n }),
}));
jest.mock("../../hooks/useAppTheme", () => ({
  __esModule: true,
  default: () => ({
    colors: { text: "#000", textSecondary: "#555", border: "#ccc", primary: "#00f" },
  }),
}));
jest.mock("../../hooks/useFormValidation", () => ({
  __esModule: true,
  default: () => ({
    values: { email: "", password: "" },
    errors: {},
    handleChange: jest.fn(),
    setErrors: jest.fn(),
    validate: jest.fn(() => true),
  }),
}));
jest.mock("./AuthComponents", () => ({
  AuthButton: "AuthButton",
  AuthCard: "AuthCard",
  AuthInput: "AuthInput",
  AuthScreen: "AuthScreen",
  GoogleButton: "GoogleButton",
  HelperLink: "HelperLink",
}));

const React = require("react");
const TestRenderer = require("react-test-renderer");
const { Alert } = require("react-native");
const LoginScreen = require("./LoginScreen").default;

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function render() {
  let renderer;
  TestRenderer.act(() => {
    renderer = TestRenderer.create(React.createElement(LoginScreen));
  });
  return renderer;
}

const findGuestButton = (renderer) =>
  renderer.root.findAll(
    (node) => node.props && node.props.accessibilityLabel === "Continue as Guest"
  );

describe("LoginScreen guest button", () => {
  const originalFlag = process.env.EXPO_PUBLIC_GUEST_MODE;

  beforeEach(() => {
    const realError = console.error;
    jest.spyOn(console, "error").mockImplementation((...args) => {
      if (String(args[0]).includes("react-test-renderer is deprecated")) return;
      realError(...args);
    });
  });

  afterAll(() => {
    if (originalFlag === undefined) delete process.env.EXPO_PUBLIC_GUEST_MODE;
    else process.env.EXPO_PUBLIC_GUEST_MODE = originalFlag;
  });

  it("is shown by default, with no flag set", () => {
    delete process.env.EXPO_PUBLIC_GUEST_MODE;
    expect(findGuestButton(render()).length).toBeGreaterThan(0);
  });

  it("is hidden when the flag is false", () => {
    process.env.EXPO_PUBLIC_GUEST_MODE = "false";
    expect(findGuestButton(render())).toHaveLength(0);
  });

  it("is shown when the flag is on, and requires accepting the privacy notice", async () => {
    process.env.EXPO_PUBLIC_GUEST_MODE = "true";
    const renderer = render();
    const [button] = findGuestButton(renderer);
    expect(button).toBeDefined();

    // Pressing only opens the notice. No session is created yet.
    TestRenderer.act(() => button.props.onPress());
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(mockEnterGuest).not.toHaveBeenCalled();

    const [, message, actions] = Alert.alert.mock.calls[0];
    expect(message).toMatch(/temporary/);
    expect(message).toMatch(/this device/);
    expect(message).toMatch(/24 hours/);
    expect(message).toMatch(/health or personal data/);

    // The Cancel action has no handler, so declining never starts a session.
    expect(actions.find((a) => a.style === "cancel").onPress).toBeUndefined();
    expect(mockEnterGuest).not.toHaveBeenCalled();

    // Accepting creates the guest session.
    await TestRenderer.act(async () => {
      actions.find((a) => a.style !== "cancel").onPress();
    });
    expect(mockEnterGuest).toHaveBeenCalledTimes(1);
  });
});
