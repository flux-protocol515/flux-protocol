import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// Clean code rules for the whole monorepo.
const cleanCodeRules = {
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
  "max-lines-per-function": ["error", { max: 40, skipBlankLines: true, skipComments: true }],
  "max-params": ["error", 4],
  "max-depth": ["error", 3],
  complexity: ["error", 10],
  "no-console": ["error", { allow: ["error"] }],
};

// apps/web runs in the browser: it must not import anything that holds secrets.
const browserForbiddenImports = {
  "no-restricted-imports": [
    "error",
    {
      paths: [
        { name: "@flux/db", message: "Database access goes through apps/api only." },
        { name: "@flux/config/server", message: "Server env contains secrets. Use @flux/config/public." },
        { name: "@flux/providers", message: "Provider integrations live in the backend only." },
      ],
      patterns: [{ group: ["@supabase/*"], message: "Supabase is accessed from the backend only." }],
    },
  ],
};

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/.open-next/**",
      "**/.wrangler/**",
      "**/next-env.d.ts",
      "**/database.types.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { rules: cleanCodeRules },
  {
    files: ["**/*.test.ts"],
    rules: { "max-lines-per-function": "off" },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks, "@next/next": nextPlugin },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...nextPlugin.configs.recommended.rules,
      ...browserForbiddenImports,
    },
  },
);
