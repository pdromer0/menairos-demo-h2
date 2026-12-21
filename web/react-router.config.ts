import type { Config } from "@react-router/dev/config";

// SPA mode: the build leaves a static site in web/dist/client, with no server of its own.
export default {
  appDirectory: "src",
  buildDirectory: "dist",
  ssr: false,
} satisfies Config;
