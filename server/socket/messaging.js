const { Server } = require('socket.io');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function setupMessaging(server) {
  const io = new Server(server, { cors: { origin: '*' } });

  io.on('connection', (socket) => {
    // Odaya katıl
    socket.on('join', (roomId) => {
      socket.join(roomId);
    });

    // Mesaj gönder
    socket.on('message', async (data) => {
      // data: { roomId, text, senderId, sender, createdAt }
      io.to(data.roomId).emit('message', data);
      // (İsteğe bağlı) PostgreSQL'e kaydet
      try {
        await pool.query(
          'INSERT INTO messages (room_id, sender_id, sender, text, created_at) VALUES ($1, $2, $3, $4, NOW())',
          [data.roomId, data.senderId, data.sender, data.text]
        );
      } catch (err) {
        // Hata loglanabilir
      }
    });
  });

  return io;
}

module.exports = setupMessaging; 