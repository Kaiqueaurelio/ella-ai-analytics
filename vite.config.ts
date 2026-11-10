import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const frontendRoot = resolve(projectRoot, "frontend");

export default defineConfig({
  root: frontendRoot,
  plugins: [react()],
  publicDir: resolve(frontendRoot, "public"),
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: resolve(projectRoot, "dist"),
    emptyOutDir: true
  }
});
