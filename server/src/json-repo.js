import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { seed } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = () => process.env.FITLIFE_JSON_FILE ? path.resolve(process.env.FITLIFE_JSON_FILE) : path.join(__dirname, '..', 'data', 'db.json');
const hash = s => createHash('sha256').update(String(s)).digest('hex');
const fail = (status, message) => Object.assign(new Error(message), { status });
const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const nowHM = () => new Date().toTimeString().slice(0, 5);
const norm = e => String(e || '').trim().toLowerCase();
const cleanName = s => String(s || '').normalize('NFC').replace(/\u00A0/g, ' ').trim();
const NAME_RE = /^[\p{L}-]{2,}$/u;
const DEMO = 'alexey@fitlife.com';
const WD = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const MONTHS = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const label = iso => { const [y,m,d] = iso.split('-').map(Number); return `${d} ${MONTHS[m-1]}`; };

const PLANS = [
  { id: 'basic', name: 'Базовый', price: 39 },
  { id: 'unlimited', name: 'Безлимитный', price: 69 },
  { id: 'pro', name: 'Продвинутый', price: 119 }
];
const planOf = id => PLANS.find(p => p.id === id) || null;

const initial = () => ({
  booked: {}, cancelled: {}, created: [], extra: [],
  bookings: seed.bookings.map(b => ({ ...b, userEmail: DEMO })),
  comments: [],
  history: seed.history.map(h => ({ ...h, userEmail: DEMO, bookingId: null })),
  users: [
    { email: DEMO, name: 'Алексей Морозов', hash: hash('fitlife123'), role: 'client', membershipUntil: seed.membership.until, membershipPlan: 'unlimited', membershipPrice: 69 },
    { email: 'maxim@fitlife.com', name: 'Максим Соколов', hash: hash('trainer123'), role: 'trainer', membershipUntil: null, membershipPlan: null, membershipPrice: null }
  ],
  membershipUntil: seed.membership.until
});
let S = initial();
const save = async () => { const f = dataFile(); await mkdir(path.dirname(f), { recursive: true }); await writeFile(f, JSON.stringify(S, null, 2), 'utf8'); };
const allClasses = () => seed.classes.concat(S.created || []);
const bookedOf = c => S.booked[c.id] ?? c.booked;
const userOf = email => S.users.find(u => u.email === norm(email)) || null;
const membershipOf = me => {
  const plan = me ? planOf(me.membershipPlan) : null;
  return plan && me.membershipUntil ? { id: plan.id, name: plan.name, price: me.membershipPrice ?? plan.price, until: me.membershipUntil } : null;
};

export async function init() {
  try { S = { ...initial(), ...JSON.parse(await readFile(dataFile(), 'utf8')) }; } catch { S = initial(); await save(); }
  if (!Array.isArray(S.created)) S.created = [];
  if (!Array.isArray(S.history)) S.history = initial().history;
  if (Array.isArray(S.extra) && S.extra.length) {
    S.created = S.created.concat(S.extra.map(e => ({ id: e.key || 'x'+Date.now(), title: e.title, type: e.title, days: e.days || [e.day], time: e.time, trainer: e.trainer || seed.trainers[0].name, hall: e.hall, capacity: e.capacity, booked: e.booked || 0 })));
    S.extra = [];
  }
  if (!S.users.some(u => u.role)) S.users = initial().users;
  S.bookings.forEach(b => { if (!('userEmail' in b)) b.userEmail = DEMO; });
  S.history.forEach(h => { if (!('userEmail' in h)) h.userEmail = DEMO; });
  S.users.forEach(u => {
    if (!('membershipUntil' in u)) u.membershipUntil = u.email === DEMO ? seed.membership.until : null;
    if (!('membershipPlan' in u)) u.membershipPlan = u.email === DEMO ? 'unlimited' : null;
    if (!('membershipPrice' in u)) u.membershipPrice = u.email === DEMO ? 69 : null;
  });
  await save();
}
export async function reset() { S = initial(); await save(); }
export async function reseed() { await reset(); }
export async function ensureSchema() { /* не требуется */ }
export async function close() { /* нечего закрывать */ }

export async function classes() { return allClasses().map(c => ({ ...c, booked: bookedOf(c) })); }
export async function trainers() { return seed.trainers; }
export async function clients({ date, type } = {}) {
  return seed.clients.filter(cl => { const c = allClasses().find(x => x.id === cl.classId); return (!date || cl.date === date) && (!type || (c && c.type === type)); });
}
export async function schedule(day) {
  return allClasses().filter(c => c.days.includes(day))
    .map(c => ({ key: `${day}|${c.id}`, time: c.time, title: c.title, hall: c.hall, capacity: c.capacity, booked: bookedOf(c) }))
    .sort((a,b) => a.time.localeCompare(b.time));
}
export async function bootstrap() {
  return { week: seed.week, classes: await classes(), trainers: seed.trainers, clients: seed.clients, history: seed.history, reviews: seed.reviews, goal: seed.goal, membership: seed.membership, coach: seed.coach, stats: seed.stats };
}
export async function state(email) {
  const em = norm(email); const me = userOf(em);
  return {
    booked: Object.fromEntries(allClasses().map(c => [c.id, bookedOf(c)])),
    cancelled: { ...S.cancelled }, extra: [],
    bookings: S.bookings.filter(b => (b.userEmail || '') === em),
    comments: S.comments,
    users: S.users.map(u => ({ email: u.email, name: u.name, role: u.role })),
    history: S.history.filter(h => (h.userEmail || '') === em).map(h => ({ ...h, label: h.label || label(h.date) })),
    membership: membershipOf(me),
    membershipUntil: me ? (me.membershipUntil || '') : ''
  };
}
export async function stats() { return seed.stats; }
export async function membership(email) { return membershipOf(userOf(email)); }
export async function bookings(email) { const em = norm(email); return S.bookings.filter(b => (b.userEmail || '') === em); }
export async function comments(name) { return name ? S.comments.filter(c => c.name.toLowerCase() === String(name).toLowerCase()) : S.comments; }

const pushCancel = b => S.history.unshift({ id: 'h'+Date.now()+Math.random().toString(16).slice(2,5), title: b.title, trainer: b.trainer, date: isoLocal(new Date()), label: label(isoLocal(new Date())), status: 'bad', userEmail: b.userEmail || '', bookingId: b.id });

export async function book(classId, email) {
  const em = norm(email);
  const c = allClasses().find(x => x.id === classId);
  if (!c) throw fail(400, 'Занятие не найдено');
  if (bookedOf(c) >= c.capacity) throw fail(409, 'Свободных мест нет');
  S.booked[c.id] = bookedOf(c) + 1;
  S.bookings.push({ id: 'b'+Date.now(), classId: c.id, title: c.title, trainer: c.trainer, hall: c.hall, day: c.days[0], time: c.time, userEmail: em });
  await save();
}
export async function dropBooking(id, email) {
  const em = norm(email);
  const idx = S.bookings.findIndex(b => b.id === id && (b.userEmail || '') === em);
  if (idx < 0) throw fail(404, 'Запись не найдена');
  const [removed] = S.bookings.splice(idx, 1);
  if (removed.classId) { const c = allClasses().find(x => x.id === removed.classId); if (c) S.booked[c.id] = Math.max(0, bookedOf(c) - 1); }
  pushCancel(removed);
  await save();
}
export async function removeHistoryByBooking(bookingId, email) {
  const em = norm(email);
  S.history = S.history.filter(h => !(h.bookingId === bookingId && (h.userEmail || '') === em));
  await save();
}
export async function addClass({ day, time, title, hall, capacity, trainer, date }) {
  const today = isoLocal(new Date());
  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw fail(400, 'Некорректная дата занятия');
    if (date < today) throw fail(400, 'Нельзя создать занятие в прошлом');
    if (date === today && (time || '') <= nowHM()) throw fail(400, 'Это время уже прошло сегодня');
    day = WD[new Date(date + 'T00:00:00').getDay()];
  }
  if (!seed.week.includes(day)) throw fail(400, 'Некорректный день недели');
  if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time || '')) throw fail(400, 'Некорректное время');
  if (!title || !hall) throw fail(400, 'Укажите тип занятия и зал');
  const cap = Number(capacity);
  if (!Number.isInteger(cap) || cap < 1 || cap > 50) throw fail(400, 'Лимит участников: от 1 до 50');
  const id = 'x' + Date.now();
  S.created.push({ id, title, type: title, days: [day], time, trainer: trainer || seed.trainers[0].name, hall, capacity: cap, booked: 0 });
  await save();
  return id;
}
export async function setCancelled(key, cancelled) {
  const [day, classId] = String(key).split('|');
  if (cancelled) {
    S.cancelled[key] = true;
    const affected = S.bookings.filter(b => b.classId === classId && b.day === day);
    S.bookings = S.bookings.filter(b => !(b.classId === classId && b.day === day));
    for (const b of affected) { const c = allClasses().find(x => x.id === b.classId); if (c) S.booked[c.id] = Math.max(0, bookedOf(c) - 1); pushCancel(b); }
    await save();
    return affected.length;
  }
  delete S.cancelled[key];
  await save();
  return 0;
}
export async function trainerClients(trainerName) {
  return S.bookings
    .filter(b => b.trainer === trainerName && (b.userEmail || ''))
    .map(b => { const u = userOf(b.userEmail); return { bookingId: b.id, name: u ? u.name : b.userEmail, email: b.userEmail, title: b.title, day: b.day, time: b.time, hall: b.hall, cancelled: !!S.cancelled[`${b.day}|${b.classId}`] }; })
    .sort((a,b) => (seed.week.indexOf(a.day)-seed.week.indexOf(b.day)) || a.time.localeCompare(b.time));
}
export async function addComment({ name, text }) {
  const known = S.users.some(u => u.role === 'client' && u.name.toLowerCase() === String(name||'').toLowerCase()) || seed.clients.some(c => c.name.toLowerCase() === String(name||'').toLowerCase());
  if (!known) throw fail(400, 'Клиент не найден в списке');
  if (String(text || '').trim().length < 10) throw fail(400, 'Комментарий не короче 10 символов');
  S.comments.push({ name: name.trim(), text: text.trim(), date: isoLocal(new Date()) });
  await save();
}
export async function register({ fname, lname, email, password }) {
  fname = cleanName(fname); lname = cleanName(lname);
  if (!NAME_RE.test(fname) || !NAME_RE.test(lname)) throw fail(400, 'Имя и фамилия: только буквы, минимум 2');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email || '')) throw fail(400, 'Некорректный e-mail');
  if (String(password || '').length < 6) throw fail(400, 'Пароль не короче 6 символов');
  const em = norm(email);
  if (S.users.some(u => u.email === em)) throw fail(409, 'Аккаунт с такой почтой уже существует');
  const name = `${fname} ${lname}`;
  S.users.push({ email: em, name, hash: hash(password), role: 'client', membershipUntil: null, membershipPlan: null, membershipPrice: null });
  await save();
  return { name, email: em, role: 'client' };
}
export async function login(email, password) {
  const u = S.users.find(x => x.email === norm(email));
  if (!u || u.hash !== hash(password || '')) throw fail(401, 'Неверная почта или пароль');
  return { name: u.name, email: u.email, role: u.role || 'client' };
}
export async function extendMembership(email, planId) {
  const em = norm(email);
  const me = userOf(em);
  if (!me) throw fail(401, 'Войдите, чтобы оформить абонемент');
  const plan = planOf(planId) || planOf(me.membershipPlan) || PLANS[0];
  const today = isoLocal(new Date());
  const base = me.membershipUntil && me.membershipUntil >= today ? new Date(me.membershipUntil + 'T00:00:00') : new Date();
  base.setDate(base.getDate() + 30);
  me.membershipUntil = isoLocal(base);
  me.membershipPlan = plan.id;
  me.membershipPrice = plan.price;
  await save();
}

const collections = () => ({
  trainers: seed.trainers,
  classes: allClasses().map(c => ({ ...c, booked: bookedOf(c) })),
  class_days: allClasses().flatMap(c => c.days.map((d,i) => ({ class_id: c.id, day: d, day_order: i+1 }))),
  extra_classes: S.created,
  cancellations: Object.keys(S.cancelled).map(k => ({ item_key: k })),
  clients: seed.clients,
  users: S.users.map(u => ({ email: u.email, name: u.name, role: u.role, membership_until: u.membershipUntil, membership_plan: u.membershipPlan, membership_price: u.membershipPrice })),
  bookings: S.bookings,
  comments: S.comments,
  history: S.history,
  reviews: seed.reviews,
  app_settings: [ { key:'goal', value: seed.goal }, { key:'membership', value: { ...seed.membership, until: S.membershipUntil } }, { key:'coach', value: { text: seed.coach } }, { key:'stats', value: seed.stats } ]
});
export async function status() {
  const c = collections();
  return { mode:'json', engine:'Файловое хранилище (резервный режим)', database: path.basename(dataFile()), host:'локальный файл', latencyMs:0, size:'—', pool:null, tables: Object.entries(c).map(([name,rows]) => ({ name, rows: rows.length })) };
}
export async function schema() {
  const c = collections();
  return Object.entries(c).map(([name,rows]) => ({ name, columns: Object.keys(rows[0] || { empty: null }).map(k => ({ name:k, type: typeof (rows[0]||{})[k], nullable:true, default:null, key: k==='id'?'PK':(k.endsWith('_id')||k==='classId'?'FK':null) })) }));
}
export async function tableRows(table, { limit=25, offset=0, q='', sort='', dir='asc' } = {}) {
  const c = collections();
  if (!c[table]) throw fail(400, 'Неизвестная таблица');
  let rows = c[table].slice();
  const columns = Object.keys(rows[0] || {});
  if (q) { const n = q.toLowerCase(); rows = rows.filter(r => JSON.stringify(r).toLowerCase().includes(n)); }
  const order = columns.includes(sort) ? sort : columns[0];
  if (order) rows.sort((a,b) => String(a[order]).localeCompare(String(b[order]), 'ru', { numeric:true }) * (dir==='desc'?-1:1));
  return { table, columns, rows: rows.slice(offset, offset+limit), total: rows.length };
}
export async function runQuery() { throw fail(400, 'SQL-консоль доступна только при подключении к PostgreSQL.'); }