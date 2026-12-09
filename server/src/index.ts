import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { ensureSeededInDev } from './scripts/seedData.js';

async function bootstrap() {
  await connectDatabase();

  // In development with in-memory DB, automatically seed initial products/settings if empty
  if (!env.IS_PRODUCTION) {
    await ensureSeededInDev();
  }

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[PUREDROP Server] Running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[PUREDROP Server] Fatal startup error:', err);
  process.exit(1);
});
