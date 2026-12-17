// Offline tests for the word judge: parser shapes and the judge flow with a
// stubbed gateway and an in-memory cache.  Run: node server/judge.test.mjs
import assert from "node:assert/strict";
import { parseVerdicts, wordKey, createJudge, parseJudgeRequest } from "./core.js";

let n = 0;
const t = (name, fn) => Promise.resolve(fn()).then(() => { n++; console.log("ok  ", name); });

await t("objects", () => assert.deepEqual(parseVerdicts('[{"ok":true},{"ok":false,"why":"זה מקצוע, לא בעל חיים"}]', 2),
  [{ ok: true, why: "" }, { ok: false, why: "זה מקצוע, לא בעל חיים" }]));
await t("booleans", () => assert.deepEqual(parseVerdicts("[true,false]", 2), [{ ok: true, why: "" }, { ok: false, why: "" }]));
await t("fenced + prose", () => assert.equal(parseVerdicts('Sure!\n```json\n[{"ok":true}]\n```', 1)[0].ok, true));
await t("] inside a reason", () => assert.equal(parseVerdicts('[{"ok":false,"why":"not [a] city"}]', 1)[0].why, "not [a] city"));
await t("length mismatch", () => assert.equal(parseVerdicts("[true]", 2), null));
await t("truncated", () => assert.equal(parseVerdicts('[{"ok":true},{"ok":fa', 2), null));
await t("garbage item", () => assert.equal(parseVerdicts('[{"ok":"yes"}]', 1), null));
await t("why capped and stripped", () => {
  const v = parseVerdicts(JSON.stringify([{ ok: false, why: "<b>" + "א".repeat(200) }]), 1)[0];
  assert.ok(v.why.length <= 60 && !v.why.includes("<"));
});
await t("why dropped when ok", () => assert.equal(parseVerdicts('[{"ok":true,"why":"x"}]', 1)[0].why, ""));
await t("wordKey", () => assert.equal(wordKey("  שָׁלוֹם  עולם "), "שלום עולם"));
await t("request rejects unknown category", () => assert.equal(parseJudgeRequest({ lang: "he", items: [["xx", "a"]] }), null));

function fakePool() {
  const rows = [];
  return {
    rows,
    async query(sql, p) {
      if (sql.startsWith("SELECT")) return { rows: rows.filter((r) => r.lang === p[0] && p[1].some((c, i) => c === r.cat && p[2][i] === r.word)) };
      p[1].forEach((cat, i) => rows.push({ lang: p[0], cat, word: p[2][i], ok: p[3][i], why: p[4][i] }));
      return { rows: [] };
    },
  };
}
function fakeGateway(reply, status = 200) {
  const calls = [];
  const f = async (url, init) => {
    calls.push(JSON.parse(init.body));
    return { ok: status === 200, status, text: async () => "err", json: async () => ({ choices: [{ message: { content: reply } }] }) };
  };
  f.calls = calls;
  return f;
}
const quiet = { error() {} };

await t("judge: verdicts, cache, second call hits cache", async () => {
  const pool = fakePool(), gw = fakeGateway('[{"ok":true},{"ok":false,"why":"מילה בדויה"}]');
  const j = createJudge({ baseUrl: "https://gw", token: "x", pool, fetchImpl: gw, log: quiet });
  const items = [["עיר", "נהלל"], ["חי", "נבלבל"]];
  assert.deepEqual(await j.judge({ lang: "he", items }), { ok: [true, false], why: ["", "מילה בדויה"] });
  assert.equal(pool.rows.length, 2);
  assert.deepEqual(await j.judge({ lang: "he", items }), { ok: [true, false], why: ["", "מילה בדויה"] });
  assert.equal(gw.calls.length, 1);
});
await t("judge: only misses go to the model", async () => {
  const pool = fakePool(); pool.rows.push({ lang: "he", cat: "עיר", word: "נהלל", ok: true, why: "" });
  const gw = fakeGateway('[{"ok":false,"why":"זה מקצוע"}]');
  const j = createJudge({ baseUrl: "https://gw", token: "x", pool, fetchImpl: gw, log: quiet });
  const r = await j.judge({ lang: "he", items: [["עיר", "נהלל"], ["חי", "נגר"]] });
  assert.deepEqual(r.ok, [true, false]);
  assert.deepEqual(gw.calls[0].messages[0].content.endsWith('[["חי","נגר"]]'), true);
});
await t("judge: gateway error -> nulls, nothing cached", async () => {
  const pool = fakePool(), gw = fakeGateway("", 403);
  const j = createJudge({ baseUrl: "https://gw", token: "x", pool, fetchImpl: gw, log: quiet });
  assert.deepEqual(await j.judge({ lang: "he", items: [["חי", "נמר"]] }), { ok: [null], why: [""] });
  assert.equal(pool.rows.length, 0);
});
await t("judge: unparsable reply -> nulls", async () => {
  const j = createJudge({ baseUrl: "https://gw", token: "x", pool: fakePool(), fetchImpl: fakeGateway("I think yes"), log: quiet });
  assert.deepEqual((await j.judge({ lang: "he", items: [["חי", "נמר"]] })).ok, [null]);
});
await t("judge: disabled still serves cache", async () => {
  const pool = fakePool(); pool.rows.push({ lang: "he", cat: "חי", word: "נמר", ok: true, why: "" });
  const j = createJudge({ pool, log: quiet });
  assert.deepEqual((await j.judge({ lang: "he", items: [["חי", "נמר"], ["חי", "נחש"]] })).ok, [true, null]);
});
console.log(n + " passed");
