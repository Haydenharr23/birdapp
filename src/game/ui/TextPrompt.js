// A small typing box over the game (Phaser has no text fields), styled like
// the 🔑 Codes box. askText({ title, message, value, placeholder, maxLength, ok })
// resolves with what was typed, or null if it was closed. `check(text)` can
// return an error message to show instead of closing.

export function askText({ title, message = "", value = "", placeholder = "", maxLength = 40, ok = "OK", check = null, upper = false } = {}) {
  return new Promise((resolve) => {
    document.getElementById("text-prompt")?.remove();
    const wrap = document.createElement("div");
    wrap.id = "text-prompt";
    Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif" });
    const box = document.createElement("div");
    Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "20px 18px 16px", width: "300px", textAlign: "center", color: "#3d3529" });
    const head = document.createElement("div");
    Object.assign(head.style, { fontSize: "21px", fontWeight: "bold", marginBottom: "4px" });
    head.textContent = title;
    const sub = document.createElement("div");
    Object.assign(sub.style, { fontSize: "14px", marginBottom: "12px", lineHeight: "1.35" });
    sub.textContent = message;
    const input = document.createElement("input");
    Object.assign(input, { type: "text", value, placeholder, maxLength, autocomplete: "off", spellcheck: false });
    input.setAttribute("autocorrect", "off");
    input.setAttribute("autocapitalize", upper ? "characters" : "words");
    Object.assign(input.style, { width: "100%", boxSizing: "border-box", fontSize: "18px", padding: "11px", borderRadius: "10px", border: "2px solid #3d3529", userSelect: "text", webkitUserSelect: "text", textTransform: upper ? "uppercase" : "none" });
    const msg = document.createElement("div");
    Object.assign(msg.style, { fontSize: "14px", minHeight: "20px", margin: "8px 0 0", fontWeight: "bold", color: "#b8342a" });
    const done = (result) => { wrap.remove(); resolve(result); };
    const btn = (label, primary) => {
      const b = document.createElement("button");
      b.textContent = label;
      Object.assign(b.style, { flex: "1", fontSize: "17px", fontWeight: "bold", padding: "13px 0", borderRadius: "12px", border: "2px solid #000", background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8" });
      return b;
    };
    const go = () => {
      const text = input.value;
      const error = check?.(text);
      if (error) { msg.textContent = error; return; }
      input.blur();
      done(text);
    };
    const okBtn = btn(ok, true), cancel = btn("Cancel", false);
    okBtn.addEventListener("click", go);
    cancel.addEventListener("click", () => done(null));
    input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") go(); if (e.key === "Escape") done(null); });
    wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) done(null); });
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", gap: "10px", marginTop: "10px" });
    row.append(cancel, okBtn);
    box.append(head, sub, input, msg, row);
    wrap.append(box);
    document.body.append(wrap);
    setTimeout(() => input.focus(), 50);
  });
}
