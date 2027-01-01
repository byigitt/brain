import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  // Served from disk, so one large chunk costs nothing to download.
  build: { target: "esnext", chunkSizeWarningLimit: 5000 },

  // Keep Rust errors visible in `tauri dev`.
  clearScreen: false,
  // Tauri expects a fixed port.
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
  },
});
