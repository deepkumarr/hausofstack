import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  try {
    await connectDB();
    console.log('[server] Connected to MongoDB');

    if (env.useInMemoryDb) {
      const { seedAll } = await import('./scripts/seedHelpers.js');
      await seedAll({ quiet: true });
      console.log('[server] Seeded in-memory database automatically');
    }

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`[server] Haus of Stack API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  }
}

start();
