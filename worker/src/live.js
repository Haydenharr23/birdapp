// 🎮 A player's live room (a Durable Object, one per friend code): the player
// keeps a WebSocket open here while the game is open ("own"), and friends
// connect to watch, race or join (index.js → friends.js handleLive checks who
// may). The room only passes messages along: everything said by one socket goes
// to everyone else in the room (or just to `to`, a friend code), stamped with
// who said it. When someone arrives or leaves, everyone gets the guest list.
// Hibernating WebSockets: an idle room costs nothing.

import { DurableObject } from "cloudflare:workers";

const MAX_MESSAGE = 300000; // (a screen picture is ~10–30 KB)

export class LiveRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.state = ctx;
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket only", { status: 426 });
    let who;
    try { who = JSON.parse(request.headers.get("X-Who") || "{}"); } catch { return new Response("Who?", { status: 400 }); }
    const [client, server] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(server);
    server.serializeAttachment(who);
    this.people();
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, message) {
    if (typeof message !== "string") return this.binary(ws, message);
    if (message.length > MAX_MESSAGE) return;
    let m;
    try { m = JSON.parse(message); } catch { return; }
    if (!m || typeof m !== "object" || typeof m.t !== "string") return;
    const from = ws.deserializeAttachment() || {};
    const out = JSON.stringify({ ...m, from: from.code, fromName: from.name, fromAvatar: from.avatar });
    for (const other of this.state.getWebSockets()) {
      if (other === ws) continue;
      if (m.to && other.deserializeAttachment()?.code !== m.to) continue;
      try { other.send(out); } catch { /* gone */ }
    }
  }

  /**
   * A screen picture, as raw bytes (smaller and quicker than text): byte 0 = 1, byte 1 = flags,
   * bytes 2–7 = who it's for (a friend code, or zeros for everyone), then the JPEG.
   * Passed on with bytes 2–7 changed to who sent it.
   */
  binary(ws, data) {
    if (!(data instanceof ArrayBuffer) || data.byteLength < 9 || data.byteLength > MAX_MESSAGE) return;
    const bytes = new Uint8Array(data.slice(0));
    if (bytes[0] !== 1) return;
    const to = String.fromCharCode(...bytes.slice(2, 8)).replace(/\0/g, "");
    const from = String((ws.deserializeAttachment() || {}).code || "").padEnd(6, "\0").slice(0, 6);
    for (let k = 0; k < 6; k++) bytes[2 + k] = from.charCodeAt(k);
    for (const other of this.state.getWebSockets()) {
      if (other === ws) continue;
      if (to && other.deserializeAttachment()?.code !== to) continue;
      try { other.send(bytes.buffer); } catch { /* gone */ }
    }
  }

  webSocketClose(ws) { this.people(ws); }
  webSocketError(ws) { this.people(ws); }

  /** Tell everyone who's here now ({ code, name, avatar, owner, mode } each). */
  people(leaving = null) {
    const sockets = this.state.getWebSockets().filter((s) => s !== leaving);
    const msg = JSON.stringify({ t: "people", people: sockets.map((s) => s.deserializeAttachment()).filter(Boolean) });
    for (const s of sockets) { try { s.send(msg); } catch { /* gone */ } }
  }
}
