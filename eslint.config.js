import tsParser from '@typescript-eslint/parser';

export default [
  {
    ignores: ['dist/**', 'dist-electron/**', 'node_modules/**', 'release/**', 'coverage/**'],
  },
  {
    files: ['**/*.{js,ts,jsx,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        warnOnUnsupportedTypeScriptVersion: false,
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      'no-unused-vars': 'off',
    },
  },
];
