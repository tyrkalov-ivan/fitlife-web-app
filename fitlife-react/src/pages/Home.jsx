import { useState } from 'react';
import Slider from '../components/Slider.jsx';

const FAQ = [
  ['Можно ли заморозить абонемент?', 'Да, до 14 дней в году, предупредив за 3 дня.'],
  ['Есть ли вступительный взнос?', 'Нет. Мы отменили вступительные взносы.'],
  ['Как проходит пробное занятие?', 'Первое занятие бесплатно. Тренер подберёт программу.'],
  ['Можно ли вернуть деньги?', 'В течение 7 дней — 100% возврат.']
];

const PLANS = [
  { name: 'Базовый', price: '$39', featured: false, features: ['24/7 доступ в зал', 'Помощь в зоне силовых', 'Приложение FitLife', 'Бесплатные вводные занятия'] },
  { name: 'Безлимитный', price: '$69', featured: true, features: ['Всё из тарифа Базовый', 'Неограниченные групповые', 'Приоритетная запись', 'Консультации с тренером'] },
  { name: 'Продвинутый', price: '$119', featured: false, features: ['Всё из тарифа Безлимитный', '4 персональных тренировки', 'План питания', 'Реабилитация и восстановление'] }
];

export default function Home() {
  const [open, setOpen] = useState(0);
  return (
    <>
      <section className="hero container">
        <h1>Построй своё тело</h1>
        <p className="lead">Профессиональный коучинг. Сообщество, которое невозможно остановить.<br />Всё, что вам нужно, чтобы стать сильнее.</p>
        <p className="rating"><span className="stars" aria-hidden="true">★★★★★</span> 4.9/5 на основе 380 участников</p>
        <a className="btn btn-primary btn-lg" href="#/register">Начать бесплатно →</a>
      </section>

      <section className="container" aria-label="Показатели клуба">
        <dl className="stats-grid">
          <div className="stat"><dt>Уникальных программ</dt><dd>50+</dd></div>
          <div className="stat"><dt>Опытных тренеров</dt><dd>12</dd></div>
          <div className="stat"><dt>Участников</dt><dd>1 200+</dd></div>
          <div className="stat"><dt>Доступ к залу</dt><dd>24/7</dd></div>
        </dl>
      </section>

      <section className="container section">
        <h2>Твои цели. Наш план.</h2>
        <p className="section-sub">Каким бы ни было твоё представление о силе — здесь для неё найдётся место.</p>
        <div className="cards-3">
          <article className="card"><h3>Сила и выносливость</h3><p>Накачай мышцы и стань сильнее. Тренировки под руководством экспертов.</p></article>
          <article className="card"><h3>Гибкость и мобильность</h3><p>Высокая энергия, гибкость на всю жизнь.</p></article>
          <article className="card"><h3>Йога и баланс</h3><p>Дыхание, медитация и работа с телом.</p></article>
        </div>
      </section>

      <section className="container section">
        <h2>Твой рост начинается здесь.</h2>
        <p className="section-sub">Простые тарифы без вступительных взносов.</p>
        <div className="cards-3 pricing">
          {PLANS.map(p => (
            <article key={p.name} className={`card plan${p.featured ? ' plan-featured' : ''}`}>
              <h3 className="plan-name">{p.name}</h3>
              {p.featured && <p className="plan-badge">Самый популярный</p>}
              <p className="plan-price"><span className="price">{p.price}</span> <span className="period">/мес</span></p>
              <ul className="plan-features">{p.features.map(f => <li key={f}>{f}</li>)}</ul>
              <a className={`btn btn-block ${p.featured ? 'btn-primary' : 'btn-outline'}`} href="#/payment">Выбрать →</a>
            </article>
          ))}
        </div>
      </section>

      <section className="container section">
        <h2 className="center">Частые вопросы об абонементах</h2>
        <div className="faq">
          {FAQ.map(([q, a], i) => (
            <div key={q} className={`faq-item${open === i ? ' open' : ''}`}>
              <h3>
                <button type="button" className="faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}</button>
              </h3>
              {open === i && <p className="faq-a">{a}</p>}
            </div>
          ))}
        </div>
        <Slider />
      </section>
    </>
  );
}