import tseslint from "typescript-eslint";

export default [
  { ignores: [".pairz/**", "pairz-env.d.ts"] },
  ...tseslint.configs.recommended,
  { rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }] } },
];
