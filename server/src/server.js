require('dotenv').config();
const dns = require('dns');
try { dns.setDefaultResultOrder('ipv4first'); } catch {}
const http = require('http');
const { Server } = require('socket.io');
const { createApp } = require('./app');
const { connectDB } = require('./config/db');
const { setupSocket } = require('./socket');

const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0'; // Essential for Google Cloud Run container binding

const startServer = async () => {
  try {
    // 1. Connect Database (MongoDB Atlas with in-memory fallback)
    await connectDB();

    // 2. Initialize HTTP & Socket.IO server
    const server = http.createServer();
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    const io = new Server(server, {
      cors: {
        origin: [
          clientUrl,
          'http://localhost:5173',
          'http://localhost:3000',
          'http://127.0.0.1:5173',
        ],
        methods: ['GET', 'POST', 'PATCH'],
        credentials: true,
      },
    });

    // 3. Configure Express app with Socket.io attached
    const app = createApp(io);
    server.on('request', (req, res) => {
      // Let Engine.IO / Socket.IO handle socket.io polling requests exclusively
      if (req.url && req.url.startsWith('/socket.io/')) {
        return;
      }
      app(req, res);
    });

    // 4. Configure Socket event handlers
    setupSocket(io);

    // 5. Start listening
    server.listen(PORT, HOST, () => {
      console.log(`====================================================`);
      console.log(`🏥 CareFlow AI Backend Server running successfully!`);
      console.log(`📡 URL: http://localhost:${PORT}`);
      console.log(`🌐 Google Cloud Run Host: ${HOST}:${PORT}`);
      console.log(`💻 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`====================================================`);
    });
  } catch (err) {
    console.error('Failed to start CareFlow AI server:', err);
    process.exit(1);
  }
};

startServer();
