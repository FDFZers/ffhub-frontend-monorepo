import tailwindcss from "@tailwindcss/vite";
import legacy from "@vitejs/plugin-legacy";
import react from "@vitejs/plugin-react";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import TailwindLegacyPlugin from "vite-plugin-tailwind-legacy";
import { defineConfig, lazyPlugins } from "vite-plus";

function gitCommit(): string {
  try {
    return execSync("git rev-parse HEAD", {
      cwd: fileURLToPath(new URL(".", import.meta.url)),
      encoding: "utf8",
    }).trim();
  } catch {
    return "";
  }
}

const frontendCommit = process.env.VITE_COMMIT || gitCommit();

function versionMetaPlugin(commit: string) {
  return {
    name: "ffhub-version-meta",
    transformIndexHtml(html: string) {
      return html.replace("</head>", `<meta name="app-commit" content="${commit}" /></head>`);
    },
  };
}

function randomString(length: number) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default defineConfig({
  build: {
    // js 兼容图书馆的烂电脑
    target: ["es2020", "chrome90", "firefox88"],
  },
  plugins: lazyPlugins(() => [
    react(),
    tailwindcss(),
    versionMetaPlugin(frontendCommit),
    legacy({
      // js 兼容图书馆的烂电脑
      targets: ["Chrome >= 90", "Firefox >= 88"],
    }),
    TailwindLegacyPlugin({
      // css 兼容图书馆的烂电脑
      assetsDir: "dist/assets",
      publicPath: "/assets/",
      outputCSSName: `legacy-${randomString(8)}.css`,
    }),
  ]),
  server: {
    proxy: {
      "/api/student_id": {
        target: "http://localhost:11400",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/student_id/, "/api"),
      },
    },
  },
});
