// Which build this is.
//   npm run build        → the website (GitHub Pages)
//   npm run build:ios    → the App Store build (vite --mode appstore), copied into the iOS app
// The App Store build hides Dev mode, switches off the supporter code and
// sells the support tiers as Apple in-app purchases (ui/Store.js).
export const APP_STORE = (import.meta.env?.MODE ?? "") === "appstore";
