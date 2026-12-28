import { useEffect } from 'react';
import { useStore } from '../store.jsx';
import { isoLocal } from '../validate.js';

const DEMO_EMAIL = 'alexey@fitlife.com';

export default function Dashboard() {
  const { DATA, state, dropBooking, restoreBooking, toast } = useStore();

  useEffect(() => { if (!state.session) location.hash = '#/login'; }, [state.session]);
  if (!state.session) {
    return <div className="container narrow"><p className="page-sub" style={{ marginTop: 80 }}>Кабинет доступен после входа. Перенаправляю на форму входа…</p></div>;
  }

  const isDemo = state.session.email === DEMO_EMAIL;
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  const myName = state.session.name;
  const mine = (state.comments || []).filter(c => c.name && c.name.toLowerCase() === myName.toLowerCase());
  const history = state.history || [];
  const goal = isDemo ? (DATA.goal || { done: 0, target: 0 }) : (state.goal || { done: 0, target: 0 });
  const stats = isDemo ? { month: 12, hours: '9,5 ч', streak: '4 недели', weight: '80 кг' } : (state.stats || null);
  const membership = state.membership || null;
  const hasMembership = !!state.membershipUntil && !!membership;
  const until = hasMembership ? new Date(state.membershipUntil + 'T00:00:00') : null;
  const daysLeft = hasMembership ? Math.max(0, Math.ceil((until - now) / 86400000)) : 0;

  const onDrop = id => {
    const res = dropBooking(id); if (!res) return;
    toast(`Запись «${res.removed.title}» отменена`, 'warn', () => restoreBooking(res.idx, res.removed));
  };

  return (
    <div className="container narrow">
      <p className="date-line"><time dateTime={isoLocal(now)}>{fmt.charAt(0).toUpperCase() + fmt.slice(1)}</time></p>
      <h1 className="page-title">Твои усилия. Твой прогресс.</h1>
      <p className="page-sub">С возвращением, {myName.split(' ')[0]}!</p>

      <section className="membership">
        <h2>Мой абонемент</h2>
        {hasMembership ? (
          <>
            <p className="membership-plan">{membership.name} · ${membership.price}/мес</p>
            <dl className="membership-meta">
              <div><dt>Активен до</dt><dd><time dateTime={state.membershipUntil}>{new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(until)}</time></dd></div>
              <div><dt>Осталось дней</dt><dd>{daysLeft}</dd></div>
              <div><dt>Тренировок в этом месяце</dt><dd>{goal.done} из {goal.target}</dd></div>
            </dl>
            <a className="btn btn-dark" href="#/plans">Продлить или сменить абонемент →</a>
          </>
        ) : (
          <>
            <p className="membership-plan">Абонемент не оформлен</p>
            <p className="page-sub">Выбери тариф: Базовый, Безлимитный или Продвинутый. Оплата откроется для выбранного плана, и он появится здесь.</p>
            <a className="btn btn-primary" href="#/plans">Выбрать абонемент →</a>
          </>
        )}
      </section>

      <dl className="kpi-grid">
        <div className="card kpi"><dt>Тренировок за месяц</dt><dd>{stats ? stats.month : '—'}</dd></div>
        <div className="card kpi"><dt>Время тренировок</dt><dd>{stats ? stats.hours : '—'}</dd></div>
        <div className="card kpi"><dt>Серия тренировок</dt><dd>{stats ? stats.streak : '—'}</dd></div>
        <div className="card kpi"><dt>Рабочий вес (жим)</dt><dd>{stats ? stats.weight : '—'}</dd></div>
      </dl>

      <div className="dashboard-grid">
        <section className="card panel">
          <h2>Твои записи</h2>
          <ul className="booking-list">
            {(state.bookings || []).length ? (state.bookings || []).map(b => (
              <li className="booking" key={b.id}>
                <div className="booking-info">
                  <p className="booking-name">{b.title}</p>
                  <p className="booking-meta">{b.trainer} · {b.hall} {b.day}, {b.time}</p>
                </div>
                <span className="booking-actions">
                  <button type="button" title="Отменить запись" aria-label="Отменить запись" onClick={() => onDrop(b.id)}>✕</button>
                </span>
              </li>
            )) : <li className="empty-row">Активных записей нет. <a className="linklike" href="#/classes">Записаться на занятие</a></li>}
          </ul>
        </section>

        <section className="card panel">
          <h2>История тренировок</h2>
          <ul className="booking-list">
            {history.length ? history.map(h => (
              <li className="booking" key={h.bookingId || h.title + h.date}>
                <div className="booking-info">
                  <p className="booking-name">{h.title}</p>
                  <p className="booking-meta">{h.trainer} · <time dateTime={h.date}>{h.label || h.date}</time></p>
                </div>
                <span className={`badge ${h.status === 'ok' ? 'badge-ok' : 'badge-bad'}`}>{h.status === 'ok' ? '✓ Пройдено' : '✕ Отменено'}</span>
              </li>
            )) : <li className="empty-row">История появится после первых тренировок.</li>}
          </ul>
        </section>
      </div>

      <section className="card panel goal">
        <h2>{isDemo ? 'Заверши ноябрь на высоте' : 'Цель на месяц'}</h2>
        {goal.target > 0 ? (
          <>
            <progress max={goal.target} value={goal.done}>{goal.done} из {goal.target}</progress>
            <p className="goal-label">Цель на месяц: {goal.done} / {goal.target}</p>
          </>
        ) : (
          <p className="goal-label">Цель ещё не задана. Начни записываться на занятия, чтобы вести прогресс.</p>
        )}
        <blockquote className="coach-message">
          <p className="coach-title">Сообщение от тренера</p>
          <p>{mine.length ? `«${mine[mine.length - 1].text}»` : (isDemo ? DATA.coach : 'Пока нет сообщений от тренера.')}</p>
        </blockquote>
      </section>
    </div>
  );
}