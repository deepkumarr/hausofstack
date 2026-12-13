import { connectDB, disconnectDB } from '../config/db.js';
import { seedAll } from './seedHelpers.js';

async function run() {
  try {
    await connectDB();
    await seedAll();
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[seed] Failed:', err);
    process.exit(1);
  }
}

run();
