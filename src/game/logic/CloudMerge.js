// Merging two copies of a save (ui/CloudSync.js): this device's and the cloud's,
// both changed since the copy they last agreed on (`base`). A three-way merge,
// key by key, so nothing either device earned is lost:
//   - changed on one side only → that side's value;
//   - changed on both: objects merge key by key, lists join (birds from both),
//     and numbers add both changes up (stars, wins, copies, eggs), except
//     bests and levels, which take the higher one.
// With no base (a device that never synced), both sides count as changed.

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** Same value, deeply? */
export function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (isObj(a)) {
    if (!isObj(b)) return false;
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && same(a[k], b[k]));
  }
  return false;
}

// numbers that are a high score or a level: keep the higher, never add
const KEEP_HIGHER = /best|level|streak|version|skinIds|^at$|At$/i;

function mergeNumbers(key, base, local, remote) {
  if (KEEP_HIGHER.test(key) || typeof base !== "number") return Math.max(local, remote);
  return Math.max(0, local + remote - base); // (both devices' changes, added up)
}

function joinLists(base, local, remote) {
  // something in the old copy stays only if neither side removed it; something new stays if either side added it
  const has = (list, v) => list.some((x) => same(x, v));
  const out = [];
  for (const v of [...local, ...remote]) {
    if (has(out, v)) continue;
    const keep = base && has(base, v) ? has(local, v) && has(remote, v) : true;
    if (keep) out.push(v);
  }
  return out;
}

/** merge3(base, local, remote): the merged value (undefined: the key is gone). */
export function merge3(base, local, remote, key = "") {
  if (same(local, remote)) return local;
  if (same(local, base)) return remote;
  if (same(remote, base)) return local;
  if (local === undefined) return remote; // (added on one side only)
  if (remote === undefined) return local;
  if (isObj(local) && isObj(remote)) {
    const out = {};
    for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
      const v = merge3(isObj(base) ? base[k] : undefined, local[k], remote[k], k);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (Array.isArray(local) && Array.isArray(remote)) return joinLists(Array.isArray(base) ? base : null, local, remote);
  if (typeof local === "number" && typeof remote === "number") return mergeNumbers(key, base, local, remote);
  return local; // (both changed something that can't be combined: this device's latest)
}
