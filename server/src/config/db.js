import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

function findLocalMongodBinary() {
  if (process.env.MONGOMS_SYSTEM_BINARY && fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY)) {
    return process.env.MONGOMS_SYSTEM_BINARY;
  }

  if (process.platform === 'win32') {
    const baseDir = 'C:\\Program Files\\MongoDB\\Server';
    if (fs.existsSync(baseDir)) {
      const versions = fs.readdirSync(baseDir).sort().reverse();
      for (const ver of versions) {
        const candidate = path.join(baseDir, ver, 'bin', 'mongod.exe');
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  } else {
    for (const candidate of ['/usr/bin/mongod', '/usr/local/bin/mongod', '/opt/homebrew/bin/mongod']) {
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

export async function createMemoryMongoServer() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const systemBinary = findLocalMongodBinary();
  return MongoMemoryServer.create(
    systemBinary ? { binary: { systemBinary } } : undefined
  );
}

export async function connectDB(uriOverride = null) {
  let uri = uriOverride || env.mongodbUri;

  if (!uriOverride && env.useInMemoryDb) {
    memoryServer = await createMemoryMongoServer();
    uri = memoryServer.getUri();
    console.log(`[db] Started isolated MongoDB at ${uri}`);
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
