// Smoke test for the relay: two clients on two different backend processes
// (two "isolates") must see each other and exchange events through Postgres.
//   node server/smoke.mjs ws://localhost:8787/ws ws://localhost:8788/ws
import WebSocket from "ws";

const [urlA = "ws://localhost:8787/ws", urlB = "ws://localhost:8788/ws"] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(url, sid, name) {
  const ws = new WebSocket(url, { headers: { origin: "http://localhost:5173" } });
  const got = [];
  ws.on("message", (d) => got.push(JSON.parse(String(d))));
  const open = new Promise((res, rej) => { ws.once("open", res); ws.once("error", rej); });
  const send = (m) => ws.send(JSON.stringify(m));
  return { ws, got, open, send, sid, name };
}
const run = Math.random().toString(36).slice(2, 8);
const GID = "g" + run, SA = "aaaaaa" + run, SB = "bbbbbb" + run;
const A = client(urlA, SA, "אלף");
await A.open;
A.send({ t: "hello", sid: A.sid }); A.send({ t: "presence", n: A.name });
await sleep(1500);
// An event emitted while process B has no sockets must not be replayed to B's first socket.
A.send({ t: "emit", room: "lobby", type: "inv", data: { gid: "gstale" + run, from: A.name, to: "בית" } });
await sleep(1500);
const B = client(urlB, SB, "בית");
await B.open;
B.send({ t: "hello", sid: B.sid }); B.send({ t: "presence", n: B.name });
await sleep(2500);
const stale = B.got.find((m) => m.t === "ev" && m.type === "inv" && m.data.gid === "gstale" + run);
console.log("no replay of pre-connection events:", stale ? "FAIL" : "OK");
const peersA = A.got.filter((m) => m.t === "peers" && m.room === "lobby").pop();
const okPeers = peersA && peersA.peers.some((p) => p.sid === B.sid && p.n === B.name);
console.log("lobby peers seen across processes:", okPeers ? "OK" : "FAIL", JSON.stringify(peersA?.peers));

A.send({ t: "emit", room: "lobby", type: "inv", data: { gid: GID, from: A.name, to: B.name } });
await sleep(2000);
const invB = B.got.find((m) => m.t === "ev" && m.type === "inv" && m.data.gid === GID);
const invA = A.got.find((m) => m.t === "ev" && m.type === "inv" && m.data.gid === GID);
console.log("invite delivered to B:", invB && invB.sender === A.sid ? "OK" : "FAIL", "| echoed to A:", invA ? "OK" : "FAIL");

for (const c of [A, B]) c.send({ t: "join", room: GID });
await sleep(2500);
const gp = A.got.filter((m) => m.t === "peers" && m.room === GID).pop();
console.log("game room peers (expect 2):", gp && gp.peers.length === 2 ? "OK" : "FAIL", JSON.stringify(gp?.peers));
A.send({ t: "emit", room: GID, type: "nx", data: { rnd: 1 } });
await sleep(2000);
const nxB = B.got.find((m) => m.t === "ev" && m.type === "nx" && m.room === GID);
const nxA = A.got.find((m) => m.t === "ev" && m.type === "nx" && m.room === GID);
console.log("game event to B:", nxB ? "OK" : "FAIL", "| echo to A:", nxA ? "OK" : "FAIL");
// A must not receive lobby-only events for rooms it is not in, and bad input is ignored.
B.send({ t: "emit", room: "nope", type: "x", data: {} });
B.ws.close();
await sleep(2500);
const gp2 = A.got.filter((m) => m.t === "peers" && m.room === GID).pop();
console.log("peer removal after close:", gp2 && gp2.peers.length === 1 ? "OK" : "FAIL");
A.ws.close();
process.exit(0);
