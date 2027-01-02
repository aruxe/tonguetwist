/** A socket that rejoins its room by itself until closed. */
export function connect(join, { onMessage, onDown }) {
  let ws;
  let closed = false;
  let tries = 0;
  let timer;
  const open = () => {
    ws = new WebSocket(
      `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws`,
    );
    ws.onopen = () => ws.send(JSON.stringify({ t: "join", ...join() }));
    ws.onmessage = (e) => {
      tries = 0;
      if (!closed) onMessage(JSON.parse(e.data));
    };
    ws.onclose = () => {
      if (closed) return;
      tries++;
      onDown(tries);
      timer = setTimeout(open, Math.min(400 * 2 ** tries, 8000));
    };
  };
  open();
  return {
    send(msg) {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    },
    close() {
      closed = true;
      clearTimeout(timer);
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: "leave" }));
      ws.close();
    },
  };
}
