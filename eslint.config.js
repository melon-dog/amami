const js = require("@eslint/js");
const tsPlugin = require("@typescript-eslint/eslint-plugin");
const tsParser = require("@typescript-eslint/parser");
const reactHooks = require("eslint-plugin-react-hooks");
const jsxA11y = require("eslint-plugin-jsx-a11y");
const unusedImports = require("eslint-plugin-unused-imports");

const testFiles = [
  "**/*.test.{ts,tsx}",
  "**/testUtils.{ts,tsx}",
  "**/setupTests*.{ts,tsx}",
  "**/mocks/**/*.{ts,tsx}",
];

module.exports = [
  {
    ignores: ["build/**", "dist/**", "web-build/**", "coverage/**", "node_modules/**"],
  },
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: "./tsconfig.json",
        tsconfigRootDir: __dirname,
      },
    },
    plugins: {
      "@typescript-eslint": tsPlugin,
      "jsx-a11y": jsxA11y,
      "react-hooks": reactHooks,
      "unused-imports": unusedImports,
    },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      ...reactHooks.configs.flat.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,

      // `role` is a modal-component prop in some flows, not a DOM attribute.
      "jsx-a11y/aria-role": ["error", { ignoreNonDOM: true }],
      // Autofocus is intentional in single-purpose password/secret dialogs.
      "jsx-a11y/no-autofocus": "off",
      // `dialog` natively handles Escape; the keydown listener is part of the
      // same disclosure behavior as the backdrop click.
      "jsx-a11y/no-noninteractive-element-interactions": [
        "error",
        {
          dialog: ["onClick", "onKeyDown", "onCancel", "onClose"],
          img: ["onError"],
        },
      ],
      // Focusable badges reveal a tooltip on focus via `Tooltip`.
      "jsx-a11y/no-noninteractive-tabindex": [
        "error",
        { allowExpressionValues: true, roles: ["note"] },
      ],

      // TypeScript already handles global resolution.
      "no-undef": "off",
      "no-unused-vars": "off",
      "no-empty": "warn",
      "no-useless-assignment": "warn",
      "no-duplicate-imports": "warn",

      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-empty-function": [
        "warn",
        { allow: ["arrowFunctions"] },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": "warn",
      "@typescript-eslint/await-thenable": "warn",
      "@typescript-eslint/no-unnecessary-condition": "warn",
      "@typescript-eslint/ban-ts-comment": [
        "warn",
        { "ts-ignore": "allow-with-description" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/triple-slash-reference": "off",
      "@typescript-eslint/require-await": "warn",
      "@typescript-eslint/no-floating-promises": "warn",
      "@typescript-eslint/no-misused-promises": [
        "warn",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/no-unused-expressions": [
        "warn",
        { allowShortCircuit: true, allowTernary: true, enforceForJSX: true },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-deprecated": "warn",

      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/error-boundaries": "off",
      "react-hooks/incompatible-library": "off",

      "unused-imports/no-unused-imports": "warn",

      "prefer-const": "warn",
      "arrow-body-style": ["warn", "as-needed"],
      curly: ["warn", "all"],
      eqeqeq: ["warn", "always"],
      "no-restricted-imports": [
        "warn",
        {
          paths: [
            {
              name: "react",
              importNames: ["default"],
              message: "use `import { <...> } from 'react'` instead",
            },
          ],
        },
      ],
      "sort-imports": [
        "warn",
        {
          ignoreCase: false,
          ignoreDeclarationSort: true,
          ignoreMemberSort: false,
          memberSyntaxSortOrder: ["none", "all", "multiple", "single"],
          allowSeparatedGroups: true,
        },
      ],
    },
  },
  {
    files: testFiles,
    rules: {
      "@typescript-eslint/no-floating-promises": "off",
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/no-empty-function": "off",
      "no-empty": "off",
      "no-useless-assignment": "off",
    },
  },
];
