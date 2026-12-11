import mongoose from 'mongoose';
import env from './env.js';

const READY_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connects to MongoDB using Mongoose.
 * In development/test, logs connection issues without crashing so health diagnostics remain accessible.
 * In production, exits the process if the initial database connection fails.
 */
export async function connectDB() {
  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    if (env.NODE_ENV === 'production') {
      process.exit(1);
    }
    return null;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

export function getDatabaseStatus() {
  const { readyState, host, name } = mongoose.connection;
  return {
    connected: readyState === 1,
    status: READY_STATE_MAP[readyState] || 'unknown',
    host: host || null,
    name: name || null,
  };
}
