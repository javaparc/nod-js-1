const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });

const rooms = {}; // roomName -> Set of ws clients

wss.on('connection', ws => {
  ws.on('message', msg => {
    const data = JSON.parse(msg);
    const { type, room, peerId, signal } = data;

import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 10000 }); // Render écoute 10000

const rooms = {}; // roomName → Set(clients)

wss.on("connection", ws => {
  ws.on("message", msg => {
    let data;
    try { data = JSON.parse(msg); }
    catch { return; }

    if (data.type === "join") {
      const room = data.room;
      ws.room = room;
      ws.peerId = data.peerId;

      if (!rooms[room]) rooms[room] = new Set();
      rooms[room].add(ws);

      // informer les autres
      rooms[room].forEach(client => {
        if (client !== ws)
          client.send(JSON.stringify({ type: "new-peer", peerId: data.peerId }));
      });
    }

    // transmettre un signal WebRTC
    if (data.type === "signal") {
      const room = ws.room;
      if (!rooms[room]) return;

      rooms[room].forEach(client => {
        if (client.peerId === data.peerId) {
          client.send(JSON.stringify({
            type: "signal",
            peerId: ws.peerId,
            signal: data.signal
          }));
        }
      });
    }

    // quitter
    if (data.type === "leave") {
      const room = ws.room;
      if (rooms[room]) {
        rooms[room].forEach(client => {
          if (client !== ws)
            client.send(JSON.stringify({ type:"leave", peerId: ws.peerId }));
        });
        rooms[room].delete(ws);
      }
    }
  });

  ws.on("close", () => {
    const room = ws.room;
    if (room && rooms[room]) {
      rooms[room].forEach(client => {
        if (client !== ws)
          client.send(JSON.stringify({ type:"leave", peerId: ws.peerId }));
      });
      rooms[room].delete(ws);
    }
  });
});

console.log("WS server ready on port 10000");
