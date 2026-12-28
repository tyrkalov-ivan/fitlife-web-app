import { useStore } from '../store.jsx';
import { PLANS } from '../plans.js';

const CSS = `
.plans-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;align-items:stretch;margin-top:32px}
@media(max-width:980px){.plans-grid{grid-template-columns:minmax(0,1fr)}}
.plans-grid .plan{display:flex;flex-direction:column;position:relative;padding:28px;min-width:0}
.plans-grid .plan-features{flex:1 1 auto}
.plans-grid .btn{margin-top:20px}
.plan-flag{position:absolute;top:20px;right:20px;background:#ff5a1f;color:#0c0c0c;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px}
.plan-selected{outline:2px solid #ff5a1f;outline-offset:2px}
.plan-current{color:#3ddc84;font-size:12px;font-weight:700;margin:0 0 8px}
`;

export default function PlansPage() {
  const { selectPlan, state } = useStore();
  const currentId = state.membership?.id || null;

  const choose = id => {
    selectPlan(id);
    location.hash = '#/payment';
  };

  return (
    <div className="container">
      <style>{CSS}</style>
      <h1 className="page-title">Твой рост начинается здесь.</h1>
      <p className="page-sub">Простые тарифы без вступительных взносов. Выбери абонемент — оплата откроется следующим шагом именно для него.</p>
      <div className="plans-grid">
        {PLANS.map(p => (
          <article key={p.id} className={`card plan${p.popular ? ' plan-featured' : ''}${state.selectedPlan === p.id ? ' plan-selected' : ''}`}>
            {p.popular ? <span className="plan-flag">Самый популярный</span> : null}
            {currentId === p.id ? <p className="plan-current">✓ Текущий абонемент</p> : null}
            <h2 className="plan-name">{p.name}</h2>
            <p className="plan-price"><span className="price">${p.price}</span> <span className="period">/мес</span></p>
            <ul className="plan-features">
              {p.features.map(f => <li key={f}>{f}</li>)}
            </ul>
            <button type="button" className={`btn btn-block ${p.popular ? 'btn-primary' : 'btn-outline'}`} onClick={() => choose(p.id)}>
              {currentId === p.id ? 'Продлить →' : 'Выбрать →'}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}