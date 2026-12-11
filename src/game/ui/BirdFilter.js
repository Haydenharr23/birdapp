// The Aviary's 🔍 search and 🐦 bird-type filter, shared with a friend's 🐦 Birds list
// (scenes/AviaryScene.js, scenes/FriendsScene.js), so both always filter the same way.

import { PET_BIRDS, TIER_INFO, birdName } from "../logic/Collection.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { MEMBERS } from "../../../BIRDSSEED/PackData.js";
import { CASTLE } from "../../../ONCEUPONASEED/PackData.js";
import { TIMELINES } from "../../../TIMELINES/PackData.js";

/** The kinds that get a full-width row in the 🐦 Type picker (the pet birds go two to a row after them). */
export const KINDS = { all: "All birds", pet: "Pet birds", drawn: "Drawn birds", birdsseed: "BIRDSSEED", castle: "🏰 Once Upon a Seed...", timelines: "🌀 A Tear Through Timelines" };
/** What the 🐦 Type chip says for each choice (a pet bird shows its name). */
export const KIND_CHIP = { all: "🐦 Type", pet: "Pets", drawn: "Drawn", birdsseed: "BIRDSSEED", castle: "🏰 Castle", timelines: "🌀 Timelines", other: "Other" };

export const isDrawn = (item) => !!(item.drawn || item.barn);
export const isOtherBird = (item) => !isDrawn(item) && !PET_BIRDS.includes(item.bird) && !(item.bird in MEMBERS);

/** The bird types you can filter by: all, pets, drawn, each pack you own, each pet bird, other. */
export const kindOptions = () => ["all", "pet", "drawn", ...(ownsPack() ? ["birdsseed"] : []), ...(ownsPack(CASTLE) ? ["castle"] : []), ...(ownsPack(TIMELINES) ? ["timelines"] : []), ...PET_BIRDS, "other"];

/** A type's name in the picker. */
export const kindLabel = (kind) => KINDS[kind] ?? (kind === "other" ? "Other" : birdName(kind) || kind);
/** A type's name on the chip. */
export const kindChip = (kind) => KIND_CHIP[kind] ?? (birdName(kind) || kind);

/** Does a bird belong to the chosen type? */
export function kindMatches(kind, item) {
  if (kind === "all") return true;
  if (kind === "drawn") return isDrawn(item);
  if (kind === "pet") return !isDrawn(item) && PET_BIRDS.includes(item.bird);
  if (kind === "birdsseed") return item.pack === "birdsseed";
  if (kind === "castle") return item.pack === CASTLE;
  if (kind === "timelines") return item.pack === TIMELINES;
  if (kind === "other") return isOtherBird(item);
  return item.bird === kind;
}

/** Tidy what was typed in a search box. */
export const cleanQuery = (q) => String(q ?? "").replace(/\s+/g, " ").trimStart().slice(0, 30);

/** Does a bird match the search? `have`: is it yours (secrets you haven't found never come up). */
export function searchMatches(item, query, have) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return true;
  if (item.tier === "secret" && !have) return false;
  const words = [item.name, item.bird, item.bird && birdName(item.bird), TIER_INFO[item.tier]?.name].filter(Boolean).join(" ").toLowerCase();
  return q.split(" ").every((w) => words.includes(w));
}

const SEARCH_ID = "bird-search";

/**
 * The search box: a real text field over the game (the iPhone keyboard needs one).
 * onChange(text) runs as you type (a moment after you stop); onDone(text) when it closes.
 */
export function openBirdSearch({ value = "", onChange, onDone }) {
  if (typeof document === "undefined" || document.getElementById(SEARCH_ID)) return;
  const wrap = document.createElement("div");
  wrap.id = SEARCH_ID;
  Object.assign(wrap.style, { position: "fixed", left: "0", right: "0", top: "0", zIndex: "10000", display: "flex", justifyContent: "center", padding: "max(12px, env(safe-area-inset-top)) 12px 12px", background: "rgba(0,0,0,0.35)", fontFamily: "system-ui, sans-serif" });
  const box = document.createElement("div");
  Object.assign(box.style, { display: "flex", gap: "8px", width: "100%", maxWidth: "420px" });
  const input = document.createElement("input");
  Object.assign(input, { type: "search", value, placeholder: "Search birds (conure, Herbie, lutino…)", autocomplete: "off", autocapitalize: "off", spellcheck: false, enterKeyHint: "done" });
  input.setAttribute("autocorrect", "off");
  Object.assign(input.style, { flex: "1", minWidth: "0", fontSize: "17px", padding: "11px 12px", borderRadius: "12px", border: "2px solid #000", background: "#fbf8f2", color: "#1d1a14", userSelect: "text", webkitUserSelect: "text" });
  const done = document.createElement("button");
  done.textContent = "Done";
  Object.assign(done.style, { fontSize: "17px", fontWeight: "bold", padding: "0 16px", borderRadius: "12px", border: "2px solid #000", background: "#f2d16b", color: "#1d1a14" });
  let timer = null;
  const finish = () => { clearTimeout(timer); closeBirdSearch(); onDone?.(input.value); };
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => onChange?.(input.value), 140); });
  input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter" || e.key === "Escape") finish(); });
  done.addEventListener("click", finish);
  box.append(input, done);
  wrap.append(box);
  document.body.append(wrap);
  setTimeout(() => input.focus(), 50);
}

/** Take the search box away (leaving the screen, closing a popup). */
export function closeBirdSearch() {
  const wrap = typeof document !== "undefined" && document.getElementById(SEARCH_ID);
  if (!wrap) return;
  wrap.querySelector("input")?.blur();
  wrap.remove();
}
