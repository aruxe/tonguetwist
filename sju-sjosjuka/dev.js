// Local stand-in for Vercel: serves public/ and the WebSocket function.
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import server from "./api/ws.js";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
server.removeAllListeners("request");
server.on("request", async (req, res) => {
  const path = normalize(new URL(req.url, "http://x").pathname);
  const file = join(import.meta.dirname, "public", path === "/" ? "index.html" : path);
  try {
    const body = await readFile(file);
    res.setHeader("Content-Type", TYPES[extname(file)] ?? "application/octet-stream");
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end("Not found");
  }
});
const port = Number(process.env.PORT ?? 3000);
server.listen(port, () => console.log(`http://localhost:${port}`));
