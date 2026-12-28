export const isoLocal = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const luhn = num => {
  let sum = 0, alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = +num[i];
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return sum % 10 === 0;
};

export const luhnCheckDigit = first15 => {
  for (let d = 0; d <= 9; d++) if (luhn(first15 + d)) return String(d);
  return '0';
};

export const formatCard = v => String(v || '').replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

export const normalizeCard = v => {
  let d = String(v || '').replace(/\D/g, '').slice(0, 16);
  if (d.length === 16) d = d.slice(0, 15) + luhnCheckDigit(d.slice(0, 15));
  return d.replace(/(.{4})/g, '$1 ').trim();
};

export const formatExpiry = v => {
  const d = String(v || '').replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
};

const NAME_RE = /^[\p{L}-]{2,}$/u;
const HOLDER_RE = /^[\p{L} ]{5,}$/u;

export const V = {
  req: m => v => (v ? '' : m),
  min: (n, m) => v => (v.length >= n ? '' : m),
  email: m => v => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : m),
  letters: m => v => (NAME_RE.test(v) ? '' : m),
  card: m => v => { const d = v.replace(/\s/g, ''); return /^\d{16}$/.test(d) && luhn(d) ? '' : m; },
  holder: m => v => (HOLDER_RE.test(v) ? '' : m),
  expiry: m => v => {
    const p = v.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!p) return m;
    const end = new Date(2000 + +p[2], +p[1], 0, 23, 59, 59);
    return end >= new Date() ? '' : 'Срок действия карты истёк';
  },
  cvv: m => v => (/^\d{3}$/.test(v) ? '' : m),
  range: (a, b, m) => v => { const n = +v; return Number.isInteger(n) && n >= a && n <= b ? '' : m; },
  futureDate: m => v => (v >= isoLocal(new Date()) ? '' : m)
};

export function validate(values, rules) {
  const errors = {};
  for (const [key, fns] of Object.entries(rules)) {
    for (const fn of fns) {
      const msg = fn(String(values[key] ?? '').trim());
      if (msg) { errors[key] = msg; break; }
    }
  }
  return errors;
}