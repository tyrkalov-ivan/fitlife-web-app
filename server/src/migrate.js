import 'dotenv/config';
import * as pg from './pg-repo.js';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL не задан. Скопируй server/.env.example в server/.env и укажи строку подключения.');
  process.exit(1);
}

try {
  await pg.init();
  await pg.reseed();
  const s = await pg.status();
  console.log('Схема создана и наполнена:', s.engine, '/', s.database);
  console.table(s.tables);
  await pg.close();
} catch (e) {
  console.error('Ошибка миграции:', e.message);
  process.exit(1);
}