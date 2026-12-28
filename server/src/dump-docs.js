import 'dotenv/config';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initRepo, closeRepo } from './repo.js';
import { router } from './routes.js';
import { buildSpec } from './docs.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'docs', 'openapi.json');

try {
  await initRepo();
  const spec = await buildSpec(router);
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(spec, null, 2), 'utf8');
  console.log(`Спецификация записана: ${OUT}`);
  console.log(`Операций: ${Object.values(spec.paths).reduce((n, p) => n + Object.keys(p).length, 0)}, путей: ${Object.keys(spec.paths).length}`);
  await closeRepo();
} catch (e) {
  console.error('Не удалось собрать документацию:', e.message);
  process.exit(1);
}