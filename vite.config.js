import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vite.dev/config/
export default defineConfig({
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
      reporter: ["text", "json", "html", "cobertura"],
    },
  },
  optimizeDeps: {
    include: ["@trimble-oss/moduswebcomponents", "pdfmake/build/pdfmake"],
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
