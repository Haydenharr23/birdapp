// Google AdMob ads between games (App Store build, iPhone app only).
//
// On launch: Google's consent form where the law needs one (EU/UK), then
// Apple's "Allow tracking?" question, then an ad is loaded in the background.
// When a finished game's dialog button is pressed, afterGame() counts the game
// and, if one is due (logic/Ads.js), plays the ad before carrying on.
// Supporters never see ads. Without an ad ready, nothing waits.

import { Capacitor } from "@capacitor/core";
import { AdMob, AdmobConsentStatus, InterstitialAdPluginEvents, MaxAdContentRating } from "@capacitor-community/admob";
import { APP_STORE } from "../Release.js";
import { adDue, adShown, countGame } from "../logic/Ads.js";
import { getSettings, setSetting } from "./Settings.js";
import { isSupporter } from "./Supporter.js";

/**
 * The AdMob ad unit for the between-games ad. This is Google's TEST unit:
 * replace it (and GADApplicationIdentifier in ios/App/App/Info.plist) with the
 * real ids from admob.google.com before release.
 */
export const INTERSTITIAL_ID = "ca-app-pub-3940256099942544/4411468910";
const TESTING = INTERSTITIAL_ID.startsWith("ca-app-pub-3940256099942544/");

const adsAvailable = () => APP_STORE && Capacitor.isNativePlatform();
let started = false;
let loaded = false;

async function load() {
  loaded = false;
  try {
    await AdMob.prepareInterstitial({ adId: INTERSTITIAL_ID, isTesting: TESTING });
    loaded = true;
  } catch { /* no ad this time */ }
}

/** At start-up: consent, the tracking question, then load the first ad. */
export async function startAds() {
  if (!adsAvailable() || started || isSupporter()) return;
  started = true;
  try {
    await AdMob.initialize({ maxAdContentRating: MaxAdContentRating.General });
    const consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) await AdMob.showConsentForm();
    const { status } = await AdMob.trackingAuthorizationStatus();
    if (status === "notDetermined") await AdMob.requestTrackingAuthorization();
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
