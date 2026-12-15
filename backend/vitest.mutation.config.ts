import { defineConfig } from 'vitest/config';

// Configuración de vitest para StrykerJS: solo tests unitarios (los de integración necesitan Mongo y son lentos).
export default defineConfig({
  test: { include: ['test/unit/**/*.test.ts'] },
});
