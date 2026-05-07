import { createServer } from 'http';
import app from './app.js';
import { env } from './env.js';
import db from './database.js';
import { initSocket } from '../services/socket.service.js';
import { initWorkers } from '../services/worker.service.js';

/**
 * Main entry point of the application.
 * Initializes the database connection, HTTP server, and Socket.io.
 */
const startServer = async () => {
  try {
    await db.raw('SELECT 1');
    console.log('✅ Database connected');

    // 2. Run migrations to ensure schema is up to date
    await db.migrate.latest();
    console.log('✅ Migrations applied');

    // 3. Create HTTP Server from Express app
    const httpServer = createServer(app);

    // 3. Initialize Socket.io
    initSocket(httpServer);
    console.log('✅ Socket.io initialized');

    // 4. Initialize Workers
    initWorkers();

    // 4. Start listening
    httpServer.listen(env.PORT, () => {
      console.log(`🚀 Server running on http://localhost:${env.PORT} in ${env.NODE_ENV} mode`);
      console.log(`📡 WebSocket enabled`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
