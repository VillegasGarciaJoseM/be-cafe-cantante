import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Los tests de integración comparten una única base Mongo: nunca en paralelo entre ficheros.
    fileParallelism: false,
    testTimeout: 20000,
  },
});
