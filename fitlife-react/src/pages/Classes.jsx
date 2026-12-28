import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';

const EMPTY = { q: '', date: '', type: '', trainer: '', hall: '', day: '' };
const WD_FULL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

const fmtDate = iso =>
  new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso + 'T00:00:00'));

export default function Classes() {
  const { DATA, state, bookedOf, book, unbook, toast } = useStore();
  const [f, setF] = useState(EMPTY);
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }));

  const weekdayOf = iso => {
    if (!iso || !DATA.week?.length) return '';
    const d = new Date(iso + 'T00:00:00');
    return DATA.week[d.getDay() === 0 ? 6 : d.getDay() - 1];
  };

  /* выбор даты автоматически подставляет соответствующий день недели */
  const onDate = e => {
    const v = e.target.value;
    setF(prev => ({ ...prev, date: v, day: v ? weekdayOf(v) : prev.day }));
  };

  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const wd = f.date ? weekdayOf(f.date) : '';
    return DATA.classes.filter(c =>
      (!q || c.title.toLowerCase().includes(q)) &&
      (!wd || c.days.includes(wd)) &&
      (!f.type || c.type === f.type) &&
      (!f.trainer || c.trainer === f.trainer) &&
      (!f.hall || c.hall === f.hall) &&
      (!f.day || c.days.includes(f.day)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, DATA]);

  const onBook = c => { book(c.id); toast(`Вы записаны на «${c.title}»`, 'ok', () => unbook(c.id)); };
  const onUnbook = c => { unbook(c.id); toast(`Запись на «${c.title}» отменена`, 'warn'); };

  return (
    <div className="container">
      <h1 className="page-title">Занятия клуба</h1>
      <p className="page-sub">Выбери подходящее занятие и запишись онлайн</p>

      <form className="filters" onSubmit={e => e.preventDefault()}>
        <div className="form-row">
          <div className="filter-field">
            <label htmlFor="q">Поиск</label>
            <input type="search" id="q" value={f.q} onChange={set('q')} placeholder="Название занятия..." />
          </div>
          <div className="filter-field">
            <label htmlFor="date">Дата</label>
            <input type="date" id="date" value={f.date} onChange={onDate} />
          </div>
        </div>
        <div className="filters-row">
          <div className="filter-field">
            <label htmlFor="type">Тип занятия</label>
            <select id="type" value={f.type} onChange={set('type')}>
              <option value="">Все типы</option>
              {['Йога', 'Силовые', 'HIIT', 'Пилатес', 'Кроссфит', 'Сайкл'].map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="trainer">Тренер</label>
            <select id="trainer" value={f.trainer} onChange={set('trainer')}>
              <option value="">Все тренеры</option>
              {DATA.trainers.map(t => <option key={t.name}>{t.name}</option>)}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="hall">Зал</label>
            <select id="hall" value={f.hall} onChange={set('hall')}>
              <option value="">Все залы</option>
              {['Зал йоги', 'Силовой зал', 'Кроссфит зона', 'Студия B', 'Кардио-зал'].map(h => <option key={h}>{h}</option>)}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="day">День</label>
            <select id="day" value={f.day} onChange={set('day')}>
              <option value="">Любой день</option>
              {DATA.week.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => setF(EMPTY)}>Сбросить фильтры</button>
      </form>

      <p className="count-line" aria-live="polite">
        {f.date
          ? `Занятия на ${fmtDate(f.date)}, ${WD_FULL[new Date(f.date + 'T00:00:00').getDay()]}: ${rows.length}`
          : `Найдено занятий: ${rows.length}`}
      </p>

      <table className="classes-table">
        <caption className="visually-hidden">Расписание занятий клуба</caption>
        <thead>
          <tr><th scope="col">Занятие</th><th scope="col">Расписание</th><th scope="col">Тренер</th><th scope="col">Зал</th><th scope="col">Места</th><th scope="col">Запись</th></tr>
        </thead>
        <tbody>
          {rows.length ? rows.map(c => {
            const b = bookedOf(c), mine = state.mine.includes(c.id), full = b >= c.capacity;
            return (
              <tr key={c.id}>
                <th scope="row">{c.title}</th>
                <td>{c.days.join(', ')} · {c.time}</td>
                <td>{c.trainer}</td>
                <td>{c.hall}</td>
                <td className="places">{b}/{c.capacity} мест</td>
                <td>
                  {mine
                    ? <button type="button" className="btn btn-outline btn-sm" onClick={() => onUnbook(c)}>Записано ✓</button>
                    : full
                      ? <button type="button" className="btn btn-outline btn-sm" disabled>Мест нет</button>
                      : <button type="button" className="btn btn-primary btn-sm" onClick={() => onBook(c)}>Записаться →</button>}
                </td>
              </tr>
            );
          }) : (
            <tr className="empty-row">
              <td>
                {f.date ? `На ${fmtDate(f.date)} занятий не найдено. ` : 'Ничего не найдено. '}
                <button type="button" className="linklike" onClick={() => setF(EMPTY)}>Сбросить фильтры</button>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}