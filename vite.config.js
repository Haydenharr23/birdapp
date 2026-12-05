import { defineConfig } from "vite";

export default defineConfig({
  // Relative paths so the built game also works inside Capacitor (iOS) later.
  base: "./",
  server: { host: true }, // lets you open the dev server on your phone over Wi-Fi
});
