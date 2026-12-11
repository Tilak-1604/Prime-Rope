import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import app from './app.js';

let server;

async function startServer() {
  await connectDB();

  server = app.listen(env.PORT, () => {
    console.log(
      `Business Hisab API running in ${env.NODE_ENV} mode on http://localhost:${env.PORT} (TZ=${env.TZ})`
    );
  });
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
