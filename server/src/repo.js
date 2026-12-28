import * as pg from './pg-repo.js';
import * as json from './json-repo.js';

let impl = json;
let mode = 'json';
let reason = 'DATABASE_URL не задан';

export async function initRepo() {
  if (process.env.DATABASE_URL) {
    try {
      await pg.init();
      impl = pg; mode = 'postgres'; reason = '';
      console.log('Хранилище: PostgreSQL');
      return { mode, reason };
    } catch (e) {
      reason = e.message;
      console.warn('PostgreSQL недоступен (' + e.message + '), включён резервный файловый режим.');
    }
  }
  await json.init();
  impl = json; mode = 'json';
  console.log('Хранилище: JSON-файл (резервный режим)');
  return { mode, reason };
}

export const getMode = () => mode;
export const getReason = () => reason;

export const repo = new Proxy({}, {
  get: (_t, key) => (...args) => {
    const fn = impl[key];
    if (typeof fn !== 'function') throw new Error('Метод хранилища не найден: ' + String(key));
    return fn(...args);
  }
});

export const closeRepo = () => impl.close();