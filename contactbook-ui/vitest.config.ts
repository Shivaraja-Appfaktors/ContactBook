import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    exclude: ['**/node_modules/**', '**/e2e/**', '**/dist/**'],
    coverage: {
      provider: 'v8',
      include: [
        'src/pages/ContactCreatePage.tsx',
        'src/pages/ContactDetailPage.tsx',
        'src/pages/ContactEditPage.tsx',
        'src/pages/ContactsPage.tsx',
        'src/pages/GroupsPage.tsx',
        'src/lib/contacts.ts',
        'src/lib/groups.ts',
        'src/hooks/useDebounce.ts',
      ],
      exclude: ['**/*.test.*', '**/*.config.*'],
      thresholds: {
        lines: 70,
        branches: 70,
        functions: 70,
        statements: 70,
      },
    },
  },
});
