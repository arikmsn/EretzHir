// Live check of the AI opponent (needs ANTHROPIC_API_KEY). Uses the real judge
// without a cache, and prints usage so the cost per round can be measured.
//   node --env-file=.env.local server/opponent-eval.mjs [letter] [ids...]
import { createJudge, createOpponent } from "./core.js";
const letter = process.argv[2] || "ב";
const ids = process.argv.slice(3).length ? process.argv.slice(3) : ["pixel", "savta", "prof"];
const lang = /[A-Z]/.test(letter) ? "en" : "he";
const key = process.env.ANTHROPIC_API_KEY;
const logs = [];
const log = { error: (...a) => console.log("   !", ...a), log: (...a) => logs.push(a.join(" ")) };
const judge = createJudge({ anthropicKey: key, log });
const opp = createOpponent({ anthropicKey: key, judge, log });
for (let run = 1; run <= 2; run++) {
  const t0 = Date.now();
  const r = await opp.play({ lang, letter, bots: ids });
  console.log(`run ${run}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (!r) { console.log("   null"); continue; }
  for (const b of r.bots) {
    console.log(`  ${b.id}: "${b.line}"`);
    console.log("    " + b.a.map((ws, k) => ws.map((w, x) => w + (b.ok[k][x] === false ? "✗(" + b.why[k][x] + ")" : "")).join("+") || "-").join(" | "));
  }
}
console.log(logs.join("\n"));
