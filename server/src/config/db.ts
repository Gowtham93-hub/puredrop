import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer: { stop: () => Promise<unknown> } | null = null;

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);

  if (env.USE_IN_MEMORY_DB && !env.IS_PRODUCTION) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    memoryServer = mongod;
    const uri = mongod.getUri();
    await mongoose.connect(uri);
    console.log(`[DB] Connected to in-memory MongoDB at ${uri}`);
    return;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('[DB] Connected to MongoDB');
  } catch (err) {
    if (!env.IS_PRODUCTION) {
      console.warn('[DB] Local MongoDB unavailable, falling back to in-memory MongoDB for development...');
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      memoryServer = mongod;
      const uri = mongod.getUri();
      await mongoose.connect(uri);
      console.log(`[DB] Connected to in-memory MongoDB at ${uri}`);
    } else {
      throw err;
    }
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
