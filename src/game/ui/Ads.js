// Google AdMob ads between games (App Store build, iPhone app only).
//
// On launch, once the app is on screen: Apple's "Allow tracking?" question first
// (before any ad code runs), then Google's consent form where the law needs one
// (EU/UK), then an ad is loaded in the background.
// When a finished game's dialog button is pressed, afterGame() counts the game
// and, if one is due (logic/Ads.js), plays the ad before carrying on.
// Supporters never see ads. Without an ad ready, nothing waits.
// TestFlight and Xcode builds get Google's test ads (pickAdUnit).

import { Capacitor } from "@capacitor/core";
import { NativePurchases } from "@capgo/native-purchases";
import { AdMob, AdmobConsentStatus, InterstitialAdPluginEvents, MaxAdContentRating } from "@capacitor-community/admob";
import { APP_STORE } from "../Release.js";
import { adDue, adShown, countGame } from "../logic/Ads.js";
import { getSettings, setSetting } from "./Settings.js";
import { isSupporter } from "./Supporter.js";

/** The AdMob ad unit for the between-games ad (app ID: GADApplicationIdentifier in ios/App/App/Info.plist). */
export const INTERSTITIAL_ID = "ca-app-pub-2772785582546830/3281652220";
/** Google's test unit: shown in TestFlight and Xcode builds, so we never see (or tap) real ads ourselves. */
const TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/4411468910";
let adId = TEST_INTERSTITIAL_ID;

/** Real ads only in the App Store version (Apple says "Production"; TestFlight is "Sandbox"). */
async function pickAdUnit() {
  try {
    const { appTransaction } = await NativePurchases.getAppTransaction();
    adId = appTransaction?.environment === "Sandbox" || appTransaction?.environment === "Xcode" ? TEST_INTERSTITIAL_ID : INTERSTITIAL_ID;
  } catch {
    adId = INTERSTITIAL_ID;
  }
}

const adsAvailable = () => APP_STORE && Capacitor.isNativePlatform();
let started = false;
let loaded = false;

async function load() {
  loaded = false;
  try {
    await AdMob.prepareInterstitial({ adId, isTesting: adId === TEST_INTERSTITIAL_ID });
    loaded = true;
  } catch { /* no ad this time */ }
}

/** Resolves once the app is on screen and active: iOS quietly drops the tracking question if it's asked during launch. */
function whenActive() {
  return new Promise((resolve) => {
    const go = () => setTimeout(resolve, 1000);
    if (document.visibilityState === "visible") return go();
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onShow);
      go();
    };
    document.addEventListener("visibilitychange", onShow);
  });
}

const trackingUndecided = async () => (await AdMob.trackingAuthorizationStatus()).status === "notDetermined";

/**
 * Apple's "Allow tracking?" question, asked first, before anything ads-related starts, and
 * on its own so a failing ad step can never skip it. If iOS still didn't show it (the app
 * wasn't quite active), it's asked again the next time the app comes to the front.
 */
async function askTracking() {
  try {
    await whenActive();
    if (!(await trackingUndecided())) return;
    await AdMob.requestTrackingAuthorization();
    if (!(await trackingUndecided())) return;
    const retry = async () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", retry);
      try {
        await whenActive();
        if (await trackingUndecided()) await AdMob.requestTrackingAuthorization();
      } catch { /* asked as best we can */ }
    };
    document.addEventListener("visibilitychange", retry);
  } catch { /* no tracking question on this device */ }
}

/** At start-up: the tracking question, then Google's consent form where needed, then load the first ad. */
export async function startAds() {
  if (!adsAvailable() || started || isSupporter()) return;
  started = true;
  await askTracking();
  try {
    await pickAdUnit();
    await AdMob.initialize({ maxAdContentRating: MaxAdContentRating.General });
    const consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) await AdMob.showConsentForm();
    await load();
  } catch { /* ads just won't show */ }
}

/** Play the loaded ad; resolves when it's closed (or couldn't show). */
function play() {
  return new Promise((resolve) => {
    const handles = [];
    let timer = null;
    const done = () => { clearTimeout(timer); handles.forEach((h) => h.remove()); resolve(); };
    Promise.all([
      AdMob.addListener(InterstitialAdPluginEvents.Dismissed, done),
      AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, done),
    ]).then((hs) => {
      handles.push(...hs);
      timer = setTimeout(done, 120000); // never leave the game stuck
      AdMob.showInterstitial().catch(done);
    }).catch(done);
  });
}

let playing = false;
/** A finished game is being left: count it and, if an ad is due, play it first. */
export async function afterGame() {
  if (!adsAvailable() || playing) return;
  const state = countGame(getSettings().ads);
  setSetting("ads", state);
  if (isSupporter() || !loaded || !adDue(state, Date.now())) return;
  playing = true;
  try {
    await play();
    setSetting("ads", adShown(getSettings().ads, Date.now()));
  } finally {
    playing = false;
    load();
  }
}
