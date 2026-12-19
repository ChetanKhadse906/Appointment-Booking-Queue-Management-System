const mongoose = require('mongoose');
const dns = require('dns');

let memoryServer = null;

// Ensure Node.js prefers IPv4 and can resolve mongodb+srv records even if local ISP DNS blocks SRV lookups
try {
  dns.setDefaultResultOrder('ipv4first');
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Ignore in environments where setting DNS servers is restricted
}

const connectDB = async () => {
  let uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/careflow_ai';

  try {
    if (uri === 'memory') {
      console.log('ℹ️  Explicit memory mode requested. Starting in-memory MongoDB...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri();
      console.log(`✅ In-Memory MongoDB ready at: ${uri}`);
    } else {
      console.log(`🔄 Connecting to MongoDB: ${uri.includes('@') ? 'MongoDB Atlas (Remote Cluster)' : uri}...`);
    }

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });

    console.log(`🚀 MongoDB Connected successfully: ${conn.connection.host}:${conn.connection.port || 27017}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('❌ MongoDB Connection Attempt failed:', err.message);

    // Try local MongoDB if Atlas connection failed
    if (uri.startsWith('mongodb+srv://') || uri.includes('@')) {
      const localUri = 'mongodb://127.0.0.1:27017/careflow_ai';
      console.log(`⚠️ Attempting fallback to local MongoDB instance: ${localUri}...`);
      try {
        const localConn = await mongoose.connect(localUri, { serverSelectionTimeoutMS: 3000 });
        console.log(`🚀 Fallback to local MongoDB connected successfully: ${localConn.connection.host}:${localConn.connection.port}/${localConn.connection.name}`);
        return localConn;
      } catch (localErr) {
        console.log('⚠️ Local MongoDB not reachable:', localErr.message);
      }
    }

    if (!memoryServer) {
      console.log('⚠️ Attempting fallback to in-memory instance...');
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const fallbackUri = memoryServer.getUri();
        const fallbackConn = await mongoose.connect(fallbackUri);
        console.log(`✅ Fallback In-Memory MongoDB Connected at: ${fallbackUri}`);
        return fallbackConn;
      } catch (fallbackErr) {
        console.error('Fatal database initialization failure:', fallbackErr.message);
        throw fallbackErr;
      }
    }
    throw err;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
};

module.exports = { connectDB, disconnectDB };
