import mongoose from 'mongoose';
import { env } from './env';

let memoryServer: { getUri: () => string; stop: () => Promise<boolean> } | null = null;

export async function connectDB(): Promise<boolean> {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`[Database] Connected successfully to MongoDB at ${env.MONGODB_URI}`);
    return true;
  } catch (error: any) {
    console.warn(`[Database Warning] Could not connect to MongoDB: ${error.message}`);

    if (env.NODE_ENV !== 'production') {
      try {
        console.log('[Database] Starting embedded MongoMemoryServer for local development...');
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const uri = memoryServer.getUri();
        await mongoose.connect(uri);
        console.log(`[Database] Connected to embedded MongoMemoryServer at ${uri}`);
        return true;
      } catch (memErr: any) {
        console.warn(`[Database Warning] Embedded MongoMemoryServer failed: ${memErr.message}`);
      }
    }

    console.warn('[Database Notice] If MongoDB is not running locally, start MongoDB or use Docker Compose.');
    return false;
  }
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
