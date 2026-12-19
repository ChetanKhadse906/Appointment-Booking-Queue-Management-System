const { verifyToken } = require('../config/jwt');
const User = require('../models/User');

const setupSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (token) {
        try {
          const decoded = verifyToken(token);
          const user = await User.findById(decoded.id);
          if (user && user.accountStatus === 'active') {
            socket.user = user;
          }
        } catch (tokenErr) {
          // Token error, client can still connect as guest or public tracker
        }
      }
      next();
    } catch (err) {
      next(err);
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket client connected: ${socket.id} (User: ${socket.user ? socket.user.email : 'Guest'})`);

    // Allow user to join their personal room
    if (socket.user) {
      socket.join(`patient:${socket.user._id}`);
      if (['receptionist', 'admin'].includes(socket.user.role)) {
        socket.join('reception');
      }
      if (socket.user.role === 'admin') {
        socket.join('admin');
      }
    }

    // Join doctor queue room
    socket.on('join:doctor', (doctorId) => {
      if (doctorId) {
        socket.join(`doctor:${doctorId}`);
      }
    });

    // Leave doctor queue room
    socket.on('leave:doctor', (doctorId) => {
      if (doctorId) {
        socket.leave(`doctor:${doctorId}`);
      }
    });

    // Join reception room
    socket.on('join:reception', () => {
      socket.join('reception');
    });

    socket.on('disconnect', () => {
      console.log(`❌ Socket client disconnected: ${socket.id}`);
    });
  });
};

module.exports = { setupSocket };
