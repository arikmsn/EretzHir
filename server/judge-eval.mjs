// Live check of the word judge against Neon AI Gateway, to compare models.
// Needs AI Gateway enabled on the Neon account. Does not use the cache.
//   node --env-file=.env.local server/judge-eval.mjs [model ...]
import { createJudge } from "./core.js";

const CASES = [
  ["עיר", "נהלל", true], ["עיר", "קריית שמונה", true], ["חי", "דורבן", true],
  ["צומח", "רקפת", true], ["שם", "ג'ניפר", true], ["מקצוע", "שען", true],
  ["דומם", "מטאטא", true], ["ארץ", "בורקינה פאסו", true],
  ["חי", "נגר", false], ["ארץ", "תל אביב", false], ["עיר", "זזזלנד", false], ["צומח", "שולחן", false],
];
const models = process.argv.slice(2).length ? process.argv.slice(2) : ["gpt-oss-120b", "qwen35-122b-a10b", "glm-5-3", "llama-4-maverick"];
for (const model of models) {
  const j = createJudge({ baseUrl: process.env.NEON_AI_GATEWAY_BASE_URL, token: process.env.NEON_AI_GATEWAY_TOKEN, model, log: { error: (...a) => console.log("   ", ...a) } });
  let right = 0, miss = 0;
  const t0 = Date.now();
  for (let i = 0; i < CASES.length; i += 6) {
    const chunk = CASES.slice(i, i + 6);
    const r = await j.judge({ lang: "he", items: chunk.map(([c, w]) => [c, w]) });
    chunk.forEach(([c, w, want], k) => {
      const got = r.ok[k];
      if (got === null) miss++; else if (got === want) right++;
      else console.log(`   ${model}: ${c}/${w} -> ${got} ${r.why[k] || ""}`);
    });
  }
  console.log(`${model}: ${right}/${CASES.length} right, ${miss} unanswered, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
