import js from "@eslint/js";
import importPlugin from "eslint-plugin-import";
import eslintPluginPrettierRecommended from "eslint-plugin-prettier/recommended";
import tseslint from "typescript-eslint";

export default [
  {
    ignores: [
      "tests/**/*",
      "dist/**/*",
      "eslint.config.ts",
      "tools/**/*",
      ".dependency-cruiser.cjs",
    ],
  },

  js.configs.recommended,

  ...tseslint.configs.recommended,

  ...tseslint.configs.recommendedTypeChecked.map((config) => ({
    ...config,
    files: ["src/**/*.ts"],
    ignores: ["src/**/*.test.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  })),

  {
    files: ["src/**/*.ts"],
    ignores: ["src/**/*.test.ts"],
    plugins: {
      import: importPlugin,
    },
    rules: {
      "import/order": [
        "error",
        {
          alphabetize: { order: "asc" },
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],
      "prefer-arrow-callback": "error",
      "@typescript-eslint/no-floating-promises": "error",
    },
  },

  eslintPluginPrettierRecommended,

  {
    rules: {
      "prettier/prettier": "warn",
    },
  },
];
