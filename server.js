// server.js
// Serveur WebSocket pour WebRTC – présentateur → spectateurs

const WebSocket = require('ws');
const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

const rooms = new Map(); // roomName -> { clients: Set, lastOffer: {} }

wss.on('connection', (ws) => {

  ws.on('message', (msg) => {
    let data;
    try { data = JSON.parse(msg); } catch(e) { return; }

    const { type, room, payload } = data;
    if (!room) return;

    if (!rooms.has(room)) rooms.set(room, { clients: new Set(), lastOffer: null });
    const roomData = rooms.get(room);

    if (type === 'join') {
      ws.room = room;
      roomData.clients.add(ws);

      // si une offre existe déjà, l'envoyer au nouveau spectateur
      if (roomData.lastOffer) {
        ws.send(JSON.stringify({ type: 'offer', payload: roomData.lastOffer }));
      }
      return;
    }

    // gérer offre / answer / ice
    if (type === 'offer') {
      // stocke la dernière offre
      roomData.lastOffer = payload;

      // envoie à tous les spectateurs sauf l'envoyeur
      roomData.clients.forEach(c => {
        if (c !== ws && c.readyState === WebSocket.OPEN) {
          c.send(JSON.stringify({ type: 'offer', payload }));
        }
      });
      return;
    }

    if (type === 'answer' || type === 'ice') {
      roomData.clients.forEach(c => {
        if (c !== ws && c.readyState === WebSocket.OPEN) {
          c.send(JSON.stringify({ type, payload }));
        }
      });
      return;
    }

  });

  ws.on('close', () => {
    const room = ws.room;
    if (!room) return;
    const roomData = rooms.get(room);
    if (!roomData) return;
    roomData.clients.delete(ws);
    if (roomData.clients.size === 0) rooms.delete(room);
  });

});

console.log(`Serveur WebSocket lancé sur le port ${PORT}`);
