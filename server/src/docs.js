import swaggerUi from 'swagger-ui-express';
import { repo } from './repo.js';

const safe = fn => fn().catch(() => null);

const PARAM_DESC = {
  key: 'Ключ занятия в расписании в формате «День|id», URL-кодированный',
  id: 'Идентификатор записи клиента',
  name: 'Имя таблицы из белого списка'
};

const QUERY_PARAMS = {
  'GET /clients': [
    { name: 'date', in: 'query', schema: { type: 'string', format: 'date', example: '2026-11-19' }, description: 'Дата визита (YYYY-MM-DD)' },
    { name: 'type', in: 'query', schema: { type: 'string', example: 'Йога' }, description: 'Тип занятия' }
  ],
  'GET /schedule': [
    { name: 'day', in: 'query', schema: { type: 'string', example: 'Чт' }, description: 'День недели: Пн…Вс' }
  ],
  'GET /comments': [
    { name: 'name', in: 'query', schema: { type: 'string', example: 'Алексей Морозов' }, description: 'ФИО клиента (фильтр)' }
  ],
  'GET /db/table/:name': [
    { name: 'limit', in: 'query', schema: { type: 'integer', example: 25 }, description: 'Размер страницы (1–200)' },
    { name: 'offset', in: 'query', schema: { type: 'integer', example: 0 }, description: 'Смещение' },
    { name: 'q', in: 'query', schema: { type: 'string', example: 'Соколов' }, description: 'Поиск по всем полям' },
    { name: 'sort', in: 'query', schema: { type: 'string', example: 'id' }, description: 'Столбец сортировки' },
    { name: 'dir', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], example: 'asc' }, description: 'Направление' }
  ]
};

/* Русские названия операций и контекстные примеры ошибок.
   Поля bad / conflict / notFound подставляются в соответствующие коды ответов;
   noBadRequest убирает код 400 у операций без валидации входных данных. */
const META = {
  'GET /health': { summary: 'Проверка живости сервера и режима хранения' },
  'GET /bootstrap': { summary: 'Справочники приложения', description: 'Занятия, тренеры, клиенты, история, отзывы, цель, абонемент, статистика. Вызывается клиентом один раз при загрузке.' },
  'GET /state': { summary: 'Изменяемое состояние', description: 'Заполненность занятий, отмены, созданные занятия, записи, комментарии, пользователи, срок абонемента.' },
  'GET /classes': { summary: 'Список занятий с днями недели и заполненностью' },
  'GET /trainers': { summary: 'Список тренеров' },
  'GET /stats': { summary: 'Аналитика тренера: KPI и данные графиков' },
  'GET /membership': { summary: 'Текущий абонемент' },
  'GET /bookings': { summary: 'Все записи клиентов' },
  'GET /comments': { summary: 'Комментарии тренера, опционально по ФИО клиента' },
  'GET /clients': { summary: 'Клиенты с фильтром по дате и типу занятия' },
  'GET /schedule': { summary: 'Расписание на день недели' },
  'POST /schedule': {
    summary: 'Создать занятие',
    description: 'Занятие становится обычной строкой справочника: видно клиентам и доступно для записи.',
    body: { day: 'Пт', time: '09:00', title: 'Йога', hall: 'Зал йоги', capacity: 8, trainer: 'Максим Соколов' },
    ok: 'Занятие создано',
    bad: 'Некорректный день недели, время или лимит участников (1–50)'
  },
  'PATCH /schedule/:key': {
    summary: 'Отменить или восстановить занятие',
    body: { cancelled: true },
    ok: 'Статус занятия изменён',
    bad: 'Некорректный ключ занятия'
  },
  'POST /bookings': {
    summary: 'Записаться на занятие',
    description: 'Транзакция: блокировка строки занятия, проверка вместимости, инкремент счётчика, вставка записи. При отсутствии мест — 409.',
    body: { classId: 'hiit' },
    ok: 'Запись создана',
    bad: 'Занятие не найдено',
    conflict: 'Свободных мест нет'
  },
  'DELETE /bookings/:id': {
    summary: 'Отменить запись клиента',
    description: 'Транзакция: удаление записи и декремент счётчика мест.',
    ok: 'Запись удалена',
    noBadRequest: true,
    notFound: 'Запись не найдена'
  },
  'POST /comments': {
    summary: 'Отправить комментарий клиенту',
    description: 'Сервер проверяет, что клиент есть в списке, и что текст не короче 10 символов.',
    body: { name: 'Алексей Морозов', text: 'Отличная техника, на следующей неделе добавим вес.' },
    ok: 'Комментарий сохранён',
    bad: 'Клиент не найден в списке или текст короче 10 символов'
  },
  'POST /auth/register': {
    summary: 'Регистрация пользователя',
    description: 'Пароль хранится как SHA-256 хеш. Повторный e-mail — 409.',
    body: { fname: 'Иван', lname: 'Иванов', email: 'ivan@gmail.com', password: 'secret1' },
    ok: 'Аккаунт создан, возвращает сессию',
    bad: 'Имя и фамилия: только буквы, минимум 2; пароль не короче 6 символов',
    conflict: 'Аккаунт с такой почтой уже существует'
  },
  'POST /auth/login': {
    summary: 'Вход',
    description: 'Сверяет хеш пароля, возвращает сессию с ролью client или trainer.',
    body: { email: 'alexey@fitlife.com', password: 'fitlife123' },
    ok: 'Вход выполнен',
    bad: 'Некорректный формат эл. почты'
  },
  'POST /auth/logout': {
    summary: 'Выход',
    description: 'Сервер не хранит сессии (stateless); клиент очищает её локально.',
    body: {},
    ok: 'Выход выполнен',
    noBadRequest: true
  },
  'POST /membership/extend': {
    summary: 'Продлить абонемент на 30 дней (оплата)',
    body: {},
    ok: 'Срок абонемента увеличен',
    noBadRequest: true
  },
  'POST /reset': {
    summary: 'Сброс демо-данных к исходным',
    body: {},
    ok: 'Данные пересозданы из сида',
    noBadRequest: true
  },
  'GET /db/status': { summary: 'Состояние подключения к СУБД', description: 'Режим (postgres/json), версия, база, задержка, пул, число строк по таблицам.' },
  'GET /db/schema': { summary: 'Схема базы: таблицы, столбцы, типы, ключи' },
  'GET /db/table/:name': { summary: 'Постраничный просмотр таблицы с поиском и сортировкой' },
  'POST /db/query': {
    summary: 'SQL-консоль только для чтения',
    description: 'Принимает один SELECT/WITH без точки с запятой; выполняется в read-only транзакции с таймаутом 3 с.',
    body: { sql: 'SELECT title, booked, capacity FROM classes ORDER BY booked DESC' },
    ok: 'Результат запроса',
    bad: 'Запрос не является SELECT/WITH или содержит запрещённую операцию'
  },
  'POST /db/reseed': { summary: 'Пересоздать схему и наполнить базу заново', body: {}, ok: 'База пересоздана', noBadRequest: true }
};

const tagOf = p =>
  p.startsWith('/auth') ? 'auth' :
  p.startsWith('/db') ? 'database' :
  p.startsWith('/schedule') ? 'schedule' :
  p.startsWith('/bookings') ? 'bookings' :
  p.startsWith('/comments') ? 'comments' :
  p.startsWith('/membership') ? 'membership' :
  (p === '/health' || p === '/reset') ? 'service' : 'catalog';

const TAGS = [
  { name: 'catalog', description: 'Справочники: занятия, тренеры, клиенты, расписание' },
  { name: 'bookings', description: 'Записи клиентов и бронирование мест' },
  { name: 'schedule', description: 'Управление расписанием тренером' },
  { name: 'comments', description: 'Комментарии тренера клиентам' },
  { name: 'auth', description: 'Регистрация, вход, выход, роли' },
  { name: 'membership', description: 'Абонемент и оплата' },
  { name: 'database', description: 'Наблюдение за базой данных и SQL-консоль' },
  { name: 'service', description: 'Служебные операции' }
];

const err = (description, example) => ({
  description,
  content: { 'application/json': { schema: { type: 'object', properties: { error: { type: 'string' } } }, example: { error: example } } }
});

function errorResponses(method, path, meta = {}) {
  const out = { 500: err('Внутренняя ошибка сервера', 'Внутренняя ошибка сервера') };
  if (method !== 'get' && !meta.noBadRequest)
    out[400] = err('Ошибка валидации входных данных', meta.bad || 'Некорректные данные запроса');
  if (method === 'post' && path === '/auth/login')
    out[401] = err('Неверные учётные данные', 'Неверная почта или пароль');
  if (method === 'post' && (path === '/auth/register' || path === '/bookings'))
    out[409] = err('Конфликт: дубликат или отсутствие мест', meta.conflict || 'Конфликт состояния');
  if (method === 'delete')
    out[404] = err('Объект не найден', meta.notFound || 'Запись не найдена');
  return out;
}

function collectRoutes(router) {
  const out = [];
  for (const layer of router.stack) {
    if (!layer.route) continue;
    for (const method of Object.keys(layer.route.methods)) out.push({ method, path: layer.route.path });
  }
  return out;
}

export async function buildSpec(router) {
  const [bootstrap, state, classes, trainers, clients, schedule, bookings, comments, stats, membership, table, status, schema] =
    await Promise.all([
      safe(() => repo.bootstrap()), safe(() => repo.state()), safe(() => repo.classes()), safe(() => repo.trainers()),
      safe(() => repo.clients({})), safe(() => repo.schedule('Чт')), safe(() => repo.bookings()), safe(() => repo.comments()),
      safe(() => repo.stats()), safe(() => repo.membership()), safe(() => repo.tableRows('classes', { limit: 3 })),
      safe(() => repo.status()), safe(() => repo.schema())
    ]);
  const okState = { ok: true, state };
  const EXAMPLES = {
    'GET /health': { ok: true, uptime: 12.5, storage: status?.mode || 'postgres' },
    'GET /bootstrap': bootstrap, 'GET /state': state, 'GET /classes': classes, 'GET /trainers': trainers,
    'GET /stats': stats, 'GET /membership': membership, 'GET /bookings': bookings, 'GET /comments': comments,
    'GET /clients': clients, 'GET /schedule': schedule,
    'GET /db/status': status, 'GET /db/schema': schema, 'GET /db/table/:name': table,
    'POST /schedule': okState, 'PATCH /schedule/:key': okState, 'POST /bookings': okState,
    'DELETE /bookings/:id': okState, 'POST /comments': okState,
    'POST /auth/register': { ok: true, session: { name: 'Иван Иванов', email: 'ivan@gmail.com', role: 'client' } },
    'POST /auth/login': { ok: true, session: { name: 'Алексей Морозов', email: 'alexey@fitlife.com', role: 'client' } },
    'POST /auth/logout': { ok: true }, 'POST /membership/extend': okState, 'POST /reset': okState,
    'POST /db/query': { columns: ['title', 'booked'], rows: [{ title: 'Силовой тренинг', booked: 12 }], rowCount: 1, ms: 2 },
    'POST /db/reseed': okState
  };

  const paths = {};
  for (const r of collectRoutes(router)) {
    const oaPath = r.path.replace(/:([\w]+)/g, '{$1}');
    /* Express отдаёт метод в нижнем регистре, а словари ключеваны верхним — приводим к общему виду */
    const mk = `${r.method.toUpperCase()} ${r.path}`;
    const meta = META[mk] || {};
    const parameters = [
      ...[...r.path.matchAll(/:([\w]+)/g)].map(m => ({
        name: m[1], in: 'path', required: true, schema: { type: 'string' },
        description: PARAM_DESC[m[1]] || 'Параметр пути',
        example: m[1] === 'key' ? encodeURIComponent('Чт|hiit') : m[1] === 'id' ? 'b1' : m[1] === 'name' ? 'classes' : undefined
      })),
      ...(QUERY_PARAMS[mk] || [])
    ];
    const operation = {
      tags: [tagOf(r.path)],
      summary: meta.summary || mk,
      description: meta.description || '',
      operationId: r.method.toUpperCase() + oaPath.replace(/[{}\/]/g, '_'),
      parameters,
      responses: {
        200: {
          description: meta.ok || 'Успешный ответ',
          content: { 'application/json': { schema: { type: 'object' }, example: EXAMPLES[mk] ?? null } }
        },
        ...errorResponses(r.method, r.path, meta)
      }
    };
    if (r.method !== 'get' && r.method !== 'delete') {
      operation.requestBody = {
        required: true,
        content: { 'application/json': { schema: { type: 'object' }, example: meta.body ?? {} } }
      };
    }
    (paths[oaPath] ||= {})[r.method] = operation;
  }

  /* В спецификацию попадают только те теги, под которыми есть операции */
  const usedTags = new Set(Object.values(paths).flatMap(p => Object.values(p).flatMap(op => op.tags)));

  return {
    openapi: '3.0.3',
    info: {
      title: 'FitLife REST API',
      version: '8.0.0',
      description: 'Документация сгенерирована автоматически при старте сервера: маршруты обходятся из живого роутера Express, '
        + 'примеры ответов снимаются с текущего репозитория данных (PostgreSQL или резервный JSON-режим). '
        + 'Добавление маршрута в routes.js автоматически добавляет его в эту спецификацию.'
    },
    servers: [{ url: '/api', description: 'Локальный сервер разработки' }],
    tags: TAGS.filter(t => usedTags.has(t.name)),
    paths
  };
}

let cache = null;
const getSpec = async (router, force) => { if (!cache || force) cache = await buildSpec(router); return cache; };

export function mountDocs(app, router) {
  app.get('/api/docs.json', async (req, res, next) => {
    try { res.json(await getSpec(router, req.query.refresh === '1')); } catch (e) { next(e); }
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(null, {
    swaggerUrl: '/api/docs.json',
    customSiteTitle: 'FitLife API — документация',
    customCss: '.topbar { display: none; } .swagger-ui .scheme-container { background: #191919; }'
  }));
}