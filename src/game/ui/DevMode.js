// Settings → Dev mode: a password box (a real HTML input, so the phone
// keyboard comes up). The right password adds DEV_GRANT ★ and turns on dev
// mode until the app is reloaded. Then the box shows the dev commands:
//   • +100,000 ★
//   • Reset ★ to 0
// and in the Aviary: double-tap a bird to unlock it (secrets too), or
// double-tap a tier tab to unlock that whole tier. Cheated birds vanish on reload.
//
// This is a testing convenience, not security: the check lives in the app.

import { DEV_GRANT, isDevPassword } from "../logic/Wallet.js";
import { getWallet, isDevMode, saveWallet, startDevMode } from "./Points.js";

const button = (label, primary) => {
  const b = document.createElement("button");
  b.textContent = label;
  Object.assign(b.style, {
    flex: "1", fontSize: "17px", fontWeight: "bold", padding: "13px 0", borderRadius: "12px", border: "2px solid #000",
    background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8",
  });
  return b;
};
const row = (...items) => {
  const r = document.createElement("div");
  Object.assign(r.style, { display: "flex", gap: "10px", marginTop: "10px" });
  r.append(...items);
  return r;
};

/** Open the dev box (password first, unless dev mode is already on). onChange() runs after ★ change. */
export function openDevMode(onChange) {
  if (document.getElementById("dev-mode")) return;
  const wrap = document.createElement("div");
  wrap.id = "dev-mode";
  Object.assign(wrap.style, {
    position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center",
    background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif",
  });
  const box = document.createElement("div");
  Object.assign(box.style, {
    background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "22px 20px 18px",
    width: "300px", textAlign: "center", color: "#3d3529",
  });
  wrap.append(box);
  document.body.append(wrap);
  const close = () => wrap.remove();
  wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });

  const msg = document.createElement("div");
  Object.assign(msg.style, { fontSize: "14px", minHeight: "20px", margin: "10px 0 0", fontWeight: "bold", color: "#3f8a3a" });

  // ---------- the commands ----------
  const showCommands = () => {
    box.innerHTML = `
      <div style="font-size:22px;font-weight:bold;margin-bottom:6px">🛠 Dev mode</div>
      <div style="font-size:13px;line-height:1.4">In the Aviary, double-tap a bird to unlock it, or a tier tab to unlock that whole tier.<br>
      <span style="opacity:.7">Unlocked birds go away when the app reloads.</span></div>`;
    const add = button(`+${DEV_GRANT.toLocaleString()} ★`, true);
    const reset = button("Reset ★ to 0", false);
    const done = button("Done", false);
    add.addEventListener("click", () => {
      const w = getWallet();
      saveWallet({ ...w, points: w.points + DEV_GRANT }); // a gift, so not counted as "earned"
      msg.textContent = `+${DEV_GRANT.toLocaleString()} ★ added! (${(w.points + DEV_GRANT).toLocaleString()} ★)`;
      onChange?.();
    });
    reset.addEventListener("click", () => {
      saveWallet({ ...getWallet(), points: 0 });
      msg.textContent = "Stars reset to 0 ★.";
      onChange?.();
    });
    done.addEventListener("click", close);
    box.append(row(add, reset), row(done), msg);
  };
  if (isDevMode()) return showCommands();

  // ---------- the password ----------
  box.innerHTML = `
    <div style="font-size:22px;font-weight:bold;margin-bottom:6px">🛠 Dev mode</div>
    <div style="font-size:14px;margin-bottom:14px">Enter the password.</div>`;
  const input = document.createElement("input");
  Object.assign(input, { type: "password", placeholder: "Password", autocomplete: "off", autocapitalize: "off", spellcheck: false });
  input.setAttribute("autocorrect", "off");
  Object.assign(input.style, {
    width: "100%", boxSizing: "border-box", fontSize: "18px", padding: "12px", borderRadius: "10px",
    border: "2px solid #3d3529",
    // the page turns text selection off for the game; inputs need it back to type on iOS
    userSelect: "text", webkitUserSelect: "text",
  });
  const cancel = button("Cancel", false);
  const ok = button("Unlock", true);
  box.append(input, msg, row(cancel, ok));
  setTimeout(() => input.focus(), 50);
  const submit = () => {
    if (!isDevPassword(input.value)) {
      msg.style.color = "#c4121a";
      msg.textContent = "Wrong password.";
      input.select();
      return;
    }
    input.blur();
    startDevMode();
    const w = getWallet();
    saveWallet({ ...w, points: w.points + DEV_GRANT });
    onChange?.();
    showCommands();
    msg.style.color = "#3f8a3a";
    msg.textContent = `+${DEV_GRANT.toLocaleString()} ★ added!`;
  };
  ok.addEventListener("click", submit);
  cancel.addEventListener("click", close);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") close(); });
}
