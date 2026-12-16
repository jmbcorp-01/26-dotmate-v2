import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

// 영업용 MVP 모음. 폴더 하나 = MVP 하나 (예: moa-ops/index.html → dotmate.co.kr/mvp/moa-ops/)
// 빌드 결과는 홈페이지 public/mvp/ 로 들어가 사이트 배포와 함께 올라갑니다.
const apps = readdirSync(__dirname, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(resolve(__dirname, d.name, "index.html")))
  .map((d) => d.name);

export default defineConfig({
  base: "/mvp/",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: resolve(__dirname, "../public/mvp"),
    emptyOutDir: true,
    rollupOptions: { input: Object.fromEntries(apps.map((a) => [a, resolve(__dirname, a, "index.html")])) },
  },
});
