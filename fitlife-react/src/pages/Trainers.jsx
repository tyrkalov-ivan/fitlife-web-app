import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';

const bucket = (years, mode) =>
  mode === 'lt3' ? years < 3 : mode === 'mid' ? years >= 3 && years <= 5 : mode === 'gt5' ? years > 5 : true;

export default function Trainers() {
  const { DATA } = useStore();
  const [f, setF] = useState({ q: '', exp: '', sport: '' });
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }));

  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return DATA.trainers.filter(t =>
      (!q || t.name.toLowerCase().includes(q) || t.sport.toLowerCase().includes(q)) &&
      bucket(t.exp, f.exp) && (!f.sport || t.sport === f.sport));
  }, [f, DATA]);

  return (
    <div className="container">
      <h1 className="page-title">Найди свою мотивацию.</h1>
      <form className="filters filters-inline" onSubmit={e => e.preventDefault()}>
        <div className="filter-field">
          <label htmlFor="tq">Поиск</label>
          <input type="search" id="tq" value={f.q} onChange={set('q')} placeholder="По имени или виду спорта" />
        </div>
        <div className="filter-field">
          <label htmlFor="exp">Опыт</label>
          <select id="exp" value={f.exp} onChange={set('exp')}>
            <option value="">Любой</option><option value="lt3">До 3 лет</option>
            <option value="mid">3–5 лет</option><option value="gt5">Более 5 лет</option>
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="sport">Вид спорта</label>
          <select id="sport" value={f.sport} onChange={set('sport')}>
            <option value="">Все</option>
            {['Силовые', 'Йога', 'HIIT', 'Пилатес', 'Кроссфит', 'Сайкл'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      </form>

      <p className="count-line" aria-live="polite">Найдено тренеров: {rows.length}</p>
      <ul className="cards-3 trainer-list">
        {rows.length ? rows.map(t => (
          <li key={t.name}>
            <article className="card trainer">
              <h2>{t.name}</h2>
              <p className="trainer-rating">★ {t.rating} <span>({t.reviews} отзыва)</span></p>
              <p className="trainer-desc">{t.desc}</p>
              <p className="trainer-meta"><span>Опыт: {t.exp} лет</span> <span className="tag">{t.sport}</span></p>
            </article>
          </li>
        )) : (
          <li className="empty-row">Ничего не найдено. <button type="button" className="linklike" onClick={() => setF({ q: '', exp: '', sport: '' })}>Сбросить фильтры</button></li>
        )}
      </ul>
    </div>
  );
}