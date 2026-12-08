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
| Privacy policy URL | https://haydenharr23.github.io/birdapp/privacy.html |
| Support URL | https://haydenharr23.github.io/birdapp/support.html |

The privacy and support pages are in `public/`, so they go live when this branch is merged into main.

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
Each game has a daily puzzle. Beat it on your first try for a bird egg.

NO ADS
No ads, no accounts, no tracking. Your birds and stars stay on your phone, and you can back them up with a save code in Settings.

SUPPORT US
If you'd like to chip in, the support tiers unlock extra maps, background colors, a new card deck, more stars per win, and more.
```

## What's New (first version)

```
Heather's first flight. Have fun!
```

---

## In-app purchases

Create two **Non-Consumable** in-app purchases. The product IDs have to match `src/game/ui/Store.js` exactly.

| Reference name | Product ID | Suggested price | Display name | Description (55 max) |
|---|---|---|---|---|
| Supporter | com.fallingfeathers.game.supporter | $2.99 | Supporter | Extra maps, colors, a card deck and more stars |
| Any Bird | com.fallingfeathers.game.anybird | $9.99 | Any Bird | Play any of your birds in any game |
| BIRDSSEED | com.fallingfeathers.game.birdsseed | $3.00 | BIRDSSEED Pack | Grand Birdano, 11 new birds and 12 secrets |

- Any Bird includes everything in Supporter, so buying it unlocks both.
- The game shows Apple's real price on each card, so you can pick any price in App Store Connect.
- Review screenshot for each purchase: `appstore/screenshots/iap-review-support-screen.png`.
- Restore Purchases is the ↺ Restore button on the Support screen (and "Restore purchases" in the 🛒 Shop for BIRDSSEED).


---

## App Privacy (the privacy questionnaire)

- Do you or your third-party partners collect data from this app? **No**
- Result: **Data Not Collected**

## Age rating questionnaire

Answer **None** or **No** to everything (violence, horror, mature themes, gambling, contests, unrestricted web access, user-generated content, messaging, advertising). This gives a **4+** rating.

- In-app purchases: **Yes**, and App Store Connect fills this in from the purchases above.

## Export compliance

The app uses no encryption beyond Apple's own. `ITSAppUsesNonExemptEncryption` is already set to NO in Info.plist, so App Store Connect won't ask.

---

## Screenshots

`appstore/screenshots/` contains 1290 × 2796 PNGs (accepted for the 6.9" iPhone size, and Apple scales them down for smaller iPhones):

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

Support tiers (Settings → Support Falling Feathers, or the 💛 button on the home screen) are one-time non-consumable purchases. They unlock cosmetic extras (maps, background colors, a card deck) and a star bonus. Restore Purchases is the ↺ Restore button on the same screen.
```

---

## Submitting: step by step

1. **Accept the Xcode license** (one time): in Terminal, run `sudo xcodebuild -license accept`.
2. **Join the Apple Developer Program** ($99/year) at developer.apple.com if you haven't.
3. **Build:** `npm run ios`. This builds the App Store version, copies it into the iOS project and opens Xcode.
4. In Xcode: click **App** → **Signing & Capabilities** → choose your Team. Then add the **In-App Purchase** capability.
5. Run it on your iPhone. Check the notch and home bar, the sound, and a sandbox test purchase.
6. In App Store Connect: create the app (same bundle ID) and the two in-app purchases. Paste everything from this file.
7. In Xcode: **Product → Archive → Distribute App → App Store Connect**.
8. Submit the build for review, with the in-app purchases attached to it.
