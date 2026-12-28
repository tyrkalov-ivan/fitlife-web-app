import express from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { router } from './routes.js';
import { mountDocs } from './docs.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, '..', '..', 'fitlife-react', 'dist');

export function buildApp() {
  const app = express();
  app.disable('x-powered-by');

  /* сжатие текстовых ответов: JSON, HTML, CSS, JS уходят в gzip */
  app.use(compression());
  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  app.use((req, res, next) => {
    const t = Date.now();
    res.on('finish', () => {
      if (!process.env.FITLIFE_QUIET) {
        console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - t} ms)`);
      }
    });
    next();
  });

  /* API не кэшируем: данные живые */
  app.use('/api', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  app.use('/api', router);
  mountDocs(app, router);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Маршрут не найден' }));

  /* собранный клиент: хэшированные ассеты кэшируем надолго, HTML — нет */
  if (existsSync(DIST)) {
    app.use('/assets', express.static(path.join(DIST, 'assets'), { maxAge: '1y', immutable: true }));
    app.use(express.static(DIST, {
      index: false,
      maxAge: 0,
      setHeaders(res, p) { if (p.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache'); }
    }));
    app.get('*', (req, res) => res.sendFile(path.join(DIST, 'index.html')));
  } else {
    app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден. Соберите клиент: npm run build' }));
  }

  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500 && !process.env.FITLIFE_QUIET) console.error(err);
    res.status(status).json({ error: err.message || 'Внутренняя ошибка сервера' });
  });

  return app;
}