import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Served from https://ericmhayes.github.io/leveescan-site/ (a subpath).
  // Switch to "/" if you later point a root custom domain (e.g. leveescan.com) at it.
  base: "/leveescan-site/",
  plugins: [react()],
  server: { port: 5173 },
});
