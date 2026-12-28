import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { api } from '../api.js';
import { isoLocal } from '../validate.js';

const WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const dayOf = iso => WD[new Date(iso + 'T00:00:00').getDay()];
const shift = (iso, delta) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + delta); return isoLocal(d); };
const prettyDate = iso => new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso + 'T00:00:00'));
const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const nowHM = () => new Date().toTimeString().slice(0, 5);

const CSS = `
.tc-wrap{max-width:1200px;margin:0 auto;padding:0 20px 72px;min-width:0}
.tc-hero{text-align:center;margin:56px 0 32px}
.tc-hero h1{color:#fff;font-size:clamp(26px,3.4vw,38px);font-weight:800;margin:0 0 12px;letter-spacing:-.02em;line-height:1.2;overflow-wrap:break-word}
.tc-hero p{color:#9aa0a6;font-size:15px;margin:0}
.tc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;align-items:start}
.tc-grid + .tc-grid{margin-top:24px}
@media(max-width:900px){.tc-grid{grid-template-columns:minmax(0,1fr)}}
.tc-card{background:#16181c;border:1px solid #23262b;border-radius:16px;padding:24px;min-width:0}
.tc-card>h2{color:#fff;font-size:20px;font-weight:700;margin:0 0 16px}
.tc-datebar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 8px}
.tc-chip{background:#1e2126;border:1px solid #2a2e34;color:#cfd3d8;border-radius:10px;padding:8px 12px;font-size:13px;line-height:1;cursor:pointer;transition:border-color .15s,color .15s,background .15s}
.tc-chip:hover{border-color:#ff5a1f;color:#fff}
.tc-chip.is-active{background:#ff5a1f;border-color:#ff5a1f;color:#0c0c0c;font-weight:700}
.tc-dateinput{background:#1e2126;border:1px solid #2a2e34;color:#fff;border-radius:10px;padding:7px 10px;font-size:13px;color-scheme:dark;flex:0 1 150px;min-width:120px}
.tc-dateinput:focus{outline:none;border-color:#ff5a1f}
.tc-dateline{color:#8b9096;font-size:13px;flex:1 1 100%;margin:2px 0 0}
.tc-scroll{max-height:430px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#ff5a1f #1e2126;padding-right:4px}
.tc-scroll::-webkit-scrollbar{width:8px}
.tc-scroll::-webkit-scrollbar-track{background:#1e2126;border-radius:8px}
.tc-scroll::-webkit-scrollbar-thumb{background:#ff5a1f;border-radius:8px}
.tc-scroll::-webkit-scrollbar-thumb:hover{background:#ff7a45}
.tc-row{display:flex;align-items:center;gap:12px;padding:14px 0;border-top:1px solid #23262b;min-width:0}
.tc-row:first-child{border-top:0}
.tc-daytag{flex:0 0 auto;font-size:11px;font-weight:700;color:#cfd3d8;background:#1e2126;border:1px solid #2a2e34;border-radius:8px;padding:4px 8px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tc-time{color:#ff5a1f;font-weight:700;font-size:15px;flex:0 0 50px}
.tc-row.is-cancelled .tc-time{color:#8a4a3a}
.tc-main{flex:1 1 auto;min-width:0}
.tc-title{color:#fff;font-weight:700;font-size:15px;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tc-row.is-cancelled .tc-title{color:#8b9096;text-decoration:line-through}
.tc-sub{color:#8b9096;font-size:13px;margin:3px 0 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tc-badge{flex:0 0 auto;font-size:12px;font-weight:700;padding:6px 10px;border-radius:999px;white-space:nowrap}
.tc-badge.ok{color:#3ddc84;background:rgba(61,220,132,.12)}
.tc-badge.warn{color:#ffc24b;background:rgba(255,194,75,.12)}
.tc-badge.bad{color:#ff6b6b;background:rgba(255,107,107,.12)}
.tc-x{flex:0 0 auto;width:32px;height:32px;border-radius:8px;background:#1e2126;border:1px solid #2a2e34;color:#cfd3d8;cursor:pointer;display:grid;place-items:center;font-size:14px;line-height:1;transition:border-color .15s,color .15s}
.tc-x:hover{border-color:#ff6b6b;color:#ff6b6b}
.tc-x.restore:hover{border-color:#3ddc84;color:#3ddc84}
.tc-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:0 0 6px}
@media(max-width:560px){.tc-filters{grid-template-columns:minmax(0,1fr)}}
.tc-client{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #23262b;min-width:0}
.tc-client:first-child{border-top:0}
.tc-avatar{flex:0 0 40px;width:40px;height:40px;border-radius:50%;background:#ff5a1f;color:#0c0c0c;font-weight:800;display:grid;place-items:center;font-size:14px}
.tc-dash{border:1px dashed #ff5a1f;border-radius:16px;padding:24px;min-width:0;background:rgba(255,90,31,.02)}
.tc-dash>h2{color:#ff5a1f;font-size:16px;font-weight:700;margin:0 0 18px}
.tc-field{margin:0 0 14px;min-width:0}
.tc-label{display:block;color:#8b9096;font-size:11px;letter-spacing:.08em;text-transform:uppercase;margin:0 0 6px}
.tc-input,.tc-select,.tc-textarea{width:100%;box-sizing:border-box;background:#101215;border:1px solid #2a2e34;color:#fff;border-radius:10px;padding:10px 12px;font-size:14px;color-scheme:dark;min-width:0;font-family:inherit}
.tc-input:focus,.tc-select:focus,.tc-textarea:focus{outline:none;border-color:#ff5a1f}
.tc-textarea{resize:vertical;min-height:96px}
.tc-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
@media(max-width:560px){.tc-two{grid-template-columns:minmax(0,1fr)}}
.tc-btn{background:#ff5a1f;color:#0c0c0c;font-weight:700;border:0;border-radius:10px;padding:12px 18px;cursor:pointer;font-size:14px;transition:background .15s}
.tc-btn:hover{background:#ff7a45}
.tc-btn:disabled{opacity:.5;cursor:not-allowed}
.tc-empty{color:#8b9096;font-size:14px;padding:14px 0}
.tc-statgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin:0 0 24px}
@media(max-width:900px){.tc-statgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.tc-stat{background:#16181c;border:1px solid #23262b;border-radius:16px;padding:20px;min-width:0}
.tc-stat dt{color:#8b9096;font-size:13px}
.tc-stat dd{color:#fff;font-size:32px;font-weight:800;margin:6px 0 0}
`;

function statusOfDate(row, dateIso, cancelled) {
  if (cancelled) return { text: 'Отменено', cls: 'bad' };
  const today = isoLocal(new Date());
  const past = dateIso < today || (dateIso === today && row.time <= nowHM());
  return past ? { text: 'Подтверждено', cls: 'ok' } : { text: 'Ожидает', cls: 'warn' };
}
function statusOfCatalog(c) {
  const booked = c.booked ?? 0;
  if (booked >= c.capacity) return { text: 'Мест нет', cls: 'bad' };
  if (booked > 0) return { text: 'Идёт набор', cls: 'warn' };
  return { text: 'Свободно', cls: 'ok' };
}

export function TrainerCabinetPage() {
  const { state, DATA, addClass, addComment, refreshState, refreshData, toast } = useStore();
  const trainerName = state.session?.name || '';
  const today = isoLocal(new Date());
  const [date, setDate] = useState(today);
  const [view, setView] = useState('date');
  const [rows, setRows] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clientDate, setClientDate] = useState('');
  const [clientType, setClientType] = useState('');
  const [target, setTarget] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ type: '', hall: '', date: today, time: '09:00', capacity: 12 });
  const rowsSig = useRef('');
  const clientsSig = useRef('');

  const types = useMemo(() => [...new Set(DATA.classes.map(c => c.type))], [DATA.classes]);
  const halls = useMemo(() => [...new Set(DATA.classes.map(c => c.hall))], [DATA.classes]);
  const titles = useMemo(() => [...new Set(clients.map(c => c.title))], [clients]);
  const clientNames = useMemo(() => [...new Set([...clients.map(c => c.name), ...DATA.clients.map(c => c.name)])], [clients, DATA.clients]);
  const effType = form.type || types[0] || '';
  const effHall = form.hall || halls[0] || '';

  const catalog = useMemo(() => DATA.classes
    .filter(c => c.trainer === trainerName)
    .map(c => ({ ...c, openDays: (c.days || []).filter(d => !state.cancelled[`${d}|${c.id}`]) }))
    .filter(c => c.openDays.length)
    .sort((a, b) => a.time.localeCompare(b.time) || a.title.localeCompare(b.title, 'ru')),
  [DATA.classes, trainerName, state.cancelled]);

  const loadSchedule = useCallback(async (d, silent) => {
    if (!silent) setLoading(true);
    try {
      const r = await api.get('/schedule?day=' + encodeURIComponent(dayOf(d)));
      const sig = JSON.stringify(r);
      if (sig !== rowsSig.current) { rowsSig.current = sig; setRows(r); }
    } catch { if (!silent) { rowsSig.current = ''; setRows([]); } }
    finally { if (!silent) setLoading(false); }
  }, []);
  const loadClients = useCallback(async silent => {
    try {
      const r = await api.get('/trainer/clients?name=' + encodeURIComponent(trainerName));
      const sig = JSON.stringify(r);
      if (sig !== clientsSig.current) { clientsSig.current = sig; setClients(r); }
    } catch { if (!silent) { clientsSig.current = ''; setClients([]); } }
  }, [trainerName]);

  useEffect(() => { if (!state.session) location.hash = '#/login'; }, [state.session]);
  useEffect(() => { if (view === 'date') { rowsSig.current = ''; loadSchedule(date, false); } else setLoading(false); }, [view, date, loadSchedule]);
  useEffect(() => { loadClients(false); }, [loadClients]);
  useEffect(() => {
    const iv = setInterval(() => {
      if (view === 'date') loadSchedule(date, true);
      loadClients(true);
    }, 10000);
    return () => clearInterval(iv);
  }, [view, date, loadSchedule, loadClients]);

  const visibleClients = useMemo(() => clients.filter(c =>
    (!clientDate || c.day === dayOf(clientDate)) && (!clientType || c.title === clientType)
  ), [clients, clientDate, clientType]);

  const toggleCancel = async row => {
    const cancelled = !!state.cancelled[row.key];
    try {
      await api.patch('/schedule/' + encodeURIComponent(row.key), { cancelled: !cancelled, email: state.session?.email });
      toast(cancelled ? `Занятие «${row.title}» восстановлено` : `Занятие «${row.title}» отменено, записи клиентов сняты`, cancelled ? 'ok' : 'warn');
      await Promise.all([loadSchedule(date, true), loadClients(true), refreshState(), refreshData()]);
    } catch (e) { toast(e.message, 'danger'); }
  };

  const cancelWholeClass = async c => {
    try {
      for (const d of c.openDays) {
        await api.patch('/schedule/' + encodeURIComponent(`${d}|${c.id}`), { cancelled: true, email: state.session?.email });
      }
      toast(`Занятие «${c.title}» отменено во все дни (${c.openDays.join(', ')}), записи клиентов сняты`, 'warn');
      await Promise.all([loadClients(true), refreshState(), refreshData()]);
    } catch (e) { toast(e.message, 'danger'); }
  };

  const createClass = async e => {
    e.preventDefault();
    if (!effType || !effHall) { toast('Выберите тип занятия и зал', 'danger'); return; }
    if (!form.date) { toast('Укажите дату занятия', 'danger'); return; }
    if (form.date < today) { toast('Нельзя создать занятие в прошлом', 'danger'); return; }
    if (form.date === today && form.time <= nowHM()) { toast('Это время уже прошло сегодня', 'danger'); return; }
    try {
      await addClass({ day: dayOf(form.date), date: form.date, time: form.time, title: effType, hall: effHall, capacity: Number(form.capacity), trainer: trainerName });
      toast(`Занятие «${effType}» создано на ${prettyDate(form.date)}`, 'ok');
      setDate(form.date);
      await Promise.all([loadSchedule(form.date, true), refreshData()]);
    } catch (e2) { toast(e2.message, 'danger'); }
  };

  const sendComment = async e => {
    e.preventDefault();
    if (!target.trim()) { toast('Укажите клиента (ФИО)', 'danger'); return; }
    if (message.trim().length < 10) { toast('Комментарий не короче 10 символов', 'danger'); return; }
    try {
      await addComment({ name: target.trim(), text: message.trim() });
      toast(`Комментарий отправлен клиенту ${target.trim()}`, 'ok');
      setMessage('');
      await refreshState();
    } catch (e2) { toast(e2.message, 'danger'); }
  };

  if (!state.session) return <div className="tc-wrap"><p className="tc-empty">Кабинет тренера доступен после входа…</p></div>;

  return (
    <div className="tc-wrap">
      <style>{CSS}</style>
      <header className="tc-hero">
        <h1>Твои клиенты. Твоё расписание.</h1>
        <p>Управляй записями, создавай и отменяй занятия</p>
      </header>

      <div className="tc-grid">
        <section className="tc-card">
          <h2>Мои занятия</h2>
          <div className="tc-datebar">
            <button type="button" className="tc-chip" onClick={() => setDate(shift(date, -1))} aria-label="Предыдущий день">‹</button>
            <input type="date" className="tc-dateinput" value={date} onChange={e => e.target.value && setDate(e.target.value)} aria-label="Дата расписания" />
            <button type="button" className="tc-chip" onClick={() => setDate(shift(date, 1))} aria-label="Следующий день">›</button>
            <button type="button" className={'tc-chip' + (date === today && view === 'date' ? ' is-active' : '')} onClick={() => { setDate(today); setView('date'); }}>Сегодня</button>
            <button type="button" className={'tc-chip' + (view === 'all' ? ' is-active' : '')} onClick={() => setView(view === 'all' ? 'date' : 'all')}
              aria-pressed={view === 'all'}>{view === 'all' ? 'По дате' : 'Все занятия'}</button>
            <p className="tc-dateline">{view === 'all' ? `Все занятия тренера · ${catalog.length} · отменённые скрыты` : prettyDate(date)}</p>
          </div>
          <div className="tc-scroll">
            {view === 'date' ? (
              loading ? <p className="tc-empty">Загрузка расписания…</p> :
                rows.length ? rows.map(row => {
                  const cancelled = !!state.cancelled[row.key];
                  const st = statusOfDate(row, date, cancelled);
                  return (
                    <div className={'tc-row' + (cancelled ? ' is-cancelled' : '')} key={row.key}>
                      <span className="tc-time">{row.time}</span>
                      <div className="tc-main">
                        <p className="tc-title">{row.title}</p>
                        <p className="tc-sub">{row.hall}</p>
                      </div>
                      <span className={'tc-badge ' + st.cls}>{row.booked}/{row.capacity} {st.text}</span>
                      <button type="button" className={'tc-x' + (cancelled ? ' restore' : '')}
                        title={cancelled ? 'Восстановить занятие' : 'Отменить занятие'}
                        aria-label={cancelled ? 'Восстановить занятие' : 'Отменить занятие'}
                        onClick={() => toggleCancel(row)}>{cancelled ? '↺' : '✕'}</button>
                    </div>
                  );
                }) : <p className="tc-empty">На эту дату занятий нет.</p>
            ) : (
              catalog.length ? catalog.map(c => {
                const st = statusOfCatalog(c);
                return (
                  <div className="tc-row" key={c.id}>
                    <span className="tc-daytag" title={c.openDays.join(', ')}>{c.openDays.join(' · ')}</span>
                    <span className="tc-time">{c.time}</span>
                    <div className="tc-main">
                      <p className="tc-title">{c.title}</p>
                      <p className="tc-sub">{c.hall}</p>
                    </div>
                    <span className={'tc-badge ' + st.cls}>{c.booked}/{c.capacity} {st.text}</span>
                    <button type="button" className="tc-x" title="Отменить занятие во все дни"
                      aria-label="Отменить занятие во все дни" onClick={() => cancelWholeClass(c)}>✕</button>
                  </div>
                );
              }) : <p className="tc-empty">У вас пока нет активных занятий.</p>
            )}
          </div>
        </section>

        <section className="tc-card">
          <h2>Клиенты</h2>
          <div className="tc-filters">
            <div className="tc-field">
              <label className="tc-label" htmlFor="tc-client-date">Дата:</label>
              <input id="tc-client-date" type="date" className="tc-input" value={clientDate} onChange={e => setClientDate(e.target.value)} />
            </div>
            <div className="tc-field">
              <label className="tc-label" htmlFor="tc-client-type">Тип занятия:</label>
              <select id="tc-client-type" className="tc-select" value={clientType} onChange={e => setClientType(e.target.value)}>
                <option value="">Все типы</option>
                {titles.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="tc-scroll">
            {visibleClients.length ? visibleClients.map(c => (
              <div className="tc-client" key={c.bookingId}>
                <span className="tc-avatar">{initials(c.name)}</span>
                <div className="tc-main">
                  <p className="tc-title">{c.name}</p>
                  <p className="tc-sub">{c.title} · {c.time}</p>
                </div>
                <span className={'tc-badge ' + (c.cancelled ? 'bad' : 'ok')}>{c.cancelled ? 'Отменено' : 'Записан'}</span>
              </div>
            )) : <p className="tc-empty">Пока никто не записался на ваши занятия.</p>}
          </div>
        </section>
      </div>

      <div className="tc-grid">
        <section className="tc-dash">
          <h2>+ Создать новое занятие</h2>
          <form onSubmit={createClass}>
            <div className="tc-two">
              <div className="tc-field">
                <label className="tc-label" htmlFor="tc-type">Тип занятия:</label>
                <select id="tc-type" className="tc-select" value={effType} onChange={e => setForm({ ...form, type: e.target.value })}>
                  {types.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="tc-field">
                <label className="tc-label" htmlFor="tc-hall">Зал:</label>
                <select id="tc-hall" className="tc-select" value={effHall} onChange={e => setForm({ ...form, hall: e.target.value })}>
                  {halls.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            </div>
            <div className="tc-two">
              <div className="tc-field">
                <label className="tc-label" htmlFor="tc-date">Дата:</label>
                <input id="tc-date" type="date" className="tc-input" min={today} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </div>
              <div className="tc-field">
                <label className="tc-label" htmlFor="tc-time">Время:</label>
                <input id="tc-time" type="time" className="tc-input" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} />
              </div>
            </div>
            <div className="tc-field">
              <label className="tc-label" htmlFor="tc-cap">Макс. участников:</label>
              <input id="tc-cap" type="number" min="1" max="50" className="tc-input" value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })} />
            </div>
            <button type="submit" className="tc-btn">Создать занятие →</button>
          </form>
        </section>

        <section className="tc-dash">
          <h2>+ Отправить комментарий клиенту</h2>
          <form onSubmit={sendComment}>
            <div className="tc-field">
              <label className="tc-label" htmlFor="tc-client">Клиент (ФИО):</label>
              <input id="tc-client" className="tc-input" list="tc-client-names" value={target} onChange={e => setTarget(e.target.value)} placeholder="Начните вводить ФИО..." autoComplete="off" />
              <datalist id="tc-client-names">
                {clientNames.map(n => <option key={n} value={n} />)}
              </datalist>
            </div>
            <div className="tc-field">
              <label className="tc-label" htmlFor="tc-msg">Комментарий:</label>
              <textarea id="tc-msg" className="tc-textarea" rows="4" value={message} onChange={e => setMessage(e.target.value)} placeholder="Текст комментария..." />
            </div>
            <button type="submit" className="tc-btn">Отправить комментарий →</button>
          </form>
        </section>
      </div>
    </div>
  );
}

export function TrainerStatsPage() {
  const { state } = useStore();
  const [clients, setClients] = useState([]);
  useEffect(() => {
    if (!state.session) { location.hash = '#/login'; return; }
    api.get('/trainer/clients?name=' + encodeURIComponent(state.session.name)).then(setClients).catch(() => setClients([]));
  }, [state.session]);
  const active = clients.filter(c => !c.cancelled).length;
  const cancelled = clients.filter(c => c.cancelled).length;
  const byClass = useMemo(() => {
    const m = {};
    for (const c of clients) m[c.title] = (m[c.title] || 0) + 1;
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [clients]);
  if (!state.session) return <div className="tc-wrap"><p className="tc-empty">Статистика доступна после входа…</p></div>;
  return (
    <div className="tc-wrap">
      <style>{CSS}</style>
      <header className="tc-hero">
        <h1>Статистика тренера</h1>
        <p>Записи, отмены и нагрузка по вашим занятиям</p>
      </header>
      <dl className="tc-statgrid">
        <div className="tc-stat"><dt>Активных записей</dt><dd>{active}</dd></div>
        <div className="tc-stat"><dt>Отменено</dt><dd>{cancelled}</dd></div>
        <div className="tc-stat"><dt>Всего записей</dt><dd>{clients.length}</dd></div>
        <div className="tc-stat"><dt>Занятий с записями</dt><dd>{byClass.length}</dd></div>
      </dl>
      <section className="tc-card">
        <h2>Записи по занятиям</h2>
        <div className="tc-scroll">
          {byClass.length ? byClass.map(([title, n]) => (
            <div className="tc-row" key={title}>
              <div className="tc-main"><p className="tc-title">{title}</p></div>
              <span className="tc-badge ok">{n}</span>
            </div>
          )) : <p className="tc-empty">Записей пока нет.</p>}
        </div>
      </section>
    </div>
  );
}