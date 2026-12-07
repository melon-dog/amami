import path from "path";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { ViteMinifyPlugin } from "vite-plugin-minify";

const libs = [
  "components",
  "core",
  "crypto",
  "data-polling",
  "multisig",
  "social-auth",
  "state",
  "tezos",
  "tzkt",
  "utils",
  "test-utils",
];

export default defineConfig({
  base: "/",
  root: import.meta.dirname,
  resolve: {
    alias: Object.fromEntries(
      libs.map(lib => [
        `@amami/${lib}`,
        path.resolve(import.meta.dirname, `../libs/${lib}/src/index.ts`),
      ])
    ),
  },
  plugins: [tailwindcss(), react(), babel({ presets: [reactCompilerPreset()] }), ViteMinifyPlugin()],
  build: {
    emptyOutDir: true,
    outDir: path.resolve(import.meta.dirname, "../web-build"),
    rolldownOptions: {
      output: {
        entryFileNames: "assets/[hash].js",
        chunkFileNames: "assets/[hash].js",
        assetFileNames: "assets/[hash][extname]",
      },
    }
  },
  server: {
    port: 3001,
  },
  preview: {
    port: 3001,
  },
});
