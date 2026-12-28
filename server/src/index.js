import 'dotenv/config';
import { initRepo, closeRepo, getMode } from './repo.js';
import { buildApp } from './app.js';

const PORT = process.env.PORT || 4000;

initRepo().then(() => {
  const app = buildApp();
  const server = app.listen(PORT, () => {
    console.log(`FitLife API: http://localhost:${PORT}/api`);
    console.log(`Документация: http://localhost:${PORT}/api/docs`);
    console.log(`Режим хранения: ${getMode()}`);
  });
  const stop = async () => { server.close(); await closeRepo().catch(() => {}); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
});