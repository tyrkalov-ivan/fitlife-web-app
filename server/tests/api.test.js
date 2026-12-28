import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const TMP = path.join(os.tmpdir(), `fitlife-api-test-${Date.now()}.json`);
process.env.FITLIFE_JSON_FILE = TMP;
delete process.env.DATABASE_URL;

const { initRepo, repo } = await import('../src/repo.js');
const { buildApp } = await import('../src/app.js');

let app;
const api = () => request(app);

beforeAll(async () => { await initRepo(); app = buildApp(); });
beforeEach(async () => { await repo.reset(); });
afterAll(async () => { await unlink(TMP).catch(() => {}); });

describe('Служебные маршруты', () => {
  it('GET /health отдаёт режим хранения', async () => {
    const r = await api().get('/api/health').expect(200);
    expect(r.body.ok).toBe(true);
    expect(r.body.storage).toBe('json');
  });

  it('неизвестный маршрут → 404', async () => {
    const r = await api().get('/api/nope').expect(404);
    expect(r.body.error).toBe('Маршрут не найден');
  });

  it('GET /docs.json содержит сгенерированную спецификацию', async () => {
    const r = await api().get('/api/docs.json').expect(200);
    expect(r.body.openapi).toBe('3.0.3');
    expect(r.body.paths['/bookings'].post).toBeTruthy();
    expect(r.body.tags.length).toBeGreaterThan(0);
  });
});

describe('Справочники', () => {
  it('GET /bootstrap отдаёт все разделы', async () => {
    const r = await api().get('/api/bootstrap').expect(200);
    for (const key of ['week', 'classes', 'trainers', 'clients', 'history', 'reviews', 'goal', 'membership', 'stats']) {
      expect(r.body[key]).toBeTruthy();
    }
    expect(r.body.classes.length).toBeGreaterThanOrEqual(6);
    expect(r.body.trainers.length).toBe(6);
  });

  it('GET /classes возвращает дни недели массивом', async () => {
    const r = await api().get('/api/classes').expect(200);
    const yoga = r.body.find(c => c.id === 'yoga');
    expect(yoga.days).toEqual(['Пн', 'Ср', 'Пт']);
  });

  it('GET /clients фильтрует по дате и типу', async () => {
    const all = await api().get('/api/clients').expect(200);
    const filtered = await api().get('/api/clients?date=2026-11-19&type=Йога').expect(200);
    expect(all.body.length).toBeGreaterThan(filtered.body.length);
    expect(filtered.body.every(c => c.date === '2026-11-19')).toBe(true);
  });

  it('GET /schedule сортирует по времени', async () => {
    const r = await api().get('/api/schedule?day=Чт').expect(200);
    const times = r.body.map(x => x.time);
    expect(times).toEqual([...times].sort());
  });
});

describe('Аутентификация и роли', () => {
  it('регистрация с коротким именем → 400', async () => {
    await api().post('/api/auth/register').send({ fname: 'И', lname: 'Иванов', email: 'a@b.ru', password: 'secret1' }).expect(400);
  });

  it('регистрация создаёт аккаунт с ролью client', async () => {
    const r = await api().post('/api/auth/register').send({ fname: 'Иван', lname: 'Иванов', email: 'ivan@test.ru', password: 'secret1' }).expect(201);
    expect(r.body.session.role).toBe('client');
  });

  it('повторный e-mail → 409', async () => {
    const r = await api().post('/api/auth/register').send({ fname: 'Алексей', lname: 'Морозов', email: 'alexey@fitlife.com', password: 'secret1' }).expect(409);
    expect(r.body.error).toMatch(/уже существует/);
  });

  it('неверный пароль → 401', async () => {
    await api().post('/api/auth/login').send({ email: 'alexey@fitlife.com', password: 'wrong' }).expect(401);
  });

  it('вход тренера возвращает роль trainer', async () => {
    const r = await api().post('/api/auth/login').send({ email: 'maxim@fitlife.com', password: 'trainer123' }).expect(200);
    expect(r.body.session.role).toBe('trainer');
  });
});

describe('Бронирование', () => {
  it('запись увеличивает счётчик мест и добавляет запись', async () => {
    const before = (await api().get('/api/state')).body.booked.hiit;
    await api().post('/api/bookings').send({ classId: 'hiit' }).expect(200);
    const after = (await api().get('/api/state')).body;
    expect(after.booked.hiit).toBe(before + 1);
    expect(after.bookings.some(b => b.classId === 'hiit')).toBe(true);
  });

  it('полное занятие → 409 «Свободных мест нет»', async () => {
    const r = await api().post('/api/bookings').send({ classId: 'strength' }).expect(409);
    expect(r.body.error).toBe('Свободных мест нет');
  });

  it('несуществующее занятие → 400', async () => {
    await api().post('/api/bookings').send({ classId: 'no-such' }).expect(400);
  });

  it('отмена записи возвращает место', async () => {
    const created = (await api().post('/api/bookings').send({ classId: 'hiit' })).body.state;
    const booking = created.bookings.find(b => b.classId === 'hiit');
    const r = await api().delete('/api/bookings/' + booking.id).expect(200);
    expect(r.body.state.booked.hiit).toBe(created.booked.hiit - 1);
  });

  it('отмена несуществующей записи → 404', async () => {
    await api().delete('/api/bookings/ghost').expect(404);
  });
});

describe('Расписание тренера', () => {
  const payload = { day: 'Пт', time: '09:00', title: 'Йога', hall: 'Зал йоги', capacity: 8, trainer: 'Максим Соколов' };

  it('созданное занятие попадает в каталог и бронируется', async () => {
    await api().post('/api/schedule').send(payload).expect(200);
    const list = (await api().get('/api/classes')).body;
    const created = list.find(c => c.title === 'Йога' && c.time === '09:00');
    expect(created).toBeTruthy();
    expect(created.booked).toBe(0);
    const r = await api().post('/api/bookings').send({ classId: created.id }).expect(200);
    expect(r.body.state.booked[created.id]).toBe(1);
  });

  it('некорректное время → 400', async () => {
    await api().post('/api/schedule').send({ ...payload, time: '99:99' }).expect(400);
  });

  it('лимит вне 1..50 → 400', async () => {
    await api().post('/api/schedule').send({ ...payload, capacity: 99 }).expect(400);
  });

  it('отмена занятия помечает ключ в состоянии', async () => {
    await api().post('/api/schedule').send(payload).expect(200);
    const created = (await api().get('/api/classes')).body.find(c => c.time === '09:00');
    const key = `Пт|${created.id}`;
    const r = await api().patch('/api/schedule/' + encodeURIComponent(key)).send({ cancelled: true }).expect(200);
    expect(r.body.state.cancelled[key]).toBe(true);
  });
});

describe('Комментарии', () => {
  it('короткий текст → 400', async () => {
    await api().post('/api/comments').send({ name: 'Алексей Морозов', text: 'коротко' }).expect(400);
  });

  it('неизвестный клиент → 400', async () => {
    await api().post('/api/comments').send({ name: 'Неизвестный Человек', text: 'Достаточно длинный текст комментария' }).expect(400);
  });

  it('валидный комментарий сохраняется и фильтруется по имени', async () => {
    await api().post('/api/comments').send({ name: 'Алексей Морозов', text: 'Отличная техника, добавим вес.' }).expect(200);
    const r = await api().get('/api/comments?name=' + encodeURIComponent('Алексей Морозов')).expect(200);
    expect(r.body.at(-1).text).toMatch(/Отличная техника/);
  });
});

describe('Абонемент и сброс', () => {
  it('продление добавляет 30 дней', async () => {
    const before = (await api().get('/api/membership')).body.until;
    const r = await api().post('/api/membership/extend').send({}).expect(200);
    const diff = (new Date(r.body.state.membershipUntil) - new Date(before)) / 86400000;
    expect(diff).toBe(30);
  });

  it('сброс возвращает сид-состояние', async () => {
    await api().post('/api/bookings').send({ classId: 'hiit' });
    const r = await api().post('/api/reset').send({}).expect(200);
    expect(r.body.state.bookings.length).toBe(3);
    expect(r.body.state.booked.hiit).toBe(4);
  });
});