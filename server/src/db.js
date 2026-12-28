import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { seed } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, '..', 'data', 'db.json');

export const hash = s => createHash('sha256').update(String(s)).digest('hex');

const initial = () => ({
  booked: {}, cancelled: {}, extra: [],
  bookings: seed.bookings.map(b => ({ ...b })),
  comments: [],
  users: [{ email: 'alexey@fitlife.com', name: 'Алексей Морозов', hash: hash('fitlife123') }],
  membershipUntil: seed.membership.until
});

let state = null;

export async function load() {
  try { state = JSON.parse(await readFile(FILE, 'utf8')); }
  catch { state = initial(); await save(); }
  return state;
}
export const get = () => state;
export async function save() {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(state, null, 2), 'utf8');
}
export async function reset() { state = initial(); await save(); return state; }