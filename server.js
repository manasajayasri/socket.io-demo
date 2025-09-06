const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get('/', (req, res) => res.sendFile(__dirname + '/index.html'));

io.on('connection', (socket) => {
  console.log('connected:', socket.id);

  // Join a room (channel)
  socket.on('join-room', async (room) => {
    room = String(room || '').trim();
    if (!room) return;
    await socket.join(room);
    // Notify just this client
    socket.emit('system', `Joined room: ${room}`);
    // Notify others in the room
    socket.to(room).emit('system', `User ${socket.id} joined ${room}`);

    // Optional: send current member count
    const count = io.sockets.adapter.rooms.get(room)?.size || 0;
    io.to(room).emit('room-count', { room, count });
  });

  // Leave a room
  socket.on('leave-room', async (room) => {
    await socket.leave(room);
    socket.emit('system', `Left room: ${room}`);
    socket.to(room).emit('system', `User ${socket.id} left ${room}`);
    const count = io.sockets.adapter.rooms.get(room)?.size || 0;
    io.to(room).emit('room-count', { room, count });
  });

  // Send a message to a specific room
  socket.on('room-message', ({ room, text }) => {
    if (!room || !text) return;
    io.to(room).emit('chat message', `[${room}] ${text}`);
  });

  // Typing indicator for a room (optional)
  socket.on('typing', (room) => {
    socket.to(room).emit('typing', { user: socket.id });
  });

  socket.on('disconnect', () => {
    console.log('disconnected:', socket.id);
  });
});

server.listen(3000, () => console.log('http://localhost:3000'));
