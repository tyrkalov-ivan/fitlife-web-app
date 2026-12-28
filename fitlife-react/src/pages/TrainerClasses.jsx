import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { isoLocal } from '../validate.js';

const WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const dayOf = iso => WD[new Date(iso + 'T00:00:00').getDay()];
const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');

const CSS = `
html{scrollbar-color:#ff5a1f #16181c}
html::-webkit-scrollbar{width:10px}
html::-webkit-scrollbar-track{background:#16181c}
html::-webkit-scrollbar-thumb{background:#ff5a1f;border-radius:10px;border:2px solid #16181c}
html::-webkit-scrollbar-thumb:hover{background:#ff7a45}
.tcc-wrap{max-width:1000px;margin:0 auto;padding:0 20px 80px;min-width:0}
.tcc-hero{text-align:center;margin:64px 0 36px}
.tcc-hero h1{color:#fff;font-size:clamp(28px,4vw,40px);font-weight:800;margin:0 0 14px;letter-spacing:-.02em;line-height:1.15;overflow-wrap:break-word}
.tcc-hero p{color:#9aa0a6;font-size:15px;margin:0}
.tcc-filters{background:#16181c;border:1px solid #23262b;border-radius:16px;padding:24px;margin:0 0 26px}
.tcc-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.tcc-span2{grid-column:span 2}
@media(max-width:860px){.tcc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.tcc-span2{grid-column:span 2}}
@media(max-width:520px){.tcc-grid{grid-template-columns:minmax(0,1fr)}.tcc-span2{grid-column:span 1}}
.tcc-field{min-width:0}
.tcc-label{display:block;color:#8b9096;font-size:11px;letter-spacing:.1em;text-transform:uppercase;margin:0 0 8px}
.tcc-input,.tcc-select{width:100%;box-sizing:border-box;background:#101215;border:1px solid #2a2e34;color:#fff;border-radius:10px;padding:11px 12px;font-size:14px;min-width:0;font-family:inherit;color-scheme:dark;transition:border-color .15s,box-shadow .15s}
.tcc-input::placeholder{color:#5b6167}
.tcc-input:focus,.tcc-select:focus{outline:none;border-color:#ff5a1f;box-shadow:0 0 0 3px rgba(255,90,31,.14)}
.tcc-reset{margin:18px 0 0;background:#1e2126;border:1px solid #2a2e34;color:#cfd3d8;border-radius:10px;padding:10px 16px;font-size:14px;cursor:pointer;transition:border-color .15s,color .15s}
.tcc-reset:hover{border-color:#ff5a1f;color:#fff}
.tcc-count{color:#8b9096;font-size:14px;margin:0 0 14px}
.tcc-list{display:flex;flex-direction:column;gap:14px}
.tcc-row{display:flex;align-items:center;gap:18px;background:#16181c;border:1px solid #23262b;border-radius:12px;padding:20px 22px;cursor:pointer;min-width:0;
  animation:tccIn .35s both;transition:border-color .18s,transform .18s,box-shadow .18s}
.tcc-row:hover{border-color:rgba(255,90,31,.55);transform:translateY(-2px);box-shadow:0 12px 28px rgba(0,0,0,.4)}
.tcc-row:focus-visible{outline:2px solid #ff5a1f;outline-offset:2px}
.tcc-row.is-cancelled{opacity:.6}
@keyframes tccIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.tcc-main{flex:1 1 auto;min-width:0}
.tcc-title{color:#fff;font-size:18px;font-weight:700;margin:0 0 10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tcc-row.is-cancelled .tcc-title{text-decoration:line-through;color:#9aa0a6}
.tcc-meta{display:flex;align-items:center;gap:22px;flex-wrap:wrap;color:#8b9096;font-size:14px;margin:0}
.tcc-meta span{white-space:nowrap}
.tcc-side{flex:0 0 auto;display:flex;align-items:center;gap:14px}
.tcc-seats{color:#9aa0a6;font-size:14px;white-space:nowrap}
.tcc-badge{font-size:12px;font-weight:700;padding:7px 12px;border-radius:999px;white-space:nowrap}
.tcc-badge.ok{color:#3ddc84;background:rgba(61,220,132,.12)}
.tcc-badge.warn{color:#ffc24b;background:rgba(255,194,75,.12)}
.tcc-badge.bad{color:#ff6b6b;background:rgba(255,107,107,.12)}
@media(max-width:640px){.tcc-row{flex-direction:column;align-items:flex-start;gap:12px}.tcc-side{width:100%;justify-content:space-between}}
.tcc-empty{border:1px dashed #2a2e34;border-radius:16px;padding:44px 24px;text-align:center;color:#8b9096}
.tcc-empty b{display:block;color:#fff;font-size:18px;margin:0 0 8px}
.tcc-scrim{position:fixed;inset:0;background:rgba(6,7,9,.72);backdrop-filter:blur(3px);z-index:60;animation:tccFade .2s both}
@keyframes tccFade{from{opacity:0}to{opacity:1}}
.tcc-drawer{position:fixed;top:0;right:0;height:100%;width:min(440px,100%);background:#141619;border-left:1px solid #23262b;z-index:61;display:flex;flex-direction:column;animation:tccSlide .26s cubic-bezier(.22,.7,.3,1) both}
@keyframes tccSlide{from{transform:translateX(24px);opacity:.4}to{transform:none;opacity:1}}
.tcc-dhead{padding:22px;border-bottom:1px solid #23262b;display:flex;align-items:flex-start;gap:12px}
.tcc-dhead h2{color:#fff;font-size:20px;font-weight:800;margin:0 0 6px;overflow-wrap:break-word}
.tcc-dhead p{color:#8b9096;font-size:13px;margin:0}
.tcc-close{margin-left:auto;flex:0 0 auto;width:34px;height:34px;border-radius:10px;background:#1e2126;border:1px solid #2a2e34;color:#cfd3d8;cursor:pointer;font-size:15px}
.tcc-close:hover{border-color:#ff6b6b;color:#ff6b6b}
.tcc-dbody{padding:22px;overflow-y:auto;flex:1;scrollbar-width:thin;scrollbar-color:#ff5a1f #1e2126}
.tcc-dbody::-webkit-scrollbar{width:9px}
.tcc-dbody::-webkit-scrollbar-track{background:#1e2126;border-radius:9px}
.tcc-dbody::-webkit-scrollbar-thumb{background:#ff5a1f;border-radius:9px}
.tcc-dbody::-webkit-scrollbar-thumb:hover{background:#ff7a45}
.tcc-trainer{display:flex;gap:12px;align-items:center;background:#181b20;border:1px solid #23262b;border-radius:12px;padding:14px;margin:0 0 18px}
.tcc-ava{flex:0 0 42px;width:42px;height:42px;border-radius:50%;background:#ff5a1f;color:#0c0c0c;font-weight:800;font-size:15px;display:grid;place-items:center}
.tcc-trainer b{color:#fff;display:block;font-size:15px}
.tcc-trainer span{color:#8b9096;font-size:12px}
.tcc-dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0 0 18px}
.tcc-dl div{background:#181b20;border:1px solid #23262b;border-radius:12px;padding:12px;min-width:0}
.tcc-dl dt{color:#8b9096;font-size:11px;letter-spacing:.06em;text-transform:uppercase}
.tcc-dl dd{color:#fff;font-size:17px;font-weight:700;margin:6px 0 0}
.tcc-bar{height:8px;border-radius:999px;background:#1e2126;overflow:hidden;margin:0 0 18px}
.tcc-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#ff5a1f,#ffc24b);transition:width .35s}
.tcc-fill.is-full{background:linear-gradient(90deg,#ff6b6b,#ff5a1f)}
.tcc-days{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 18px}
.tcc-day{font-size:12px;font-weight:700;color:#cfd3d8;background:#1e2126;border:1px solid #2a2e34;border-radius:8px;padding:5px 10px}
.tcc-day.is-off{color:#ff6b6b;border-color:rgba(255,107,107,.4);background:rgba(255,107,107,.08);text-decoration:line-through}
.tcc-desc{color:#8b9096;font-size:14px;line-height:1.65;margin:0}
`;

function statusOf(c, booked, cancelled) {
  if (cancelled) return { text: 'Отменено', cls: 'bad' };
  if (booked >= c.capacity) return { text: 'Мест нет', cls: 'bad' };
  if (booked > 0) return { text: 'Идёт набор', cls: 'warn' };
  return { text: 'Свободно', cls: 'ok' };
}

export default function TrainerClassesPage() {
  const { state, DATA, bookedOf } = useStore();
  const [q, setQ] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState('');
  const [trainer, setTrainer] = useState('');
  const [hall, setHall] = useState('');
  const [day, setDay] = useState('');
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    if (!state.session) location.hash = '#/login';
    else if (state.session.role !== 'trainer') location.hash = '#/dashboard';
  }, [state.session]);

  useEffect(() => {
    if (!openId) return;
    const onKey = e => { if (e.key === 'Escape') setOpenId(null); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [openId]);

  const types = useMemo(() => [...new Set(DATA.classes.map(c => c.type))].sort((a, b) => a.localeCompare(b, 'ru')), [DATA.classes]);
  const trainers = useMemo(() => [...new Set(DATA.classes.map(c => c.trainer))].sort((a, b) => a.localeCompare(b, 'ru')), [DATA.classes]);
  const halls = useMemo(() => [...new Set(DATA.classes.map(c => c.hall))].sort((a, b) => a.localeCompare(b, 'ru')), [DATA.classes]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const wantedDay = day || (date ? dayOf(date) : '');
    return DATA.classes
      .filter(c => !wantedDay || (c.days || []).includes(wantedDay))
      .filter(c => !type || c.type === type)
      .filter(c => !trainer || c.trainer === trainer)
      .filter(c => !hall || c.hall === hall)
      .filter(c => !needle || `${c.title} ${c.type} ${c.trainer} ${c.hall}`.toLowerCase().includes(needle))
      .map(c => {
        const booked = bookedOf(c);
        const cancelled = wantedDay
          ? !!state.cancelled[`${wantedDay}|${c.id}`]
          : (c.days || []).length > 0 && (c.days || []).every(d => state.cancelled[`${d}|${c.id}`]);
        return { ...c, booked, free: Math.max(0, c.capacity - booked), cancelled };
      })
      .sort((a, b) => a.time.localeCompare(b.time) || a.title.localeCompare(b.title, 'ru'));
  }, [DATA.classes, q, date, type, trainer, hall, day, state.cancelled, bookedOf]);

  const open = rows.find(c => c.id === openId) || null;
  const openTrainer = open ? DATA.trainers.find(t => t.name === open.trainer) : null;
  const reset = () => { setQ(''); setDate(''); setType(''); setTrainer(''); setHall(''); setDay(''); };

  if (!state.session || state.session.role !== 'trainer') {
    return <div className="tcc-wrap"><style>{CSS}</style><p className="tcc-empty"><b>Раздел для тренера</b>Перенаправляю…</p></div>;
  }

  return (
    <div className="tcc-wrap">
      <style>{CSS}</style>

      <header className="tcc-hero">
        <h1>Занятия клуба</h1>
        <p>Полное расписание клуба: тренеры, залы и свободные места</p>
      </header>

      <section className="tcc-filters" aria-label="Фильтры каталога">
        <div className="tcc-grid">
          <div className="tcc-field tcc-span2">
            <label className="tcc-label" htmlFor="tcc-q">Поиск</label>
            <input id="tcc-q" className="tcc-input" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Название занятия..." />
          </div>
          <div className="tcc-field tcc-span2">
            <label className="tcc-label" htmlFor="tcc-date">Дата</label>
            <input id="tcc-date" className="tcc-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="tcc-field">
            <label className="tcc-label" htmlFor="tcc-type">Тип занятия</label>
            <select id="tcc-type" className="tcc-select" value={type} onChange={e => setType(e.target.value)}>
              <option value="">Все типы</option>
              {types.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="tcc-field">
            <label className="tcc-label" htmlFor="tcc-trainer">Тренер</label>
            <select id="tcc-trainer" className="tcc-select" value={trainer} onChange={e => setTrainer(e.target.value)}>
              <option value="">Все тренеры</option>
              {trainers.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="tcc-field">
            <label className="tcc-label" htmlFor="tcc-hall">Зал</label>
            <select id="tcc-hall" className="tcc-select" value={hall} onChange={e => setHall(e.target.value)}>
              <option value="">Все залы</option>
              {halls.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div className="tcc-field">
            <label className="tcc-label" htmlFor="tcc-day">День</label>
            <select id="tcc-day" className="tcc-select" value={day} onChange={e => setDay(e.target.value)}>
              <option value="">Любой день</option>
              {WEEK.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <button type="button" className="tcc-reset" onClick={reset}>Сбросить фильтры</button>
      </section>

      <p className="tcc-count">Найдено занятий: {rows.length}</p>

      {rows.length ? (
        <div className="tcc-list">
          {rows.map((c, i) => {
            const st = statusOf(c, c.booked, c.cancelled);
            return (
              <article
                key={c.id}
                className={'tcc-row' + (c.cancelled ? ' is-cancelled' : '')}
                style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}
                role="button"
                tabIndex={0}
                aria-label={`Подробнее о занятии ${c.title}`}
                onClick={() => setOpenId(c.id)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpenId(c.id); } }}
              >
                <div className="tcc-main">
                  <h2 className="tcc-title">{c.title}</h2>
                  <p className="tcc-meta">
                    <span>{(c.days || []).join(', ')} · {c.time}</span>
                    <span>{c.trainer}</span>
                    <span>{c.hall}</span>
                  </p>
                </div>
                <div className="tcc-side">
                  <span className="tcc-seats">{c.booked}/{c.capacity} мест</span>
                  <span className={'tcc-badge ' + st.cls}>{st.text}</span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="tcc-empty">
          <b>Ничего не найдено</b>
          Под текущие фильтры не подходит ни одно занятие.
          <div style={{ marginTop: 16 }}><button type="button" className="tcc-reset" style={{ margin: 0 }} onClick={reset}>Сбросить фильтры</button></div>
        </div>
      )}

      {open ? (
        <>
          <div className="tcc-scrim" onClick={() => setOpenId(null)} />
          <aside className="tcc-drawer" role="dialog" aria-modal="true" aria-label={`Занятие ${open.title}`}>
            <div className="tcc-dhead">
              <div style={{ minWidth: 0 }}>
                <h2>{open.title}</h2>
                <p>{open.type} · {open.time} · {open.hall}</p>
              </div>
              <button type="button" className="tcc-close" onClick={() => setOpenId(null)} aria-label="Закрыть">✕</button>
            </div>
            <div className="tcc-dbody">
              <div className="tcc-trainer">
                <span className="tcc-ava">{initials(open.trainer)}</span>
                <div style={{ minWidth: 0 }}>
                  <b>{open.trainer}</b>
                  <span>{openTrainer ? `${openTrainer.sport} · стаж ${openTrainer.exp} лет · ★ ${openTrainer.rating}` : 'Тренер занятия'}</span>
                </div>
              </div>
              <dl className="tcc-dl">
                <div><dt>Вместимость</dt><dd>{open.capacity}</dd></div>
                <div><dt>Занято</dt><dd>{open.booked}</dd></div>
                <div><dt>Свободно</dt><dd>{open.free}</dd></div>
                <div><dt>Заполненность</dt><dd>{Math.min(100, Math.round((open.booked / open.capacity) * 100))}%</dd></div>
              </dl>
              <div className="tcc-bar"><div className={'tcc-fill' + (open.booked >= open.capacity ? ' is-full' : '')} style={{ width: `${Math.min(100, Math.round((open.booked / open.capacity) * 100))}%` }} /></div>
              <p className="tcc-label">Дни проведения</p>
              <div className="tcc-days">
                {(open.days || []).map(d => (
                  <span key={d} className={'tcc-day' + (state.cancelled[`${d}|${open.id}`] ? ' is-off' : '')}>
                    {d}{state.cancelled[`${d}|${open.id}`] ? ' · отменено' : ''}
                  </span>
                ))}
              </div>
              {openTrainer?.desc ? <p className="tcc-desc">{openTrainer.desc}</p> : null}
            </div>
          </aside>
        </>
      ) : null}
    </div>
  );
}