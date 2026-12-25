import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "id-length": ["error", { min: 2, properties: "never" }],
      curly: "error",
      "max-depth": ["error", 3],
    },
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-floating-promises": "error",
    },
  },
  {
    // Test data in the app could reach a real family.
    files: ["{app,components,hooks,server,shared}/**/*.{ts,tsx}", "proxy.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["@/tests/*", "**/tests/*"] }],
    },
  },
  globalIgnores([".next/**", "next-env.d.ts", "docs/**"]),
]);
