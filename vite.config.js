import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vite.dev/config/
// VITE_BASE is set by CI when publishing to a subpath (e.g. GitHub Pages
// under /trimble-intelligent-support/<branch>/). Defaults to "/" for
// local dev and tests so nothing else changes.
export default defineConfig({
  base: process.env.VITE_BASE || "/",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
    },
  },
  optimizeDeps: {
    include: ["@trimble-oss/moduswebcomponents"],
    esbuildOptions: {
      // NodeJS modules compatibility
      platform: "browser",
    },
  },
  resolve: {
    // Handle both ESM and CJS modules
    mainFields: ["browser", "module", "main"],
  },
});
