// Replaces the Claude Artifacts runtime (window.claude) with our own backend:
//  - claude.use("room")  -> WebSocket relay (presence, invitations, game events)
//  - EI.judge(lang,items) -> LLM word judge over HTTP
// The room object keeps the exact interface the game code already uses.
(function () {
  var cfg = window.EI_CONFIG || {};
  var api = String(cfg.api || "").replace(/\/$/, "");
  var wsUrl = api.replace(/^http/, "ws") + "/ws";

  var sid = null;
  try { sid = sessionStorage.getItem("ei_sid"); } catch (e) {}
  if (!sid || !/^[a-z0-9]{6,40}$/.test(sid)) {
    sid = Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
    try { sessionStorage.setItem("ei_sid", sid); } catch (e) {}
  }

  var ws = null, handlers = {}, peerCbs = {}, peers = {}, myPresence = { n: "" };
  var joined = { lobby: true }, backoff = 1000, hbTimer = null;

  function send(m) {
    if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; }
    return false;
  }
  function onMsg(ev) {
    var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (!m || m.t === "ping" || m.t === "hello") return;
    if (m.t === "peers") {
      peers[m.room] = m.peers || [];
      (peerCbs[m.room] || []).forEach(function (cb) { try { cb({ peers: peers[m.room] }); } catch (e) { console.error(e); } });
    } else if (m.t === "ev") {
      var h = handlers[m.room] && handlers[m.room][m.type];
      if (!h) return;
      var msg = { data: m.data, isMe: m.sender === sid };
      h.forEach(function (cb) { try { cb(msg); } catch (e) { console.error(e); } });
    }
  }
  function connect(first) {
    return new Promise(function (resolve) {
      var w, done = false;
      try { w = new WebSocket(wsUrl); } catch (e) { resolve(false); return; }
      var guard = setTimeout(function () { if (!done) { done = true; try { w.close(); } catch (e) {} resolve(false); } }, 5000);
      w.onopen = function () {
        clearTimeout(guard); ws = w; backoff = 1000;
        send({ t: "hello", sid: sid });
        send({ t: "presence", n: String(myPresence.n || "") });
        Object.keys(joined).forEach(function (r) { if (r !== "lobby") send({ t: "join", room: r }); });
        if (!hbTimer) hbTimer = setInterval(function () { send({ t: "hb" }); }, 10000);
        if (!done) { done = true; resolve(true); }
      };
      w.onmessage = onMsg;
      w.onerror = function () {};
      w.onclose = function () {
        clearTimeout(guard);
        if (ws === w) ws = null;
        if (!done) { done = true; resolve(false); return; }
        if (first === "never-reconnect") return;
        setTimeout(function () { connect(); }, backoff);
        backoff = Math.min(backoff * 2, 15000);
      };
    });
  }

  function mkRoom(r) {
    return {
      presence: function (p) {
        myPresence = p || {};
        send({ t: "presence", n: String(myPresence.n || "") });
        return Promise.resolve();
      },
      peers: function () {
        return (peers[r] || []).map(function (p) { return { isMe: p.sid === sid, presence: { n: p.n } }; });
      },
      onPeers: function (cb) { (peerCbs[r] = peerCbs[r] || []).push(cb); },
      on: function (type, cb) { var h = handlers[r] = handlers[r] || {}; (h[type] = h[type] || []).push(cb); },
      emit: function (type, data) {
        return send({ t: "emit", room: r, type: type, data: data || {} }) ? Promise.resolve() : Promise.reject(new Error("offline"));
      },
      join: function (gid) {
        if (!ws) return Promise.reject(new Error("offline"));
        joined[gid] = true; handlers[gid] = {}; peerCbs[gid] = []; peers[gid] = [];
        send({ t: "join", room: gid });
        return Promise.resolve(mkRoom(gid));
      },
      leave: function () {
        if (r === "lobby") return;
        delete joined[r]; delete handlers[r]; delete peerCbs[r]; delete peers[r];
        send({ t: "leave", room: r });
      }
    };
  }

  var roomP = null;
  window.claude = {
    use: function (name) {
      if (name !== "room") return Promise.resolve(null);
      if (!api) return Promise.resolve(null);
      if (!roomP) roomP = connect(true).then(function (ok) { return ok ? mkRoom("lobby") : null; });
      return roomP;
    }
  };

  window.EI = {
    sid: sid,
    // Returns {ok:[true|false|null], why:[string]} (one entry per item) or null when unreachable.
    // An older server answers {ok:[bool]} without why, or {ok:null}.
    // AI opponents for a round: {bots:[{id,a:[7],ok:[7],why:[7],line}]} or null.
    opponent: function (lang, letter, ids) {
      if (!api || !window.fetch) return Promise.resolve(null);
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 30000);
      function once() {
        return fetch(api + "/opponent", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ lang: lang, letter: letter, bots: ids }), signal: ctrl && ctrl.signal
        }).then(function (r) { if (r.status >= 500) throw new Error("http " + r.status); return r.ok ? r.json() : null; });
      }
      return once()
        .catch(function (e) {
          if (ctrl && ctrl.signal.aborted) throw e;
          return new Promise(function (res) { setTimeout(res, 1200); }).then(once);
        })
        .then(function (j) { return j && Array.isArray(j.bots) ? j : null; })
        .catch(function () { return null; })
        .then(function (v) { clearTimeout(t); return v; });
    },
    // One retry after a short pause on a network error or 5xx: Neon can answer
    // a transient 503 while it starts a new function node.
    judge: function (lang, items) {
      if (!api || !window.fetch) return Promise.resolve(null);
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      function once() {
        return fetch(api + "/judge", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ lang: lang, items: items }), signal: ctrl && ctrl.signal
        }).then(function (r) { if (r.status >= 500) throw new Error("http " + r.status); return r.ok ? r.json() : null; });
      }
      return once()
        .catch(function (e) {
          if (ctrl && ctrl.signal.aborted) throw e;
          return new Promise(function (res) { setTimeout(res, 1200); }).then(once);
        })
        .then(function (j) { return j && Array.isArray(j.ok) ? { ok: j.ok, why: Array.isArray(j.why) ? j.why : [] } : null; })
        .catch(function () { return null; })
        .then(function (v) { clearTimeout(t); return v; });
    }
  };
})();
