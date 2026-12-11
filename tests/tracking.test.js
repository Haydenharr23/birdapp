// App Review 2.1 (Dec 2026): the "Allow tracking?" question must appear before any ad code runs.
// These guard the fix through later merges of main into app-store: if one fails, a merge
// dropped part of it. Keep app-store's side for these files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("tracking: the iPhone app asks natively once it's active", () => {
  const app = read("ios/App/App/App.swift");
  assert.match(app, /import AppTrackingTransparency/);
  assert.match(app, /scenePhase/);
  assert.match(app, /ATTrackingManager\.requestTrackingAuthorization/);
});

test("tracking: Info.plist explains the question (asking without it crashes the app)", () => {
  assert.match(read("ios/App/App/Info.plist"), /<key>NSUserTrackingUsageDescription<\/key>\s*<string>[^<]+<\/string>/);
});

test("tracking: the game waits for the answer before any ad code, and starts ads at launch", () => {
  const ads = read("src/game/ui/Ads.js");
  const start = ads.slice(ads.indexOf("export async function startAds"));
  assert.ok(start.indexOf("await askTracking()") > -1, "startAds awaits askTracking");
  assert.ok(start.indexOf("await askTracking()") < start.indexOf("AdMob.initialize"), "asked before AdMob starts");
  assert.match(ads, /trackingUndecided/);
  assert.match(read("src/main.js"), /^startAds\(\);/m);
});
