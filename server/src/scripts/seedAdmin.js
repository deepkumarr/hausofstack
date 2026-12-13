import { connectDB, disconnectDB } from '../config/db.js';
import { ensureAdminUser } from './seedHelpers.js';

async function run() {
  try {
    await connectDB();
    await ensureAdminUser();
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[seed:admin] Failed:', err);
    process.exit(1);
  }
}

run();
