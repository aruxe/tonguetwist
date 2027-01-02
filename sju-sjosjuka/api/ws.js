import http from "node:http";
import { WebSocketServer } from "ws";
import { createHub } from "../lib/rooms.js";

const MESSAGES_PER_SECOND = 20;

const hub = createHub();
const server = http.createServer((_req, res) => {
  res.statusCode = 426;
  res.end("WebSocket only");
});
const wss = new WebSocketServer({ server, maxPayload: 2048 });

wss.on("connection", (ws) => {
  const client = hub.connect((msg) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  });
  let budget = MESSAGES_PER_SECOND;
  const refill = setInterval(() => (budget = MESSAGES_PER_SECOND), 1000);
  ws.on("message", (data) => {
    if (--budget < 0) return ws.close(1008, "Too many messages");
    client.message(data.toString());
  });
  ws.on("error", () => ws.terminate());
  ws.on("close", () => {
    clearInterval(refill);
    client.close();
  });
});

export default server;
