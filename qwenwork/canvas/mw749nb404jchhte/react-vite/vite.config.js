import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 迁移自单文件工具的基础路径设为相对路径，便于本地/子路径部署。
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
