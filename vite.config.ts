import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: "src/index.ts",
      name: "CeiiAiWidget",
      formats: ["es", "iife"],
      fileName: (format) =>
        format === "es" ? "ceii-ai-widget.js" : "ceii-ai-widget.iife.js"
    },
    sourcemap: true,
    minify: "esbuild",
    target: "es2022"
  }
});
