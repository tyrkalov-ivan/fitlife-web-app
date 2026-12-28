import { Pool } from 'pg';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { seed } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SQL_DIR = path.join(__dirname, '..', 'sql');
const WEEK = seed.week;
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTHS = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
export const TABLES = ['trainers','classes','class_days','extra_classes','cancellations',
  'clients','users','bookings','comments','history','reviews','app_settings'];

const PLANS = [
  { id: 'basic', name: 'Базовый', price: 39 },
  { id: 'unlimited', name: 'Безлимитный', price: 69 },
  { id: 'pro', name: 'Продвинутый', price: 119 }
];
const planOf = id => PLANS.find(p => p.id === id) || null;

const hash = s => createHash('sha256').update(String(s)).digest('hex');
const fail = (status, message) => Object.assign(new Error(message), { status });
const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const nowHM = () => new Date().toTimeString().slice(0, 5);
const label = iso => { const [y,m,d] = iso.split('-').map(Number); return `${d} ${MONTHS[m-1]}`; };
const norm = e => String(e || '').trim().toLowerCase();
const cleanName = s => String(s || '').normalize('NFC').replace(/\u00A0/g, ' ').trim();
const NAME_RE = /^[\p{L}-]{2,}$/u;
const DEMO = 'alexey@fitlife.com';

let pool = null;
let info = { version:'', database:'', host:'' };
let columnCache = null;
const sqlFile = async name => readFile(path.join(SQL_DIR, name), 'utf8');

async function seedUsers() {
  await pool.query(
    `INSERT INTO users (email,name,password_hash,role,membership_until,membership_plan,membership_price)
     VALUES ($1,$2,$3,'client',$4,'unlimited',69)
     ON CONFLICT (email) DO UPDATE SET role='client', membership_until=EXCLUDED.membership_until,
       membership_plan=EXCLUDED.membership_plan, membership_price=EXCLUDED.membership_price`,
    [DEMO, 'Алексей Морозов', hash('fitlife123'), seed.membership.until]);
  await pool.query(
    `INSERT INTO users (email,name,password_hash,role) VALUES ($1,$2,$3,'trainer')
     ON CONFLICT (email) DO UPDATE SET role='trainer'`,
    ['maxim@fitlife.com', 'Максим Соколов', hash('trainer123')]);
}

export async function init() {
  pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10, idleTimeoutMillis: 30000, connectionTimeoutMillis: 4000 });
  pool.on('error', err => console.error('PG pool error:', err.message));
  const c = await pool.connect();
  try {
    const r = await c.query('SELECT version() AS v, current_database() AS db');
    const raw = r.rows[0].v;
    const pro = raw.match(/Postgres Pro[^)]*\d+(?:\.\d+)/i);
    const std = raw.match(/^PostgreSQL\s+(\d+(?:\.\d+)*)/i);
    info = { version: pro ? pro[0].trim() : std ? `PostgreSQL ${std[1]}` : raw.split(' ').slice(0,2).join(' '), database: r.rows[0].db, host: 'localhost:5432' };
  } finally { c.release(); }
  await ensureSchema();
  await pool.query(await sqlFile('003_add_role.sql'));
  await pool.query(await sqlFile('004_per_user.sql'));
  await pool.query(await sqlFile('005_membership_plan.sql'));
  columnCache = null;
  await seedUsers();
}
export async function ensureSchema() {
  const r = await pool.query("SELECT to_regclass('public.classes') AS t");
  if (!r.rows[0].t) await reseed();
}
export async function reseed() { await pool.query(await sqlFile('001_schema.sql')); await reset(); columnCache = null; }
export async function reset() {
  await pool.query(await sqlFile('002_seed.sql'));
  await pool.query(`UPDATE bookings SET user_email='${DEMO}' WHERE user_email IS NULL`);
  await pool.query(`UPDATE history SET user_email='${DEMO}' WHERE user_email IS NULL`);
  await seedUsers();
  columnCache = null;
}
export async function close() { if (pool) await pool.end(); }

async function settings() {
  const r = await pool.query('SELECT key, value FROM app_settings');
  return Object.fromEntries(r.rows.map(x => [x.key, x.value]));
}
async function setSetting(key, value) {
  await pool.query('INSERT INTO app_settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value', [key, JSON.stringify(value)]);
}
async function userRow(email) {
  const r = await pool.query("SELECT email,name,role,membership_plan,membership_price,to_char(membership_until,'YYYY-MM-DD') AS membership_until FROM users WHERE email=$1", [norm(email)]);
  return r.rows[0] || null;
}
const membershipOf = u => {
  const plan = u ? planOf(u.membership_plan) : null;
  return plan && u.membership_until ? { id: plan.id, name: plan.name, price: u.membership_price ?? plan.price, until: u.membership_until } : null;
};

const CLASSES_SQL = `SELECT c.id, c.title, c.type, c.start_time AS time, t.name AS trainer, c.hall, c.capacity, c.booked, COALESCE(array_agg(cd.day ORDER BY cd.day_order) FILTER (WHERE cd.day IS NOT NULL), ARRAY[]::text[]) AS days FROM classes c JOIN trainers t ON t.id=c.trainer_id LEFT JOIN class_days cd ON cd.class_id=c.id GROUP BY c.id, t.name ORDER BY c.start_time, c.id`;
export async function classes() { return (await pool.query(CLASSES_SQL)).rows; }
export async function trainers() {
  return (await pool.query('SELECT name, rating::float AS rating, reviews_count AS reviews, experience AS exp, sport, description AS desc FROM trainers ORDER BY id')).rows;
}
export async function clients({ date, type } = {}) {
  return (await pool.query(
    `SELECT cl.id, cl.name, cl.class_id AS "classId", to_char(cl.visit_date,'YYYY-MM-DD') AS date, cl.visit_time AS time FROM clients cl LEFT JOIN classes c ON c.id=cl.class_id WHERE ($1::text IS NULL OR to_char(cl.visit_date,'YYYY-MM-DD')=$1) AND ($2::text IS NULL OR c.type=$2) ORDER BY cl.id`,
    [date || null, type || null])).rows;
}
export async function schedule(day) {
  const rows = (await pool.query(
    `SELECT c.id, c.title, c.start_time AS time, c.hall, c.capacity, c.booked FROM classes c JOIN class_days cd ON cd.class_id=c.id WHERE cd.day=$1`, [day])).rows;
  return rows.map(c => ({ key: `${day}|${c.id}`, time: c.time, title: c.title, hall: c.hall, capacity: c.capacity, booked: c.booked }))
    .sort((a,b) => a.time.localeCompare(b.time));
}
export async function bootstrap() {
  const [tr, cl, cli, hist, rev, st] = await Promise.all([
    trainers(), classes(), clients(),
    pool.query("SELECT title, trainer, to_char(workout_date,'YYYY-MM-DD') AS date, status FROM history ORDER BY workout_date DESC, id"),
    pool.query('SELECT author AS name, body AS text FROM reviews ORDER BY id'),
    settings()
  ]);
  return { week: WEEK, classes: cl, trainers: tr, clients: cli, history: hist.rows.map(h => ({ ...h, label: label(h.date) })), reviews: rev.rows, goal: st.goal, membership: st.membership, coach: st.coach.text, stats: st.stats };
}

export async function state(email) {
  const em = norm(email);
  const [occ, canc, book, comm, usr, hist, st] = await Promise.all([
    pool.query('SELECT id, booked FROM classes'),
    pool.query('SELECT item_key FROM cancellations'),
    pool.query('SELECT id, class_id AS "classId", title, trainer, hall, day, start_time AS time FROM bookings WHERE COALESCE(user_email,\'\')=$1 ORDER BY created_at, id', [em]),
    pool.query("SELECT client_name AS name, body AS text, to_char(created_on,'YYYY-MM-DD') AS date FROM comments ORDER BY id"),
    pool.query("SELECT email,name,role,membership_plan,membership_price,to_char(membership_until,'YYYY-MM-DD') AS membership_until FROM users ORDER BY id"),
    pool.query("SELECT title, trainer, to_char(workout_date,'YYYY-MM-DD') AS date, status, booking_id AS \"bookingId\" FROM history WHERE COALESCE(user_email,'')=$1 ORDER BY workout_date DESC, id DESC", [em]),
    settings()
  ]);
  const me = usr.rows.find(u => u.email === em);
  return {
    booked: Object.fromEntries(occ.rows.map(r => [r.id, r.booked])),
    cancelled: Object.fromEntries(canc.rows.map(r => [r.item_key, true])),
    extra: [], bookings: book.rows, comments: comm.rows, users: usr.rows,
    history: hist.rows.map(h => ({ ...h, label: label(h.date) })),
    membership: membershipOf(me),
    membershipUntil: me ? (me.membership_until || '') : ''
  };
}
export async function stats() { return (await settings()).stats; }
export async function membership(email) { return membershipOf(await userRow(email)); }
export async function bookings(email) { return (await state(email)).bookings; }
export async function comments(name) {
  const all = (await state('')).comments;
  return name ? all.filter(c => c.name.toLowerCase() === String(name).toLowerCase()) : all;
}

async function tx(fn) {
  const c = await pool.connect();
  try { await c.query('BEGIN'); const out = await fn(c); await c.query('COMMIT'); return out; }
  catch (e) { await c.query('ROLLBACK'); throw e; }
  finally { c.release(); }
}
async function recordCancel(c, b, em) {
  await c.query('INSERT INTO history (title,trainer,workout_date,status,user_email,booking_id) VALUES ($1,$2,$3,$4,$5,$6)',
    [b.title, b.trainer, isoLocal(new Date()), 'bad', em, b.id]);
}

export async function book(classId, email) {
  const em = norm(email);
  return tx(async c => {
    const r = await c.query('SELECT id,title,trainer_id,hall,capacity,booked,start_time FROM classes WHERE id=$1 FOR UPDATE', [classId]);
    if (!r.rowCount) throw fail(400, 'Занятие не найдено');
    const cl = r.rows[0];
    if (cl.booked >= cl.capacity) throw fail(409, 'Свободных мест нет');
    const t = await c.query('SELECT name FROM trainers WHERE id=$1', [cl.trainer_id]);
    const d = await c.query('SELECT day FROM class_days WHERE class_id=$1 ORDER BY day_order LIMIT 1', [classId]);
    await c.query('UPDATE classes SET booked=booked+1 WHERE id=$1', [classId]);
    const id = 'b' + Date.now();
    await c.query('INSERT INTO bookings (id,class_id,title,trainer,hall,day,start_time,user_email) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [id, classId, cl.title, t.rows[0].name, cl.hall, d.rows[0]?.day || 'Пн', cl.start_time, em]);
    return id;
  });
}
export async function dropBooking(id, email) {
  const em = norm(email);
  return tx(async c => {
    const r = await c.query('SELECT id,class_id,title,trainer FROM bookings WHERE id=$1 AND COALESCE(user_email,\'\')=$2 FOR UPDATE', [id, em]);
    if (!r.rowCount) throw fail(404, 'Запись не найдена');
    const b = r.rows[0];
    await c.query('DELETE FROM bookings WHERE id=$1 AND COALESCE(user_email,\'\')=$2', [id, em]);
    if (b.class_id) await c.query('UPDATE classes SET booked=GREATEST(0,booked-1) WHERE id=$1', [b.class_id]);
    await recordCancel(c, b, em);
    return true;
  });
}
export async function removeHistoryByBooking(bookingId, email) {
  await pool.query('DELETE FROM history WHERE booking_id=$1 AND COALESCE(user_email,\'\')=$2', [bookingId, norm(email)]);
  return true;
}

export async function addClass({ day, time, title, hall, capacity, trainer, date }) {
  const today = isoLocal(new Date());
  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw fail(400, 'Некорректная дата занятия');
    if (date < today) throw fail(400, 'Нельзя создать занятие в прошлом');
    if (date === today && (time || '') <= nowHM()) throw fail(400, 'Это время уже прошло сегодня');
    day = WD[new Date(date + 'T00:00:00').getDay()];
  }
  if (!WEEK.includes(day)) throw fail(400, 'Некорректный день недели');
  if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time || '')) throw fail(400, 'Некорректное время');
  if (!title || !hall) throw fail(400, 'Укажите тип занятия и зал');
  const cap = Number(capacity);
  if (!Number.isInteger(cap) || cap < 1 || cap > 50) throw fail(400, 'Лимит участников: от 1 до 50');
  const id = 'x' + Date.now();
  return tx(async c => {
    let t = trainer ? await c.query('SELECT id FROM trainers WHERE name=$1', [trainer]) : { rowCount: 0, rows: [] };
    if (!t.rowCount) t = await c.query('SELECT id FROM trainers ORDER BY id LIMIT 1');
    if (!t.rowCount) throw fail(400, 'В базе нет ни одного тренера');
    await c.query('INSERT INTO classes (id,title,type,start_time,trainer_id,hall,capacity,booked) VALUES ($1,$2,$3,$4,$5,$6,$7,0)', [id, title, title, time, t.rows[0].id, hall, cap]);
    await c.query('INSERT INTO class_days (class_id,day,day_order) VALUES ($1,$2,$3)', [id, day, WEEK.indexOf(day)+1]);
    return id;
  });
}

export async function setCancelled(key, cancelled) {
  const [day, classId] = String(key).split('|');
  if (cancelled) {
    await pool.query('INSERT INTO cancellations (item_key) VALUES ($1) ON CONFLICT DO NOTHING', [key]);
    return tx(async c => {
      const r = await c.query('SELECT id,class_id,title,trainer,user_email FROM bookings WHERE class_id=$1 AND day=$2 FOR UPDATE', [classId, day]);
      for (const b of r.rows) {
        await c.query('DELETE FROM bookings WHERE id=$1', [b.id]);
        await c.query('UPDATE classes SET booked=GREATEST(0,booked-1) WHERE id=$1', [b.class_id]);
        await recordCancel(c, b, norm(b.user_email));
      }
      return r.rowCount;
    });
  }
  await pool.query('DELETE FROM cancellations WHERE item_key=$1', [key]);
  return 0;
}

export async function trainerClients(trainerName) {
  const r = await pool.query(
    `SELECT b.id AS "bookingId", u.name, u.email, b.title, b.day, b.start_time AS time, c.hall,
            (can.item_key IS NOT NULL) AS cancelled
     FROM bookings b
     JOIN classes c ON c.id=b.class_id
     JOIN trainers t ON t.id=c.trainer_id
     JOIN users u ON u.email=b.user_email
     LEFT JOIN cancellations can ON can.item_key = b.day || '|' || b.class_id
     WHERE t.name=$1 AND COALESCE(b.user_email,'') <> ''
     ORDER BY b.day, b.start_time`, [trainerName]);
  return r.rows.sort((a,b) => (WEEK.indexOf(a.day)-WEEK.indexOf(b.day)) || a.time.localeCompare(b.time));
}

export async function addComment({ name, text }) {
  const known = await pool.query("SELECT 1 FROM users WHERE lower(name)=lower($1) AND role='client' LIMIT 1", [name || '']);
  const seedKnown = await pool.query('SELECT 1 FROM clients WHERE lower(name)=lower($1) LIMIT 1', [name || '']);
  if (!known.rowCount && !seedKnown.rowCount) throw fail(400, 'Клиент не найден в списке');
  if (String(text || '').trim().length < 10) throw fail(400, 'Комментарий не короче 10 символов');
  await pool.query('INSERT INTO comments (client_name,body) VALUES ($1,$2)', [name.trim(), text.trim()]);
  return true;
}

export async function register({ fname, lname, email, password }) {
  fname = cleanName(fname); lname = cleanName(lname);
  if (!NAME_RE.test(fname) || !NAME_RE.test(lname)) throw fail(400, 'Имя и фамилия: только буквы, минимум 2');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email || '')) throw fail(400, 'Некорректный e-mail');
  if (String(password || '').length < 6) throw fail(400, 'Пароль не короче 6 символов');
  const em = norm(email);
  const dup = await pool.query('SELECT 1 FROM users WHERE email=$1', [em]);
  if (dup.rowCount) throw fail(409, 'Аккаунт с такой почтой уже существует');
  const name = `${fname} ${lname}`;
  await pool.query('INSERT INTO users (email,name,password_hash,role) VALUES ($1,$2,$3,$4)', [em, name, hash(password), 'client']);
  return { name, email: em, role: 'client' };
}
export async function login(email, password) {
  const r = await pool.query('SELECT email,name,password_hash,role FROM users WHERE email=$1', [norm(email)]);
  if (!r.rowCount || r.rows[0].password_hash !== hash(password || '')) throw fail(401, 'Неверная почта или пароль');
  return { name: r.rows[0].name, email: r.rows[0].email, role: r.rows[0].role };
}
export async function extendMembership(email, planId) {
  const em = norm(email);
  const u = await userRow(em);
  if (!u) throw fail(401, 'Войдите, чтобы оформить абонемент');
  const plan = planOf(planId) || planOf(u.membership_plan) || PLANS[0];
  const today = isoLocal(new Date());
  const base = u.membership_until && u.membership_until >= today ? new Date(u.membership_until + 'T00:00:00') : new Date();
  base.setDate(base.getDate() + 30);
  await pool.query('UPDATE users SET membership_until=$1, membership_plan=$2, membership_price=$3 WHERE email=$4',
    [isoLocal(base), plan.id, plan.price, em]);
  return true;
}

async function columnsOf(table) {
  if (!columnCache) {
    const r = await pool.query(`SELECT table_name,column_name,data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name, ordinal_position`);
    columnCache = {};
    for (const row of r.rows) (columnCache[row.table_name] ||= []).push(row);
  }
  return (columnCache[table] || []).filter(c => c.column_name !== 'password_hash');
}
export async function status() {
  const t0 = Date.now();
  await pool.query('SELECT 1');
  const latencyMs = Date.now() - t0;
  const counts = await pool.query(TABLES.map(t => `SELECT '${t}' AS name, count(*)::int AS "rows" FROM ${t}`).join(' UNION ALL '));
  const size = await pool.query('SELECT pg_size_pretty(pg_database_size(current_database())) AS s');
  return { mode:'postgres', engine: info.version, database: info.database, host: info.host, latencyMs, size: size.rows[0].s, pool: { total: pool.totalCount, idle: pool.idleCount, waiting: pool.waitingCount }, tables: counts.rows.sort((a,b) => TABLES.indexOf(a.name)-TABLES.indexOf(b.name)) };
}
export async function schema() {
  const keys = await pool.query(`SELECT tc.table_name,kcu.column_name,tc.constraint_type FROM information_schema.table_constraints tc JOIN information_schema.key_column_usage kcu ON kcu.constraint_name=tc.constraint_name AND kcu.table_schema=tc.table_schema WHERE tc.table_schema='public' AND tc.constraint_type IN ('PRIMARY KEY','FOREIGN KEY')`);
  const marks = {};
  for (const k of keys.rows) marks[`${k.table_name}.${k.column_name}`] = k.constraint_type === 'PRIMARY KEY' ? 'PK' : 'FK';
  const out = [];
  for (const t of TABLES) {
    const cols = await columnsOf(t);
    out.push({ name: t, columns: cols.map(c => ({ name: c.column_name, type: c.data_type, nullable: c.is_nullable === 'YES', default: c.column_default, key: marks[`${t}.${c.column_name}`] || null })) });
  }
  return out;
}
export async function tableRows(table, { limit=25, offset=0, q='', sort='', dir='asc' } = {}) {
  if (!TABLES.includes(table)) throw fail(400, 'Неизвестная таблица');
  const cols = (await columnsOf(table)).map(c => c.column_name);
  if (!cols.length) throw fail(400, 'Таблица недоступна');
  const order = cols.includes(sort) ? sort : cols[0];
  const direction = String(dir).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const params = [];
  let where = '';
  if (q) { params.push(`%${q}%`); where = 'WHERE ' + cols.map(c => `${c}::text ILIKE $1`).join(' OR '); }
  const total = (await pool.query(`SELECT count(*)::int AS n FROM ${table} ${where}`, params)).rows[0].n;
  params.push(Math.min(Math.max(Number(limit)||25,1),200), Math.max(Number(offset)||0,0));
  const rows = (await pool.query(`SELECT ${cols.join(', ')} FROM ${table} ${where} ORDER BY ${order} ${direction} LIMIT $${params.length-1} OFFSET $${params.length}`, params)).rows;
  return { table, columns: cols, rows, total };
}
export async function runQuery(sql) {
  const s = String(sql || '').trim().replace(/;\s*$/, '');
  if (!s) throw fail(400, 'Пустой запрос');
  if (!/^(select|with)\b/i.test(s)) throw fail(400, 'Разрешены только запросы SELECT или WITH');
  if (s.includes(';')) throw fail(400, 'Разрешён один запрос без точки с запятой внутри');
  if (/\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|call|do|vacuum|analyze|set|reset|listen|notify)\b/i.test(s)) throw fail(400, 'Запрос содержит запрещённую операцию: консоль работает только на чтение');
  const limited = /\blimit\b/i.test(s) ? s : `${s} LIMIT 200`;
  const c = await pool.connect();
  const t0 = Date.now();
  try {
    await c.query('BEGIN TRANSACTION READ ONLY');
    await c.query("SET LOCAL statement_timeout = '3000ms'");
    const r = await c.query(limited);
    await c.query('ROLLBACK');
    return { columns: r.fields.map(f => f.name), rows: r.rows, rowCount: r.rowCount, ms: Date.now()-t0, sql: limited };
  } catch (e) {
    try { await c.query('ROLLBACK'); } catch { /* соединение закрыто */ }
    throw fail(400, e.message);
  } finally { c.release(); }
}