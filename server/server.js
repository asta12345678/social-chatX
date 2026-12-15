require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
const Message = require('./models/Message');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/messages', require('./routes/messages'));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const online = new Map();

io.on('connection', (socket) => {
  socket.on('join', (userId) => {
    online.set(userId, socket.id);
    io.emit('onlineUsers', Array.from(online.keys()));
  });

  socket.on('sendMessage', async ({ sender, receiver, text }) => {
    const msg = await Message.create({ sender, receiver, text });
    const receiverSocket = online.get(receiver);
    if (receiverSocket) io.to(receiverSocket).emit('newMessage', msg);
    socket.emit('newMessage', msg);
  });

  socket.on('typing', ({ sender, receiver }) => {
    const receiverSocket = online.get(receiver);
    if (receiverSocket) io.to(receiverSocket).emit('typing', sender);
  });

  socket.on('disconnect', () => {
    for (const [userId, id] of online.entries()) {
      if (id === socket.id) online.delete(userId);
    }
    io.emit('onlineUsers', Array.from(online.keys()));
  });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    server.listen(process.env.PORT, () =>
      console.log('Server running on port ' + process.env.PORT)
    );
  })
  .catch((err) => console.log(err));