import path from "path";
import process from "process";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { loadEnv, type Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { ViteMinifyPlugin } from "vite-plugin-minify";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import sri from "vite-plugin-sri";

/// <reference types="vitest/config" />

const cspPlugin = (): Plugin => ({
  name: "csp",
  transformIndexHtml: {
    order: "pre",
    handler(html, ctx) {
      const csp = ctx.server ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'";

      return html.replace("__CSP__", csp);
    },
  },
});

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

export default ({ mode }: { mode: "development" | "production" | "test" }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd()) };
  const isTest = mode === "test";

  return defineConfig({
    base: "./",
    server: {
      port: 3000,
    },
    resolve: {
      alias: Object.fromEntries(
        libs.map(lib => [`@amami/${lib}`, path.resolve(process.cwd(), `libs/${lib}/src/index.ts`)])
      ),
    },
    plugins: [
      !isTest &&
      nodePolyfills({
        include: ["stream", "util", "crypto", "http", "https"],
        globals: {
          Buffer: true,
        },
      }),
      !isTest && cspPlugin(),
      tailwindcss(),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      !isTest && sri({ algorithm: "sha384" }),
      !isTest && ViteMinifyPlugin(),
    ].filter(Boolean),
    build: {
      outDir: "build",
      chunkSizeWarningLimit: 5 * 1024, // 5MB
      sourcemap: env.DEBUG === "true",
      rolldownOptions: {
        checks: { bundlerTimings: false },
        output: {
          entryFileNames: "assets/[hash].js",
          chunkFileNames: "assets/[hash].js",
          assetFileNames: "assets/[hash][extname]",
        },
      }
    },
    test: {
      globals: true,
      environment: "jsdom",
      testTimeout: 20_000,
      hookTimeout: 20_000,
      clearMocks: true,
      mockReset: true,
      reporters: ["default"],
      alias: {
        "^sanitize-html$": path.resolve(process.cwd(), "test/sanitizeHtmlMock.ts"),
      },
      coverage: {
        enabled: env.COVERAGE === "true",
        provider: "v8",
        reportsDirectory: "coverage",
        reporter: ["json-summary", "text", "lcov"],
        exclude: [
          "**/node_modules/**",
          "**/dist/**",
          "**/testUtils.ts",
          "**/index.ts",
          "**/src/assets/icons/**",
          "**/src/setupTests*",
          "**/test/**",
        ],
        thresholds: {
          branches: 70,
          functions: 70,
          lines: 70,
          statements: 70,
        },
      },
      projects: [
        {
          extends: true,
          test: {
            name: "desktop",
            include: ["src/**/*.test.{ts,tsx}"],
            setupFiles: ["./src/setupTestsGlobal.ts", "./src/setupTests.tsx"],
          },
        },
        {
          extends: true,
          test: {
            name: "components",
            include: ["libs/components/**/*.test.{ts,tsx}"],
            setupFiles: [
              "./libs/components/src/setupPolyfills.ts",
              "./libs/components/src/setupTests.ts",
            ],
          },
        },
        {
          extends: true,
          test: {
            name: "core",
            include: ["libs/core/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/core/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "crypto",
            include: ["libs/crypto/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/crypto/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "data-polling",
            include: ["libs/data-polling/**/*.test.{ts,tsx}"],
            setupFiles: [
              "./libs/data-polling/src/setupPolyfills.ts",
              "./libs/data-polling/src/setupTests.ts",
            ],
          },
        },
        {
          extends: true,
          test: {
            name: "multisig",
            include: ["libs/multisig/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/multisig/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "social-auth",
            include: ["libs/social-auth/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/social-auth/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "state",
            include: ["libs/state/**/*.test.{ts,tsx}"],
            setupFiles: [
              "./libs/state/src/setupTests.ts",
              "./libs/state/src/setupTestsAfterEnv.ts",
            ],
          },
        },
        {
          extends: true,
          test: {
            name: "tezos",
            include: ["libs/tezos/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/tezos/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "tzkt",
            include: ["libs/tzkt/**/*.test.{ts,tsx}"],
            setupFiles: ["./libs/tzkt/src/setupTests.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "utils",
            include: ["libs/utils/**/*.test.{ts,tsx}"],
            environment: "node",
          },
        },
        {
          extends: true,
          test: {
            name: "test-utils",
            include: ["libs/test-utils/**/*.test.{ts,tsx}"],
            environment: "node",
          },
        },
      ],
    },
  });
};
