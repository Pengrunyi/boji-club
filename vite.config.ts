import { defineConfig } from "vite";

export default defineConfig({
  base: "/boji-club/",
  server: { host: "0.0.0.0", port: 47321, strictPort: true },
  preview: { host: "0.0.0.0", port: 47321, strictPort: true },
  build: { target: "es2022", chunkSizeWarningLimit: 1600 },
});
