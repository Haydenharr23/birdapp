// Settings → Dev mode: a password box (a real HTML input, so the phone
// keyboard comes up). The right password adds DEV_GRANT ★ to the wallet and
// turns on dev mode until the app is reloaded: double-tap any bird in the
// Aviary to unlock it (secrets too). Cheated birds vanish on reload.
//
// This is a testing convenience, not security: the check lives in the app.

import { DEV_GRANT, isDevPassword } from "../logic/Wallet.js";
import { getWallet, saveWallet, startDevMode } from "./Points.js";

/** Open the password box. onGrant() runs after ★ are added. */
export function openDevMode(onGrant) {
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
    width: "290px", textAlign: "center", color: "#3d3529",
  });
  box.innerHTML = `
    <div style="font-size:22px;font-weight:bold;margin-bottom:6px">🛠 Dev mode</div>
    <div style="font-size:14px;margin-bottom:14px">Enter the password to add ${DEV_GRANT.toLocaleString()} ★<br>and double-tap birds in the Aviary to unlock them<br><span style="font-size:12px;opacity:.7">(those go away when the app reloads)</span>.</div>`;
  const input = document.createElement("input");
  Object.assign(input, { type: "password", placeholder: "Password", autocomplete: "off", autocapitalize: "off", spellcheck: false });
  input.setAttribute("autocorrect", "off");
  Object.assign(input.style, {
    width: "100%", boxSizing: "border-box", fontSize: "18px", padding: "12px", borderRadius: "10px",
    border: "2px solid #3d3529", marginBottom: "10px",
    // the page turns text selection off for the game; inputs need it back to type on iOS
    userSelect: "text", webkitUserSelect: "text",
  });
  const msg = document.createElement("div");
  Object.assign(msg.style, { fontSize: "14px", minHeight: "20px", marginBottom: "10px", fontWeight: "bold" });
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", gap: "10px" });
  const button = (label, primary) => {
    const b = document.createElement("button");
    b.textContent = label;
    Object.assign(b.style, {
      flex: "1", fontSize: "18px", fontWeight: "bold", padding: "13px 0", borderRadius: "12px", border: "2px solid #000",
      background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8",
    });
    return b;
  };
  const cancel = button("Cancel", false);
  const ok = button("Unlock", true);
  row.append(cancel, ok);
  box.append(input, msg, row);
  wrap.append(box);
  document.body.append(wrap);
  setTimeout(() => input.focus(), 50);

  const close = () => wrap.remove();
  const submit = () => {
    if (!isDevPassword(input.value)) {
      msg.style.color = "#c4121a";
      msg.textContent = "Wrong password.";
      input.select();
      return;
    }
    const wallet = getWallet();
    saveWallet({ ...wallet, points: wallet.points + DEV_GRANT }); // a gift, so not counted as "earned"
    startDevMode();
    msg.style.color = "#3f8a3a";
    msg.textContent = `+${DEV_GRANT.toLocaleString()} ★ added! Double-tap birds to unlock.`;
    input.blur();
    onGrant?.();
    setTimeout(close, 1400);
  };
  ok.addEventListener("click", submit);
  cancel.addEventListener("click", close);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") close(); });
  wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
}
