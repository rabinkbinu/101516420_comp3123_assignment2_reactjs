const mongoose = require('mongoose');
const config = require('./config/env');
const logger = require('./utils/logger');
const { connectDB } = require('./config/db');
const { ensureUploadDir } = require('./utils/fileStorage');
const app = require('./app');

async function start() {
  try {
    await ensureUploadDir();
    await connectDB(config.mongodbUri);

    const server = app.listen(config.port, () => {
      logger.info('Server started', {
        port: config.port,
        env: config.nodeEnv,
        corsOrigins: config.corsOrigins,
      });
    });

    const shutdown = (signal) => {
      logger.info('Shutting down', { signal });
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error('Server failed to start', { error: err.message });
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { error: reason instanceof Error ? reason.message : String(reason) });
});

start();
