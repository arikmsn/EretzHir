// Live check of the Claude judge (needs ANTHROPIC_API_KEY). Does not use the cache.
//   node --env-file=.env.local server/judge-eval-claude.mjs [model]
import { createJudge } from "./core.js";
const CASES = [
  ["עיר", "נהלל", true], ["עיר", "קריית שמונה", true], ["חי", "דורבן", true],
  ["צומח", "רקפת", true], ["שם", "ג'ניפר", true], ["מקצוע", "שען", true],
  ["דומם", "מטאטא", true], ["ארץ", "בורקינה פאסו", true],
  ["חי", "נגר", false], ["ארץ", "תל אביב", false], ["עיר", "זזזלנד", false], ["צומח", "שולחן", false],
];
const model = process.argv[2] || process.env.CLAUDE_MODEL || "claude-opus-5-5";
const j = createJudge({ anthropicKey: process.env.ANTHROPIC_API_KEY, claudeModel: model, log: { error: (...a) => console.log("   ", ...a) } });
let right = 0, miss = 0;
const t0 = Date.now();
for (let i = 0; i < CASES.length; i += 6) {
  const chunk = CASES.slice(i, i + 6), t1 = Date.now();
  const r = await j.judge({ lang: "he", items: chunk.map(([c, w]) => [c, w]) });
  console.log(`   batch of ${chunk.length}: ${((Date.now() - t1) / 1000).toFixed(1)}s`);
  chunk.forEach(([c, w, want], k) => {
    const got = r.ok[k];
    console.log(`   ${got === want ? "✓" : got === null ? "?" : "✗"} ${c}/${w} -> ${got}${r.why[k] ? " (" + r.why[k] + ")" : ""}`);
    if (got === null) miss++; else if (got === want) right++;
  });
}
console.log(`${model}: ${right}/${CASES.length} right, ${miss} unanswered, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
