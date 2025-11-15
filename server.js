const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });

const rooms = {}; // roomName -> Set of ws clients

wss.on('connection', ws => {
  ws.on('message', msg => {
    const data = JSON.parse(msg);
    const { type, room, peerId, signal } = data;

    if (type === 'join') {
      ws.room = room;
      ws.peerId = peerId;
      if (!rooms[room]) rooms[room] = new Set();
      rooms[room].add(ws);

      // prévenir les autres participants qu’un nouveau est là
      rooms[room].forEach(client => {
        if (client !== ws) {
          client.send(JSON.stringify({ type: 'new-peer', peerId }));
          // aussi informer le nouveau des pairs existants
          ws.send(JSON.stringify({ type: 'new-peer', peerId: client.peerId }));
        }
      });
    }

    if (type === 'signal') {
      // trouver le destinataire et lui envoyer le signal
      const target = Array.from(rooms[room]).find(c => c.peerId === peerId);
      if (target) target.send(JSON.stringify({ type:'signal', peerId: ws.peerId, signal }));
    }

    if (type === 'leave') {
      if (rooms[room]) rooms[room].delete(ws);
      rooms[room].forEach(client => client.send(JSON.stringify({ type:'leave', peerId: ws.peerId })));
    }
  });

  ws.on('close', () => {
    if (ws.room && rooms[ws.room]) {
      rooms[ws.room].delete(ws);
      rooms[ws.room].forEach(client => client.send(JSON.stringify({ type:'leave', peerId: ws.peerId })));
    }
  });
});

console.log('WebSocket server running on ws://localhost:8080');
