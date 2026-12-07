import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      // This app loads workspace data (voices, agents, history) from our own
      // /api routes on mount, which means a `setLoading(true)` runs
      // synchronously inside the effect that kicks off the request. The rule is
      // aimed at the React Compiler's stricter model; here it flags the normal
      // fetch-on-mount pattern, so it is a warning rather than an error.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);

export default eslintConfig;
