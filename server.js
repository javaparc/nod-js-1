// server.js
// Petit serveur WebSocket pour la signalisation WebRTC

const WebSocket = require('ws');
const PORT = process.env.PORT || 8080;

const wss = new WebSocket.Server({ port: PORT });

const rooms = new Map();

wss.on('connection', (ws) => {
  ws.on('message', (message) => {
    let data;
    try { data = JSON.parse(message); } catch (e) { return; }

    const { type, room, payload } = data;
    if (!room) return;

    if (!rooms.has(room)) rooms.set(room, new Set());
    const set = rooms.get(room);

    if (type === 'join') {
      ws.room = room;
      set.add(ws);
      return;
    }

    // envoie aux autres clients dans la room
    set.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ type, payload }));
      }
    });
  });

  ws.on('close', () => {
    const room = ws.room;
    if (!room) return;

    const set = rooms.get(room);
    if (!set) return;

    set.delete(ws);
    if (set.size === 0) rooms.delete(room);
  });
});

console.log("Serveur WebSocket lancé sur le port " + PORT);
