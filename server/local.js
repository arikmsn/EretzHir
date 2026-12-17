// Local runner: the same core as the Neon Function, on plain Node + ws.
// Run two of these on different ports against the same database to simulate
// two Neon isolates:  PORT=8787 node --env-file=.env.local server/local.js
import http from "node:http";
import { WebSocketServer } from "ws";
import pg from "pg";
import { createRelay, createJudge, parseJudgeRequest, corsFor, createOpponent, parseOpponentRequest } from "./core.js";

const port = Number(process.env.PORT || 8787);
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
pool.on("error", (e) => console.error("[pool]", e.message));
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

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const h = { "content-type": "application/json", ...cors.headers(origin) };
  if (req.method === "OPTIONS") { res.writeHead(cors.isAllowed(origin) ? 204 : 403, h); return res.end(); }
  if (req.url === "/" && req.method === "GET") { res.writeHead(200, h); return res.end(JSON.stringify({ ok: true, judge: judge.provider, opponent: opponent.enabled, sockets: relay.size })); }
  if (req.url === "/judge" && req.method === "POST") {
    if (!cors.isAllowed(origin)) { res.writeHead(403, h); return res.end("{}"); }
    let body = "";
    for await (const chunk of req) { body += chunk; if (body.length > 8192) { res.writeHead(413, h); return res.end("{}"); } }
    let parsed = null;
    try { parsed = parseJudgeRequest(JSON.parse(body)); } catch (e) {}
    if (!parsed) { res.writeHead(400, h); return res.end(JSON.stringify({ error: "bad request" })); }
    const verdict = await judge.judge(parsed, req.socket.remoteAddress);
    res.writeHead(200, h); return res.end(JSON.stringify(verdict));
  }
  if (req.url === "/opponent" && req.method === "POST") {
    if (!cors.isAllowed(origin)) { res.writeHead(403, h); return res.end("{}"); }
    let body = "";
    for await (const chunk of req) { body += chunk; if (body.length > 4096) { res.writeHead(413, h); return res.end("{}"); } }
    let parsed = null;
    try { parsed = parseOpponentRequest(JSON.parse(body)); } catch (e) {}
    if (!parsed) { res.writeHead(400, h); return res.end(JSON.stringify({ error: "bad request" })); }
    const r = await opponent.play(parsed, req.socket.remoteAddress);
    res.writeHead(200, h); return res.end(JSON.stringify(r || { bots: null }));
  }
  res.writeHead(404, h); res.end("{}");
});

const wss = new WebSocketServer({ server, path: "/ws", verifyClient: ({ origin }) => cors.isAllowed(origin) });
wss.on("connection", (ws) => relay.attach(ws));
server.listen(port, () => console.log(`eretz-ir local backend on http://localhost:${port} (judge: ${judge.provider}${judge.enabled ? " " + judge.model : ", accept-all fallback"})`));
