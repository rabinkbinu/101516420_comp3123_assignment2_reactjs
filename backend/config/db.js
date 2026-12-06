const mongoose = require('mongoose');
const logger = require('../utils/logger');

mongoose.set('strictQuery', true);

/**
 * Connects to MongoDB, retrying a few times so the API can start even if
 * the database container needs a few extra seconds to become ready.
 * The connection string (and any credentials in it) is never logged.
 */
async function connectDB(uri, { retries = 10, delayMs = 3000 } = {}) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      logger.info('MongoDB connected', { db: mongoose.connection.name });
      return mongoose.connection;
    } catch (err) {
      logger.warn('MongoDB connection failed', { attempt, retries, reason: err.message });
      if (attempt === retries) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  return null;
}

const isDbConnected = () => mongoose.connection.readyState === 1;

module.exports = { connectDB, isDbConnected };
