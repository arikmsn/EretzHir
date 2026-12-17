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

// Claude provider: the real Anthropic SDK with a fake fetch, so the request body
// and the structured-output parsing are exercised without a network call or key.
import Anthropic from "@anthropic-ai/sdk";
function fakeAnthropic(text, extra = {}) {
  const sent = [];
  const client = new Anthropic({
    apiKey: "test-key",
    maxRetries: 0,
    fetch: async (url, init) => {
      sent.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({
        id: "msg_test", type: "message", role: "assistant", model: "claude-opus-5-5",
        content: [{ type: "text", text }], stop_reason: "end_turn", stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 10 }, ...extra,
      }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });
  return { client, sent };
}

await t("claude: request shape and parsed verdicts", async () => {
  const { client, sent } = fakeAnthropic(JSON.stringify({ verdicts: [{ ok: true, why: "" }, { ok: false, why: "זה מקצוע, לא בעל חיים" }] }));
  const pool = fakePool();
  const j = createJudge({ anthropicClient: client, pool, log: quiet });
  assert.equal(j.provider, "claude");
  assert.equal(j.model, "claude-opus-5-5");
  const r = await j.judge({ lang: "he", items: [["עיר", "נהלל"], ["חי", "נגר"]] });
  assert.deepEqual(r, { ok: [true, false], why: ["", "זה מקצוע, לא בעל חיים"] });
  const b = sent[0].body;
  assert.equal(b.model, "claude-opus-5-5");
  assert.equal(b.fallbacks, "default");
  assert.equal(b.output_config.effort, "low");
  assert.equal(b.output_config.format.type, "json_schema");
  assert.ok(b.messages[0].content.endsWith('[["עיר","נהלל"],["חי","נגר"]]'));
  assert.equal(b.temperature, undefined);
  assert.equal(pool.rows[1].why, "זה מקצוע, לא בעל חיים");
});
await t("claude: wrong verdict count -> nulls", async () => {
  const { client } = fakeAnthropic(JSON.stringify({ verdicts: [{ ok: true, why: "" }] }));
  const j = createJudge({ anthropicClient: client, pool: fakePool(), log: quiet });
  assert.deepEqual((await j.judge({ lang: "he", items: [["חי", "נמר"], ["חי", "נחש"]] })).ok, [null, null]);
});
await t("claude: refusal -> nulls", async () => {
  const { client } = fakeAnthropic("", { stop_reason: "refusal", stop_details: { type: "refusal", category: null } });
  const j = createJudge({ anthropicClient: client, pool: fakePool(), log: quiet });
  assert.deepEqual((await j.judge({ lang: "he", items: [["חי", "נמר"]] })).ok, [null]);
});
await t("claude: API error -> nulls", async () => {
  const client = new Anthropic({ apiKey: "x", maxRetries: 0, fetch: async () => new Response('{"type":"error","error":{"type":"authentication_error","message":"bad key"}}', { status: 401, headers: { "content-type": "application/json" } }) });
  const j = createJudge({ anthropicClient: client, pool: fakePool(), log: quiet });
  assert.deepEqual((await j.judge({ lang: "he", items: [["חי", "נמר"]] })).ok, [null]);
});
console.log(n + " passed");
