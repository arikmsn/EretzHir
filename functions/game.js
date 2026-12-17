// Neon Function: WebSocket relay for online play + LLM word judge.
// Deployed with `neon deploy` (see neon.ts). Local equivalent: server/local.js.
import { Hono } from "hono";
import { upgradeWebSocket, attachDatabasePool } from "@neon/functions";
import pg from "pg";
import { createRelay, createJudge, parseJudgeRequest, corsFor, createOpponent, parseOpponentRequest } from "../server/core.js";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
attachDatabasePool(pool);
const relay = createRelay({ pool });
const judge = createJudge({
  baseUrl: process.env.NEON_AI_GATEWAY_BASE_URL,
  token: process.env.NEON_AI_GATEWAY_TOKEN,
  model: process.env.JUDGE_MODEL || undefined,
  anthropicKey: process.env.ANTHROPIC_API_KEY || undefined,
  claudeModel: process.env.CLAUDE_MODEL || undefined,
  pool,
});
const opponent = createOpponent({
  anthropicKey: process.env.ANTHROPIC_API_KEY || undefined,
  claudeModel: process.env.CLAUDE_MODEL || undefined,
  dailyCap: Number(process.env.OPPONENT_DAILY_CAP) || undefined,
  judge,
  pool,
});
const cors = corsFor(process.env.ALLOWED_ORIGINS || "http://localhost:5173");

// The caller's own address: the first entry of x-forwarded-for.
function clientIp(c) {
  const f = c.req.header("x-forwarded-for") || c.req.header("x-real-ip") || "";
  return f.split(",")[0].trim() || "?";
}

const app = new Hono();
app.get("/", (c) => c.json({ ok: true, judge: judge.provider, opponent: opponent.enabled, sockets: relay.size }));
app.options("/judge", (c) => new Response(null, { status: cors.isAllowed(c.req.header("origin")) ? 204 : 403, headers: cors.headers(c.req.header("origin")) }));
app.post("/judge", async (c) => {
  const origin = c.req.header("origin");
  const headers = cors.headers(origin);
  if (!cors.isAllowed(origin)) return c.json({}, 403, headers);
  let parsed = null;
  try { parsed = parseJudgeRequest(await c.req.json()); } catch (e) {}
  if (!parsed) return c.json({ error: "bad request" }, 400, headers);
  const ip = clientIp(c);
  const verdict = await judge.judge(parsed, ip);
  return c.json(verdict, 200, headers);
});

app.options("/opponent", (c) => new Response(null, { status: cors.isAllowed(c.req.header("origin")) ? 204 : 403, headers: cors.headers(c.req.header("origin")) }));
app.post("/opponent", async (c) => {
  const origin = c.req.header("origin");
  const headers = cors.headers(origin);
  if (!cors.isAllowed(origin)) return c.json({}, 403, headers);
  let parsed = null;
  try { parsed = parseOpponentRequest(await c.req.json()); } catch (e) {}
  if (!parsed) return c.json({ error: "bad request" }, 400, headers);
  const ip = clientIp(c);
  const r = await opponent.play(parsed, ip);
  return c.json(r || { bots: null }, 200, headers);
});

const handler = {
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/ws" && request.headers.get("upgrade")?.toLowerCase() === "websocket") {
      if (!cors.isAllowed(request.headers.get("origin"))) return new Response("forbidden", { status: 403 });
      const { socket, response } = upgradeWebSocket(request);
      relay.attach(socket);
      return response; // returned unchanged so the runtime completes the upgrade
    }
    return app.fetch(request);
  },
};
export default handler;
