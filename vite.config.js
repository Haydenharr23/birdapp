import { defineConfig } from "vite";

export default defineConfig({
  // Relative paths so the built game also works inside Capacitor (iOS) later.
  base: "./",
  // iOS 15+ (the App Store app's minimum) and current browsers: lets main.js
  // wait for the iPhone app's saved copy before the game starts
  build: { target: ["es2022", "safari15"] },
  server: { host: true }, // lets you open the dev server on your phone over Wi-Fi
});
