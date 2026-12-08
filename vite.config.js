import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Served from https://ericmhayes.github.io/leveescan-docs/ (a subpath).
  // Switch to "/" if you later point a root custom domain (e.g. leveescan.com) at it.
  base: "/leveescan-docs/",
  plugins: [react()],
  server: { port: 5173 },
});
