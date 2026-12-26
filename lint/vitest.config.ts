import { defineConfig } from "vitest/config";

// The lint rule's unit suite. Its own config, so the root config's
// include pattern (the module's tests) does not swallow it.
export default defineConfig({
  test: {
    include: ["lint/**/*.test.ts"],
  },
});
