import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/*.test.ts"],
    environment: "node",
    maxWorkers: 2,
    // The exhaustive builder has no per-test deadline. CI still bounds the whole job.
    testTimeout: 0,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      reporter: ["text-summary", "json-summary", "html"],
      thresholds: { lines: 74, branches: 64, functions: 81, statements: 74 },
    },
  },
});
