// Runtime-agnostic core of the Eretz Ir backend.
//
// createRelay(): a presence + broadcast relay over WebSockets. Sockets are
// local to one process (or one Neon Functions isolate), so every event and
// every presence row goes through Postgres, and each process polls Postgres
// and pushes to its own sockets. That is what makes two isolates (or two
// local runners) see the same lobby and the same game.
//
// createJudge(): validates words that are not in the word bank by asking an
// LLM (Claude through the Anthropic API when ANTHROPIC_API_KEY is set,
// otherwise Neon AI Gateway), with a short reason for each rejection.
// Verdicts are cached in ei_words. A word the model could not judge comes
// back as null, and the client then accepts it (the original fallback).

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

const SID_RE = /^[a-z0-9]{6,40}$/;
const ROOM_RE = /^(lobby|g[a-z0-9]{3,12})$/;
const TYPE_RE = /^[a-z]{1,16}$/;
const PRESENCE_TTL_SEC = 35;
const POLL_MS = 800;
const PING_MS = 25000;
const MAX_DATA_BYTES = 8192;

function cleanName(s) {
  return String(s || "").replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e]/g, "").trim().slice(0, 16);
}

export function createRelay({ pool, log = console }) {
  const sockets = new Map(); // sid -> { ws, rooms:Set<string>, fresh:Set<string>, name }
  const seen = new Set();
  const seenQueue = [];
  const lastPeers = new Map(); // room -> JSON of last peer list sent
  let cursor = null; // highest event id delivered, as a string (bigint)
  let floor = 0; // ids at or below this existed before this process started: never deliver them
  let timer = null;
  let polling = false;
  let ticks = 0;
  let pinger = null;

  // Events inserted while this process had no sockets must never be delivered,
  // so the cursor is (re)seeded at the newest id whenever the first socket arrives.
  function reseed() {
    cursor = null; // poll() does nothing until the seed resolves
    return pool
      .query("SELECT coalesce(max(id), 0)::text AS id FROM ei_events")
      .then((r) => { cursor = r.rows[0].id; floor = Number(cursor); })
      .catch((e) => { log.error("[relay seed]", e); cursor = "0"; });
  }
  let seedP = reseed();

  function sendTo(ws, msg) {
    try { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); } catch (e) { /* closing */ }
  }

  function remember(id) {
    if (seen.has(id)) return false;
    seen.add(id); seenQueue.push(id);
    if (seenQueue.length > 4000) seen.delete(seenQueue.shift());
    return true;
  }

  async function poll() {
    if (polling || sockets.size === 0 || cursor === null) return;
    polling = true;
    try {
      ticks++;
      // Events: re-read a small window behind the cursor and dedupe by id, so a
      // row that committed late (lower id, later commit) is not lost.
      const from = String(Math.max(0, Number(cursor) - 200));
      const ev = await pool.query(
        "SELECT id::text, room, type, sender, data FROM ei_events WHERE id > $1 ORDER BY id LIMIT 500", [from]);
      for (const row of ev.rows) {
        if (Number(row.id) > Number(cursor)) cursor = row.id;
        if (Number(row.id) <= floor || !remember(row.id)) continue;
        for (const [, s] of sockets) {
          if (s.rooms.has(row.room)) sendTo(s.ws, { t: "ev", id: row.id, room: row.room, type: row.type, sender: row.sender, data: row.data });
        }
      }
      // Presence: one query for every room a local socket is in.
      const rooms = new Set();
      for (const [, s] of sockets) for (const r of s.rooms) rooms.add(r);
      if (rooms.size) {
        const pr = await pool.query(
          "SELECT room, sid, name FROM ei_presence WHERE room = ANY($1) AND last_seen > now() - ($2 || ' seconds')::interval ORDER BY room, sid",
          [[...rooms], String(PRESENCE_TTL_SEC)]);
        const byRoom = new Map();
        for (const r of rooms) byRoom.set(r, []);
        for (const row of pr.rows) byRoom.get(row.room)?.push({ sid: row.sid, n: row.name });
        for (const [room, peers] of byRoom) {
          const json = JSON.stringify(peers);
          const changed = lastPeers.get(room) !== json;
          lastPeers.set(room, json);
          for (const [, s] of sockets) {
            if (!s.rooms.has(room)) continue;
            if (changed || s.fresh.has(room)) { s.fresh.delete(room); sendTo(s.ws, { t: "peers", room, peers }); }
          }
        }
      }
      if (ticks % 75 === 0) {
        await pool.query("DELETE FROM ei_presence WHERE last_seen < now() - interval '2 minutes'");
        await pool.query("DELETE FROM ei_events WHERE created_at < now() - interval '1 hour'");
      }
    } catch (e) {
      log.error("[relay poll]", e.message || e);
    } finally {
      polling = false;
    }
  }

  function startLoops() {
    if (!timer) { timer = setInterval(poll, POLL_MS); timer.unref?.(); }
    if (!pinger) {
      pinger = setInterval(() => { for (const [, s] of sockets) sendTo(s.ws, { t: "ping" }); }, PING_MS);
      pinger.unref?.();
    }
  }
  function stopLoopsIfIdle() {
    if (sockets.size) return;
    if (timer) { clearInterval(timer); timer = null; }
    if (pinger) { clearInterval(pinger); pinger = null; }
  }

  async function upsertPresence(sid, room, name) {
    await pool.query(
      "INSERT INTO ei_presence (sid, room, name, last_seen) VALUES ($1, $2, $3, now()) ON CONFLICT (sid, room) DO UPDATE SET name = EXCLUDED.name, last_seen = now()",
      [sid, room, name]);
  }

  async function onMessage(ws, state, raw) {
    let m;
    try { m = JSON.parse(String(raw)); } catch (e) { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "hello") {
      if (state.sid || !SID_RE.test(String(m.sid || ""))) return;
      const sid = String(m.sid);
      const old = sockets.get(sid);
      if (old && old.ws !== ws) { try { old.ws.close(); } catch (e) {} }
      state.sid = sid;
      const first = sockets.size === 0;
      const entry = { ws, rooms: new Set(["lobby"]), fresh: new Set(["lobby"]), name: "" };
      sockets.set(sid, entry);
      if (first) seedP = reseed();
      startLoops();
      await seedP;
      await upsertPresence(sid, "lobby", "");
      sendTo(ws, { t: "hello", sid });
      return;
    }
    const entry = state.sid && sockets.get(state.sid);
    if (!entry || entry.ws !== ws) return;
    const sid = state.sid;
    if (m.t === "hb") {
      // Upsert, not update: a late close from a previous connection (another isolate)
      // may have deleted this sid's rows, and the heartbeat must restore them.
      for (const r of entry.rooms) await upsertPresence(sid, r, entry.name);
    } else if (m.t === "presence") {
      entry.name = cleanName(m.n);
      for (const r of entry.rooms) await upsertPresence(sid, r, entry.name);
    } else if (m.t === "join") {
      const room = String(m.room || "");
      if (!ROOM_RE.test(room)) return;
      entry.rooms.add(room); entry.fresh.add(room);
      await upsertPresence(sid, room, entry.name);
    } else if (m.t === "leave") {
      const room = String(m.room || "");
      if (room === "lobby" || !entry.rooms.has(room)) return;
      entry.rooms.delete(room); entry.fresh.delete(room);
      await pool.query("DELETE FROM ei_presence WHERE sid = $1 AND room = $2", [sid, room]);
    } else if (m.t === "emit") {
      const room = String(m.room || ""), type = String(m.type || "");
      if (!entry.rooms.has(room) || !TYPE_RE.test(type)) return;
      const data = m.data && typeof m.data === "object" ? m.data : {};
      const json = JSON.stringify(data);
      if (json.length > MAX_DATA_BYTES) return;
      await pool.query("INSERT INTO ei_events (room, type, sender, data) VALUES ($1, $2, $3, $4::jsonb)", [room, type, sid, json]);
    }
  }

  function attach(ws) {
    const state = { sid: null, chain: Promise.resolve() };
    // Messages from one socket are handled strictly in order, so a "presence"
    // sent right after "hello" cannot race the hello's own presence insert.
    ws.addEventListener("message", (ev) => {
      state.chain = state.chain
        .then(() => onMessage(ws, state, ev.data))
        .catch((e) => log.error("[relay msg]", e.message || e));
    });
    ws.addEventListener("close", () => {
      const entry = state.sid && sockets.get(state.sid);
      if (entry && entry.ws === ws) {
        sockets.delete(state.sid);
        pool.query("DELETE FROM ei_presence WHERE sid = $1", [state.sid]).catch(() => {});
      }
      stopLoopsIfIdle();
    });
    ws.addEventListener("error", () => {});
  }

  return { attach, get size() { return sockets.size; } };
}

// ---------------------------------------------------------------- judge

const CATS = {
  he: ["ארץ", "עיר", "חי", "צומח", "דומם", "שם", "מקצוע", "מאכל", "ספורט", "טלוויזיה"],
  en: ["Country", "City", "Animal", "Plant", "Object", "Name", "Job", "Food", "Sport", "TV"],
};
// What a valid answer is, shared by both providers.
const RULES = {
  he: "אתה שופט במשחק ארץ עיר בעברית. לכל פריט ברשימה (זוג של קטגוריה ומילה) קבע אם המילה היא תשובה אמיתית וסבירה בקטגוריה. היה נדיב: קבל מילים ושמות נדירים או לא מוכרים, שמות פרטיים (גם לועזיים), ערים ויישובים קטנים, צורות רבים, כתיב חלופי וכתיב חסר. דחה רק מילים בדויות, שגיאות שהופכות את המילה ללא מזוהה, או מילים שלא שייכות לקטגוריה. הקטגוריות: ארץ=מדינה, עיר=עיר או יישוב, חי=בעל חיים, צומח=צמח או פרי או ירק או עץ או פרח, דומם=חפץ או דבר דומם, שם=שם פרטי, מקצוע=מקצוע, מאכל=מאכל או מנה או משקה, ספורט=ענף ספורט או קבוצה או ספורטאי מוכר, טלוויזיה=תוכנית או סדרת טלוויזיה, דמות ממנה או מגיש מוכר. ",
  en: "You are the judge in a Categories game (Scattergories). For each item in the list (a pair of category and word) decide whether the word is a real, reasonable answer in that category. Be generous: accept rare or unfamiliar words, first names (including foreign ones), small towns, plurals and alternative spellings. Reject only made-up words, misspellings that make the word unrecognisable, or words that do not belong to the category. Categories: Country, City (or town), Animal, Plant (plant, fruit, vegetable, tree or flower), Object (an inanimate thing), Name (a first name), Job, Food (a food, dish or drink), Sport (a sport, or a well-known team or athlete), TV (a TV show or series, a character from one, or a well-known presenter). ",
};

// Output format for the OpenAI-compatible gateway, which has no schema enforcement.
const GATEWAY_FORMAT = {
  he: "החזר JSON בלבד: מערך באותו אורך ובאותו סדר, ולכל פריט אובייקט {\"ok\":true} או {\"ok\":false,\"why\":\"סיבה קצרה בעברית, עד 6 מילים\"}. דוגמה: [{\"ok\":true},{\"ok\":false,\"why\":\"זה מקצוע, לא בעל חיים\"}]. הפריטים: ",
  en: "Return JSON only: an array in the same order and length, with one object per item, either {\"ok\":true} or {\"ok\":false,\"why\":\"short reason, at most 6 words\"}. Example: [{\"ok\":true},{\"ok\":false,\"why\":\"a job, not an animal\"}]. Items: ",
};

// Output instructions for Claude; the JSON shape itself is enforced by structured outputs.
const CLAUDE_FORMAT = {
  he: "החזר verdict אחד לכל פריט, באותו סדר. כשהמילה נפסלת, כתוב ב-why סיבה קצרה בעברית, עד 6 מילים (למשל \"זה מקצוע, לא בעל חיים\"). כשהיא מתקבלת, השאר את why ריק. הפריטים: ",
  en: "Return one verdict per item, in the same order. When a word is rejected, put a short reason of at most 6 words in why (for example \"a job, not an animal\"). When it is accepted, leave why empty. Items: ",
};

function textOf(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.filter((b) => b && b.type === "text" && typeof b.text === "string").map((b) => b.text).join("");
}

const WHY_MAX = 60;
function cleanWhy(s) {
  return String(s || "").replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e<>]/g, "").replace(/\s+/g, " ").trim().slice(0, WHY_MAX);
}

// Parses the model's reply into [{ ok, why }] of length n, or null.
// Accepts an array of objects or of booleans, optionally inside ``` fences
// or surrounded by prose, and tolerates "]" inside a reason.
export function parseVerdicts(text, n) {
  if (typeof text !== "string") return null;
  const t = text.replace(/```(?:json)?/gi, "");
  const a = t.indexOf("["), b = t.lastIndexOf("]");
  if (a < 0 || b <= a) return null;
  let arr;
  try { arr = JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
  if (!Array.isArray(arr) || arr.length !== n) return null;
  const out = [];
  for (const v of arr) {
    if (typeof v === "boolean") out.push({ ok: v, why: "" });
    else if (v && typeof v === "object" && typeof v.ok === "boolean") out.push({ ok: v.ok, why: v.ok ? "" : cleanWhy(v.why) });
    else return null;
  }
  return out;
}

// Cache key for a word: lower case, single spaces, Hebrew niqqud and geresh variants removed.
export function wordKey(word) {
  return String(word || "").toLowerCase().normalize("NFC").replace(/[\u0591-\u05c7]/g, "").replace(/[\u05f3\u2019']/g, "'").replace(/\s+/g, " ").trim();
}

// Validates and normalizes a judge request body. Returns { lang, items } or null.
export function parseJudgeRequest(body) {
  if (!body || typeof body !== "object") return null;
  const lang = body.lang === "en" ? "en" : body.lang === "he" ? "he" : null;
  if (!lang || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) return null;
  const items = [];
  for (const it of body.items) {
    if (!Array.isArray(it) || it.length !== 2) return null;
    const cat = String(it[0]), word = cleanName(it[1]).slice(0, 30);
    if (!CATS[lang].includes(cat) || !word) return null;
    items.push([cat, word]);
  }
  return { lang, items };
}

export function createJudge({ baseUrl, token, model = "gpt-oss-120b", anthropicKey, claudeModel = "claude-opus-5-5", anthropicClient = null, pool = null, dailyCap = 5000, log = console, fetchImpl = globalThis.fetch } = {}) {
  // Provider: Claude (Anthropic API) when a key or client is given, else Neon AI Gateway.
  const useClaude = !!(anthropicKey || anthropicClient);
  const enabled = useClaude || !!(baseUrl && token);
  const usedModel = useClaude ? claudeModel : model;
  let claudeP = null;
  function claude() {
    if (anthropicClient) return Promise.resolve(anthropicClient);
    if (!claudeP) claudeP = Promise.resolve(new Anthropic({ apiKey: anthropicKey, timeout: 30000, maxRetries: 1 }));
    return claudeP;
  }
  let zodP = null;
  function verdictFormat() {
    if (!zodP) zodP = Promise.resolve(betaZodOutputFormat(z.object({ verdicts: z.array(z.object({ ok: z.boolean(), why: z.string() })) })));
    return zodP;
  }

  async function askClaude(lang, items) {
    try {
      const client = await claude();
      const msg = await client.beta.messages.parse({
        model: claudeModel,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: await verdictFormat() },
        messages: [{ role: "user", content: RULES[lang] + CLAUDE_FORMAT[lang] + JSON.stringify(items) }],
      });
      if (msg.stop_reason === "refusal") { log.error("[judge] claude refused", msg.stop_details?.category || ""); return null; }
      const v = msg.parsed_output?.verdicts;
      if (!Array.isArray(v) || v.length !== items.length) { log.error("[judge] claude reply has", v?.length, "verdicts for", items.length); return null; }
      return v.map((x) => ({ ok: x.ok, why: x.ok ? "" : cleanWhy(x.why) }));
    } catch (e) {
      log.error("[judge] claude", e?.status || "", e?.message || e);
      return null;
    }
  }
  const buckets = new Map(); // ip -> { n, at }

  function allow(ip) {
    const now = Date.now();
    let b = buckets.get(ip);
    if (!b || now - b.at > 60000) { b = { n: 0, at: now }; buckets.set(ip, b); }
    if (buckets.size > 5000) buckets.clear();
    return ++b.n <= 60;
  }

  async function cached(lang, items) {
    const out = items.map(() => null);
    if (!pool) return out;
    try {
      const r = await pool.query(
        "SELECT cat, word, ok, why FROM ei_words WHERE lang = $1 AND (cat, word) IN (SELECT * FROM unnest($2::text[], $3::text[]))",
        [lang, items.map((it) => it[0]), items.map((it) => wordKey(it[1]))]);
      const m = new Map(r.rows.map((row) => [row.cat + "|" + row.word, row]));
      items.forEach((it, i) => { const row = m.get(it[0] + "|" + wordKey(it[1])); if (row) out[i] = { ok: row.ok, why: row.why || "" }; });
    } catch (e) { log.error("[judge cache]", e.message || e); }
    return out;
  }

  async function remember(lang, items, verdicts) {
    if (!pool) return;
    try {
      await pool.query(
        "INSERT INTO ei_words (lang, cat, word, ok, why, model) SELECT $1, * FROM unnest($2::text[], $3::text[], $4::bool[], $5::text[], $6::text[]) ON CONFLICT DO NOTHING",
        [lang, items.map((it) => it[0]), items.map((it) => wordKey(it[1])), verdicts.map((v) => v.ok), verdicts.map((v) => v.why), items.map(() => usedModel)]);
    } catch (e) { log.error("[judge cache]", e.message || e); }
  }

  async function ask(lang, items) {
    if (useClaude) return askClaude(lang, items);
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetchImpl(baseUrl.replace(/\/$/, "") + "/v1/chat/completions", {
        method: "POST",
        signal: ctrl.signal,
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: 2000, // reasoning models spend part of this before answering
          temperature: 0,
          messages: [{ role: "user", content: RULES[lang] + GATEWAY_FORMAT[lang] + JSON.stringify(items) }],
        }),
      });
      if (!res.ok) { log.error("[judge] gateway", res.status, (await res.text()).slice(0, 300)); return null; }
      const data = await res.json();
      const v = parseVerdicts(textOf(data?.choices?.[0]?.message?.content), items.length);
      if (!v) log.error("[judge] unparsable reply");
      return v;
    } catch (e) {
      log.error("[judge]", e.message || e);
      return null;
    } finally {
      clearTimeout(to);
    }
  }

  // Returns { ok: [true|false|null], why: [string] } with one entry per item;
  // null in ok means "not judged" (the client accepts the word).
  async function judge({ lang, items }, ip = "?") {
    const out = await cached(lang, items);
    const miss = [];
    out.forEach((v, i) => { if (!v) miss.push(i); });
    if (miss.length && enabled && allow(ip) && (await takeQuota(pool, "judge", dailyCap, log))) {
      const sub = miss.map((i) => items[i]);
      const v = await ask(lang, sub);
      if (v) {
        miss.forEach((i, j) => { out[i] = v[j]; });
        await remember(lang, sub, v);
      }
    }
    return { ok: out.map((v) => (v ? v.ok : null)), why: out.map((v) => (v ? v.why : "")) };
  }

  return { judge, enabled, provider: useClaude ? "claude" : enabled ? "gateway" : "off", model: usedModel };
}

// Shared CORS policy for the HTTP routes.
export function corsFor(allowed) {
  const list = String(allowed || "").split(",").map((s) => s.trim()).filter(Boolean);
  const any = list.includes("*");
  return {
    isAllowed: (origin) => !origin || any || list.includes(origin),
    headers: (origin) => ({
      "access-control-allow-origin": any ? "*" : (origin || ""),
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "vary": "origin",
    }),
  };
}

// ---------------------------------------------------------------------------
// AI opponents: Claude writes the bots' answers for a round, in character.
//
// The client sends only a language, the round's letter and 1-3 persona ids.
// Personas, levels and styles live here (no free text from the client).
// Every word is checked to start with the letter, then judged with the same
// judge (and cache) as the player's words, so the client can score it.

export const PERSONAS = {
  // The four classic bots (index order matches BOTS in js/game.js).
  danny:    { level: 0, he: ["דני", "ילד נלהב ושמח שמתלהב מכל אות"], en: ["Danny", "an excited, cheerful kid who gets hyped about every letter"] },
  noa:      { level: 1, he: ["נועה", "חברה רגועה ונחמדה, קצת מתבדחת"], en: ["Emma", "a relaxed, friendly player with a light sense of humour"] },
  itay:     { level: 2, he: ["איתי", "שחקן תחרותי ושחצן שבטוח שינצח"], en: ["Ethan", "a cocky, competitive player who is sure he will win"] },
  robotx:   { level: 3, he: ["רובוט-אקס", "רובוט שמדבר כמו מכונה, בפקודות ובאחוזים"], en: ["Robot-X", "a robot that talks like a machine, in commands and percentages"] },
  // AI roulette agents.
  pixel:    { level: 0, he: ["פיקסל", "רובוט תינוק שרק למד לדבר ומתרגש מכל מילה"], en: ["Pixel", "a baby robot who just learned to talk and is thrilled by every word"] },
  glitch:   { level: 0, he: ["גליץ'", "רובוט עם באג שמגמגם ומתקן את עצמו באמצע"], en: ["Glitch", "a buggy robot that stutters and corrects itself mid-sentence"] },
  savta:    { level: 1, he: ["סבתא AI", "סבתא חמה ודואגת ששואלת אם אכלת"], en: ["Granny AI", "a warm, fussing grandma who asks if you have eaten"] },
  captain:  { level: 1, he: ["קפטן קוד", "פיראט ים שמדבר בסלנג של שודדי ים"], en: ["Captain Code", "a sea pirate who talks in pirate slang"] },
  chef:     { level: 2, he: ["שף ביט", "שף דרמטי שמדבר במטאפורות של אוכל"], en: ["Chef Byte", "a dramatic chef who speaks in food metaphors"] },
  sergeant: { level: 2, he: ["סמל מגה", "סמל קשוח שצועק פקודות"], en: ["Sergeant Mega", "a tough drill sergeant who barks orders"] },
  prof:     { level: 3, he: ["פרופ' נוירון", "פרופסור יהיר שמתהדר בידע שלו"], en: ["Prof. Neuron", "a pompous professor who shows off his knowledge"] },
  nova:     { level: 3, he: ["נובה", "בינה מלאכותית רגועה מהעתיד שמדברת על כוכבים"], en: ["Nova", "a calm AI from the future who talks about the stars"] },
  dino:     { level: 0, he: ["דינו", "דינוזאור קטן ונלהב ששואג ומדבר במשפטים קצרים"], en: ["Dino", "a small, excited dinosaur who roars and talks in short sentences"] },
  queen:    { level: 1, he: ["מלכת הדבורים", "מלכה מפונקת שמדברת בלשון רבים ומצפה לכבוד"], en: ["Queen Bee", "a spoiled queen who speaks in the royal we and expects respect"] },
  ninja:    { level: 2, he: ["נינג'ה", "נינג'ה שקט שמדבר מעט, במשפטים קצרים וחדים"], en: ["Ninja", "a silent ninja of few, short, sharp words"] },
  zorg:     { level: 3, he: ["זורג", "חייזר סקרן שחוקר את בני האדם ומדווח על ממצאיו"], en: ["Zorg", "a curious alien who studies humans and reports his findings"] },
};

const LEVEL_HINT = {
  he: [
    "מתחיל: המילה הראשונה והנפוצה ביותר שעולה לראש. לפעמים טועה בתום לב ושם מילה בקטגוריה הלא נכונה.",
    "בינוני: מילים מוכרות ונפוצות, אבל לא תמיד הראשונה שעולה לראש.",
    "קשה: מילים פחות נפוצות, נמנע מהתשובות הכי צפויות.",
    "מאסטר: מילים אמיתיות ונדירות שסביר ששחקנים אחרים לא יכתבו.",
  ],
  en: [
    "beginner: the first, most common word that comes to mind. Sometimes makes an honest mistake and puts a word in the wrong category.",
    "medium: familiar, common words, but not always the first one that comes to mind.",
    "hard: less common words, avoiding the most predictable answers.",
    "master: real but rare words that other players are unlikely to write.",
  ],
};

const LETTERS = {
  he: "אבגדהזחטיכלמנסעפצקרשת".split(""),
  en: "ABCDEFGHIJKLMNOPRSTUVW".split(""),
};

// Chance per category that an agent adds a second answer, by level.
const BONUS_P = [0, 0.1, 0.3, 0.5];

export function parseOpponentRequest(body) {
  if (!body || typeof body !== "object") return null;
  const lang = body.lang === "en" ? "en" : body.lang === "he" ? "he" : null;
  if (!lang || !LETTERS[lang].includes(body.letter)) return null;
  if (!Array.isArray(body.bots) || body.bots.length < 1 || body.bots.length > 3) return null;
  const bots = [];
  for (const id of body.bots) {
    if (typeof id !== "string" || !Object.hasOwn(PERSONAS, id) || bots.includes(id)) return null;
    bots.push(id);
  }
  return { lang, letter: body.letter, bots };
}

function startsWithLetter(word, letter, lang) {
  return lang === "en" ? word.charAt(0).toUpperCase() === letter : word.charAt(0) === letter;
}

function opponentPrompt(lang, letter, bots, nonce) {
  const cats = CATS[lang];
  const who = bots.map((id, i) => {
    const p = PERSONAS[id], [name, style] = p[lang];
    return lang === "he"
      ? `${i + 1}. ${name}: ${style}. רמה: ${LEVEL_HINT.he[p.level]}`
      : `${i + 1}. ${name}: ${style}. Level: ${LEVEL_HINT.en[p.level]}`;
  }).join("\n");
  return lang === "he"
    ? `אתה כותב תשובות במשחק ארץ עיר בשם הדמויות הבאות. האות של הסיבוב: ${letter}. הקטגוריות לפי הסדר: ${cats.join(", ")}.
לכל דמות כתוב ב-answers בדיוק ${cats.length} רשימות, אחת לכל קטגוריה לפי הסדר. בכל רשימה עד 3 מילים שונות שמתאימות לרמה של הדמות, וכל מילה מתחילה באות ${letter}. המשחק יבחר אחת מהן באקראי. אל תמציא מילים: אם אין מילה אמיתית מתאימה, השאר רשימה ריקה. דמויות שונות לא צריכות לכתוב אותן מילים.
בנוסף, לכל דמות כתוב ב-line משפט אחד קצר (עד 12 מילים) בעברית, בסגנון שלה, על האות או על הסיבוב. בלי לפנות לשחקן בשמו, ובלי לכתוב במשפט אף מילה שמתחילה באות ${letter} (חוץ מהאות עצמה), כדי לא לגלות תשובות.
מספר גיוון לסיבוב הזה (השתמש בו כדי לבחור מילים אחרות מבפעם הקודמת): ${nonce}.
הדמויות, באותו סדר שבו תחזיר אותן:
${who}`
    : `You write answers in a Categories (Scattergories) game on behalf of the characters below. The round's letter: ${letter}. The categories, in order: ${cats.join(", ")}.
For each character write exactly ${cats.length} lists in answers, one per category in order. Each list holds up to 3 different words that fit the character's level, each starting with the letter ${letter}; the game picks one at random. Do not invent words: if there is no real word that fits, use an empty list. Different characters should not write the same words.
Also give each character a line: one short sentence (at most 12 words) in English, in their style, about the letter or the round. Do not address the player by name, and do not use any word that starts with the letter ${letter} in the line (except the letter itself), so it gives no answers away.
Variety number for this round (use it to pick different words than last time): ${nonce}.
The characters, in the order you return them:
${who}`;
}

// Daily call cap kept in Postgres, so it holds across isolates. Returns true
// when the call may go ahead. Without a pool (tests) it always allows.
export async function takeQuota(pool, kind, cap, log = console, failOpen = true) {
  if (!pool || !cap) return true;
  try {
    const r = await pool.query(
      "INSERT INTO ei_usage (day, kind, n) VALUES (current_date, $1, 1) ON CONFLICT (day, kind) DO UPDATE SET n = ei_usage.n + 1 RETURNING n",
      [kind]);
    return r.rows[0].n <= cap;
  } catch (e) {
    log.error("[quota]", e.message || e);
    return failOpen;
  }
}

export function createOpponent({ anthropicKey, anthropicClient = null, claudeModel = "claude-opus-5-5", judge, pool = null, dailyCap = 1500, log = console } = {}) {
  const enabled = !!(anthropicKey || anthropicClient);
  const client = anthropicClient || (anthropicKey ? new Anthropic({ apiKey: anthropicKey, timeout: 30000, maxRetries: 1 }) : null);
  const format = betaZodOutputFormat(z.object({ bots: z.array(z.object({ answers: z.array(z.array(z.string())), line: z.string() })) }));
  const buckets = new Map();
  function allow(ip) {
    const now = Date.now();
    let b = buckets.get(ip);
    if (!b || now - b.at > 60000) { b = { n: 0, at: now }; buckets.set(ip, b); }
    if (buckets.size > 5000) buckets.clear();
    return ++b.n <= 12;
  }

  // Returns { bots: [{ id, a: [7], ok: [7], why: [7], line }] } or null.
  async function play({ lang, letter, bots }, ip = "?") {
    if (!enabled || !allow(ip)) return null;
    // Fail closed here: without AI words the bots fall back to the word bank.
    if (!(await takeQuota(pool, "opponent", dailyCap, log, false))) { log.error("[opponent] daily cap reached"); return null; }
    let msg;
    try {
      const nonce = Math.floor(Math.random() * 1e6);
      msg = await client.beta.messages.parse({
        model: claudeModel,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format },
        messages: [{ role: "user", content: opponentPrompt(lang, letter, bots, nonce) }],
      });
    } catch (e) {
      log.error("[opponent] claude", e?.status || "", e?.message || e);
      return null;
    }
    if (msg.stop_reason === "refusal") { log.error("[opponent] refused", msg.stop_details?.category || ""); return null; }
    const got = msg.parsed_output?.bots;
    if (!Array.isArray(got) || got.length !== bots.length) { log.error("[opponent] reply has", got?.length, "bots for", bots.length); return null; }
    const n = CATS[lang].length;
    const out = bots.map((id, i) => {
      const raw = Array.isArray(got[i].answers) ? got[i].answers : [];
      const a = [];
      for (let k = 0; k < n; k++) {
        const opts = (Array.isArray(raw[k]) ? raw[k] : [raw[k]])
          .map((x) => String(x || "").replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e<>]/g, "").trim().slice(0, 30))
          .filter((w) => w && startsWithLetter(w, letter, lang));
        // Pick one option at random; stronger agents sometimes add a second (bonus) answer.
        const pick = [];
        const left = [...new Set(opts)];
        if (left.length) pick.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
        if (left.length && Math.random() < BONUS_P[PERSONAS[id].level]) pick.push(left[Math.floor(Math.random() * left.length)]);
        a.push(pick);
      }
      return { id, a, ok: a.map((ws) => ws.map(() => null)), why: a.map((ws) => ws.map(() => "")), line: String(got[i].line || "").replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e<>]/g, "").trim().slice(0, 90) };
    });
    // Judge every non-empty word once (shared cache with the player's words).
    const items = [], where = [];
    out.forEach((b, i) => b.a.forEach((ws, k) => ws.forEach((w, x) => { items.push([CATS[lang][k], w]); where.push([i, k, x]); })));
    if (items.length && judge) {
      const v = await judge.judge({ lang, items }, ip);
      where.forEach(([i, k, x], j) => { out[i].ok[k][x] = v.ok[j]; out[i].why[k][x] = v.why[j] || ""; });
    }
    const u = msg.usage || {};
    log.log?.(`[opponent] ${bots.join(",")} ${letter} in=${u.input_tokens} out=${u.output_tokens}`);
    return { bots: out };
  }

  return { play, enabled };
}
