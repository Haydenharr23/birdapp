# Falling Feathers: App Store listing

Everything to paste into App Store Connect, plus the checklist for submitting.

---

## App information

| Field | Value |
|---|---|
| Name (30 max) | Falling Feathers |
| Subtitle (30 max) | Bird games with a cockatiel |
| Bundle ID | com.fallingfeathers.game *(set in capacitor.config.json and the Xcode project)* |
| Primary category | Games → Puzzle |
| Secondary category | Games → Casual |
| Price | Free (with in-app purchases) |
| Privacy policy URL | https://birdapp.haydenharr.workers.dev/privacy |
| Support URL | https://birdapp.haydenharr.workers.dev/support |
| Marketing URL | https://birdapp.haydenharr.workers.dev *(AdMob reads app-ads.txt from here)* |

The privacy and support pages are in `public/`. The Cloudflare Worker (`worker/`) serves them, plus AdMob's `app-ads.txt` at its root, so they stay up even if the GitHub repo goes private.

## Promotional text (170 max)

> 12 bird games starring Heather, a real cockatiel, and her flock. Collect every bird, hatch eggs, and find the secrets.

## Keywords (100 max, comma separated, no spaces)

```
cockatiel,parrot,budgie,puzzle,solitaire,logic,match,runner,pet,collect,cute,casual,trivia,daily
```

## Description (4000 max)

```
Heather is a cockatiel. She's real, she's loud, and she's the star of twelve little bird games.

Build a nest before the wind blows it away. Solve a Birddoku. Help Maysilee outrun a giant hand on his way back to Heather. Play hide-and-seek with Espresso around the house. Guess the bird from a spotlight on its head. Deal a round of Birditaire. Every game is made for one hand and a few spare minutes.

THE GAMES
• Nest Building: match feathers, paper, straw and sticks into combos before the wind picks up
• Birddoku: one bird in every row, column and color
• Preening: tuck a bird beside every cage, without anyone bumping wings
• Cage Round Up: flap Heather through the perches and home to her cage
• Seed Rush: swap treats to line up 3 or more for Herbie
• Bubble Bird Pop: aim, bounce and pop fruit for Wednesday
• Retreat: jump and duck through the house, one step ahead of a giant hand
• Flocking: watch the bushes shuffle and point out where the birds went
• Color Flock: a color is called, so get TreeTrunks on the right tiles fast
• House Tour: find Espresso hiding in the dollhouse
• Birdination: name the bird from one feature in the spotlight
• Birditaire: Klondike solitaire with cockatiel photo cards

THE AVIARY
Every win earns stars. Spend them on eggs and hatch new birds: drawn birds, plus real photos of Heather's flock in all kinds of looks. Some birds are rare, some are legendary, and a few are secrets you'll have to figure out how to unlock.

EVERY DAY
Each game has a daily puzzle, one try a day. Finish it (mistakes are fine) for a bird egg.

NO ACCOUNTS
No accounts and never an ad in the middle of a game. Now and then a short ad plays between games, and Supporters never see ads at all. Your birds and stars stay on your phone, and you can back them up with a save code in Settings.

SUPPORT US
If you'd like to chip in, pick any amount from $2.99 to become a Supporter. It unlocks extra maps, background colors, a new card deck, more stars per win, and more.
```

## What's New (first version)

```
Heather's first flight. Have fun!
```

---

## In-app purchases

Supporter is **pay what you want**: the player picks $2.99, $4.99, $9.99 or $19.99 on the Supporter card. Apple only allows fixed prices, so create **four Non-Consumable** in-app purchases, one per amount. Any one of them unlocks Supporter. The product IDs have to match `src/game/ui/Store.js` exactly.

| Reference name | Product ID | Price | Display name | Description (55 max) |
|---|---|---|---|---|
| Supporter $2.99 | com.fallingfeathers.game.supporter3 | $2.99 | Supporter | Extra maps, colors, a card deck and more stars |
| Supporter $4.99 | com.fallingfeathers.game.supporter | $4.99 | Supporter | Extra maps, colors, a card deck and more stars |
| Supporter $9.99 | com.fallingfeathers.game.supporter10 | $9.99 | Supporter | Extra maps, colors, a card deck and more stars |
| Supporter $19.99 | com.fallingfeathers.game.supporter20 | $19.99 | Supporter | Extra maps, colors, a card deck and more stars |
| BIRDSSEED | com.fallingfeathers.game.birdsseed | $3.00 | BIRDSSEED Pack | Grand Birdano, 11 new birds and 12 secrets |

- The amount buttons show Apple's real price (in the player's currency).
- Review notes: "Supporter is pay-what-you-want: all four products unlock the same perks; the player chooses how much to give."
- Review screenshot: `appstore/screenshots/iap-review-support-screen.png`.
- BIRDSSEED is a fifth Non-Consumable, sold in the 🛒 Shop on the title screen (it shows Apple's real price).
- Restore Purchases is the ↺ Restore button on the Support screen (and "Restore purchases" in the 🛒 Shop for BIRDSSEED).

---

## App Privacy (the privacy questionnaire)

The ads come from Google AdMob, so the answer is no longer "Data Not Collected". Answer for Google's SDK (Google's guide: developers.google.com/admob/ios/privacy/data-disclosure):

- Do you or your third-party partners collect data from this app? **Yes**
- Data types to tick:
  - **Identifiers → Device ID** (the advertising identifier)
  - **Location → Coarse Location** (from the IP address)
  - **Usage Data → Product Interaction** and **Advertising Data**
  - **Diagnostics → Crash Data**, **Performance Data**, **Other Diagnostic Data**
- For each one:
  - Purposes: **Third-Party Advertising** and **Analytics** (Device ID and Advertising Data: Third-Party Advertising)
  - Linked to the user's identity? **No**
  - Used for tracking? **Yes** for Device ID, Advertising Data and Product Interaction; **No** for the rest.
- The app asks Apple's "Allow tracking?" question at launch (the text is NSUserTrackingUsageDescription in Info.plist).

## Age rating questionnaire

- **Horror/Fear Themes: Infrequent/Mild.** Losing a game plays Hateful Heather's jumpscare (a scary face and a scream), and a few secrets use a spooky font and pop-ups. Answering honestly here avoids a rejection.
- **Cartoon or Fantasy Violence: Infrequent/Mild** (the turn-based battle against Hateful Heather and Wednesday's witch duel).
- **None** / **No** to everything else (realistic violence, mature themes, gambling, contests, unrestricted web access, user-generated content, messaging).
- **Advertising: Yes** (ads between games, from Google AdMob).

This should come out at **9+**.

- In-app purchases: **Yes**, and App Store Connect fills this in from the purchases above.

## Ads (Google AdMob)

The app shows a full-screen ad between games now and then: never in the first 3 games, then at most every 3 finished games and 3 minutes apart (`src/game/logic/Ads.js`). Supporters never see ads.

The real AdMob ids are in (`src/game/ui/Ads.js`, Info.plist). TestFlight builds still get Google's test ads, so never tap a real ad of your own. How it was set up:
1. Make an account at **admob.google.com**. Add an app: iOS, "Falling Feathers" (link it to the App Store listing once it's live).
2. Copy the **App ID** (`ca-app-pub-…~…`) into `GADApplicationIdentifier` in `ios/App/App/Info.plist`.
3. Make an **Interstitial** ad unit, and put its id (`ca-app-pub-…/…`) in `INTERSTITIAL_ID` in `src/game/ui/Ads.js`.
4. In AdMob, set up the **GDPR consent message** (Privacy & messaging → European regulations) so EU/UK players get Google's consent form.
5. **app-ads.txt** is served by the Worker at https://birdapp.haydenharr.workers.dev/app-ads.txt (publisher pub-2772785582546830). AdMob finds it through the App Store listing's Marketing URL, so that URL must be exactly `https://birdapp.haydenharr.workers.dev`. AdMob checks within about 24 hours.

## Export compliance

The app uses no encryption beyond Apple's own. `ITSAppUsesNonExemptEncryption` is already set to NO in Info.plist, so App Store Connect won't ask.

---

## Screenshots

`appstore/screenshots/` contains 1320 × 2868 PNGs (the 6.9" iPhone size; Apple scales them down for smaller iPhones):

1. 1-title.png: title screen
2. 2-home.png: game picker
3. 3-aviary.png: the Aviary
4. 4-retreat.png: Retreat
5. 5-birdination.png: Birdination
6. 6-nest.png: Nest Building
7. 7-birddoku.png: Birddoku

The app is iPhone-only, so no iPad screenshots are needed.

---

## App Review notes (paste into "Notes")

```
Falling Feathers is a collection of offline bird games. No login is needed.

The Supporter tier (Settings → Support Falling Feathers, or the 💛 button on the home screen) is a one-time non-consumable purchase. It unlocks cosmetic extras (maps, background colors, a card deck) and a star bonus. Restore Purchases is the ↺ Restore button on the same screen.

The game has secret birds found by playing. Some are also opened by typing a secret word in Settings → Codes: "twin", "lorikeet", "ginger" and "rock" each start a bonus mini-game. Codes never unlock paid content.
```

---

## Submitting: step by step

Build from the **app-store** branch (it has the privacy manifest and the iPhone settings App Review checks).

1. **Get the branch up to date:** `git checkout app-store`, `git pull`, then `git merge main` to bring in the latest game, then `git push`.
2. **Accept the Xcode license** (one time): `sudo xcodebuild -license accept`.
3. **Join the Apple Developer Program** ($99/year) at developer.apple.com if you haven't.
4. **Build:** `npm run ios`. This builds the App Store version, copies it into the iOS project and opens Xcode.
5. In Xcode: click **App** (blue icon, top left) → target **App** → **Signing & Capabilities** → tick **Automatically manage signing** and choose your **Team**. Click **+ Capability** → **In-App Purchase**.
6. Plug in your iPhone, pick it at the top, press ▶ Run. Check the notch and home bar, the sound, and a sandbox test purchase.
7. In **App Store Connect** (appstoreconnect.apple.com) → Apps → **+** → New App: iOS, name Falling Feathers, bundle ID com.fallingfeathers.game, SKU e.g. `fallingfeathers1`. Fill in everything from this file and create the in-app purchase.
8. Back in Xcode: set the run destination to **Any iOS Device (arm64)**, then **Product → Archive**. When the Organizer opens: **Distribute App → App Store Connect → Upload**.
9. Wait for the build to finish processing (an email arrives, usually 10–30 min). In App Store Connect, open the version, pick the build under **Build**, add the in-app purchase under **In-App Purchases**, then **Add for Review → Submit**.
10. **Every later update:** merge main into app-store, raise the version in Xcode (General → Version, e.g. 1.1; Build 2, 3…), then Archive and upload again.
