const mongoose = require('mongoose');
const { logger } = require('./logger');

async function connectMongo(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 10
  });
  logger.info('MongoDB connected');
  return mongoose.connection;
}

async function disconnectMongo() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

module.exports = { connectMongo, disconnectMongo, mongoose };
