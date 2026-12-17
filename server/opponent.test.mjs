// Offline tests for the AI opponent (no network): node server/opponent.test.mjs
import assert from "node:assert/strict";
import { createOpponent, parseOpponentRequest } from "./core.js";
let pass = 0;
const t = async (name, fn) => { await fn(); pass++; };
const quiet = { error() {}, log() {} };
const fake = (reply) => ({ beta: { messages: { parse: async () => reply } } });
const judgeAll = { judge: async ({ items }) => ({ ok: items.map(([, w]) => w !== "בננה"), why: items.map(([, w]) => (w === "בננה" ? "פרי" : "")) }) };

await t("request whitelist", () => {
  assert.deepEqual(parseOpponentRequest({ lang: "he", letter: "ב", bots: ["prof"] }), { lang: "he", letter: "ב", bots: ["prof"] });
  assert.equal(parseOpponentRequest({ lang: "he", letter: "B", bots: ["prof"] }), null);
  assert.equal(parseOpponentRequest({ lang: "he", letter: "ב", bots: ["hacker"] }), null);
  assert.equal(parseOpponentRequest({ lang: "he", letter: "ב", bots: ["prof", "prof"] }), null);
  assert.equal(parseOpponentRequest({ lang: "he", letter: "ב", bots: ["a", "b", "c", "d"] }), null);
  assert.equal(parseOpponentRequest({ lang: "fr", letter: "ב", bots: ["prof"] }), null);
});

await t("cleans words, judges them, caps the line", async () => {
  const o = createOpponent({ anthropicClient: fake({ stop_reason: "end_turn", usage: {}, parsed_output: { bots: [{
    answers: ["ברזיל", "תל אביב", "x".repeat(50), "ב" + "ק".repeat(40), "<b>בית</b>", "", "בננה"],
    line: "<script>alert(1)</script>" + "ש".repeat(100) }] } }), judge: judgeAll, log: quiet });
  const r = await o.play({ lang: "he", letter: "ב", bots: ["pixel"] });
  const b = r.bots[0];
  assert.deepEqual(b.a[0], ["ברזיל"]);
  assert.deepEqual(b.a[1], [], "wrong letter is blanked");
  assert.deepEqual(b.a[2], [], "wrong letter is blanked");
  assert.equal(b.a[3][0].length, 30, "long word is cut to 30");
  assert.ok(!(b.a[4][0] || "").includes("<"), "no markup");
  assert.deepEqual(b.a[5], []);
  assert.equal(b.ok[6][0], false); assert.equal(b.why[6][0], "פרי");
  assert.equal(b.ok[0][0], true); assert.deepEqual(b.ok[5], []);
  assert.ok(!b.line.includes("<") && b.line.length <= 90);
});

await t("bot count mismatch -> null", async () => {
  const o = createOpponent({ anthropicClient: fake({ stop_reason: "end_turn", parsed_output: { bots: [] } }), judge: judgeAll, log: quiet });
  assert.equal(await o.play({ lang: "he", letter: "ב", bots: ["pixel"] }), null);
});

await t("refusal -> null", async () => {
  const o = createOpponent({ anthropicClient: fake({ stop_reason: "refusal", stop_details: {}, parsed_output: null }), judge: judgeAll, log: quiet });
  assert.equal(await o.play({ lang: "he", letter: "ב", bots: ["pixel"] }), null);
});

await t("API error -> null", async () => {
  const o = createOpponent({ anthropicClient: { beta: { messages: { parse: async () => { throw Object.assign(new Error("boom"), { status: 529 }); } } } }, judge: judgeAll, log: quiet });
  assert.equal(await o.play({ lang: "he", letter: "ב", bots: ["pixel"] }), null);
});

await t("no key -> disabled", async () => {
  const o = createOpponent({ judge: judgeAll, log: quiet });
  assert.equal(o.enabled, false);
  assert.equal(await o.play({ lang: "he", letter: "ב", bots: ["pixel"] }), null);
});

await t("picks one of the valid options", async () => {
  const o = createOpponent({ anthropicClient: fake({ stop_reason: "end_turn", parsed_output: { bots: [{ answers: [["ברזיל", "בלגיה", "צרפת"], [], ["x"], [], [], [], []], line: "" }] } }), judge: judgeAll, log: quiet });
  const seen = new Set();
  for (let i = 0; i < 10; i++) seen.add((await o.play({ lang: "he", letter: "ב", bots: ["pixel"] })).bots[0].a[0][0]);
  assert.deepEqual([...seen].sort(), ["בלגיה", "ברזיל"]);
});

await t("daily cap stops calls", async () => {
  let calls = 0;
  const pool = { query: async () => ({ rows: [{ n: 3 }] }) };
  const o = createOpponent({ anthropicClient: { beta: { messages: { parse: async () => { calls++; return {}; } } } }, judge: judgeAll, pool, dailyCap: 2, log: quiet });
  assert.equal(await o.play({ lang: "he", letter: "ב", bots: ["pixel"] }), null);
  assert.equal(calls, 0);
});

await t("English letters are checked case-insensitively", async () => {
  const o = createOpponent({ anthropicClient: fake({ stop_reason: "end_turn", parsed_output: { bots: [{ answers: ["brazil", "Berlin", "Cat", "", "", "", ""], line: "Hi" }] } }), judge: { judge: async ({ items }) => ({ ok: items.map(() => true), why: items.map(() => "") }) }, log: quiet });
  const r = await o.play({ lang: "en", letter: "B", bots: ["nova"] });
  assert.deepEqual(r.bots[0].a.slice(0, 3), [["brazil"], ["Berlin"], []]);
});

console.log(pass + " passed");
