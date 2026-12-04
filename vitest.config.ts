// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'shared/**/*.test.ts',
      'electron/**/__tests__/**/*.test.ts',
      'src/**/__tests__/**/*.test.ts',
    ],
    exclude: ['node_modules/**', 'dist/**', 'dist-electron/**'],
  },
});
