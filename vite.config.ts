import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: "web",
  // Off under Vitest: the tests mount components on their own, without the framework.
  plugins: [!process.env.VITEST && reactRouter()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
