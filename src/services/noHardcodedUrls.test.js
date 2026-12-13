/**
 * FE-42 guard: service files must not hard-code a backend host.
 * The base URL comes from EXPO_PUBLIC_API_BASE_URL via src/api/baseApi.js.
 * If this fails, call baseApi (get / post / put / delete) with a path instead.
 */
const fs = require("fs");
const path = require("path");

const SERVICE_DIRS = [__dirname, path.join(__dirname, "..", "api")];

function sourceFiles(dir) {
  return fs
    .readdirSync(dir)
    .filter((name) => /\.(js|jsx|ts|tsx)$/.test(name) && !/\.test\./.test(name))
    .map((name) => path.join(dir, name));
}

/** Strip comments so documentation that mentions a URL doesn't trip the check. */
function withoutComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

describe("no hard-coded backend URLs (FE-42)", () => {
  const files = SERVICE_DIRS.flatMap(sourceFiles);

  it("finds the service files to check", () => {
    const names = files.map((file) => path.basename(file));
    expect(names).toEqual(
      expect.arrayContaining([
        "chatbotApi.js",
        "healthPlanApi.js",
        "baseApi.js",
      ]),
    );
  });

  it.each(
    SERVICE_DIRS.flatMap(sourceFiles).map((file) => [
      path.relative(process.cwd(), file),
      file,
    ]),
  )("%s has no http(s) URL in code", (_name, file) => {
    const code = withoutComments(fs.readFileSync(file, "utf8"));
    expect(code).not.toMatch(/https?:\/\//);
  });
});
