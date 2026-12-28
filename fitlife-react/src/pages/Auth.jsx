import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { Field, ctl } from '../components/Field.jsx';
import { validate, V, normalizeCard, formatExpiry } from '../validate.js';
import { planById } from '../plans.js';

function useForm(rules, onOk) {
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const set = k => e => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues(v => ({ ...v, [k]: val }));
    setErrors(er => { if (!er[k]) return er; const n = { ...er }; delete n[k]; return n; });
  };
  const submit = async e => {
    e.preventDefault();
    const errs = validate(values, rules);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    await onOk(values);
  };
  return { values, errors, set, submit };
}

export function LoginPage() {
  const { state, login, toast } = useStore();
  const form = useForm({
    email: [V.req('Введите эл. почту'), V.email('Некорректный формат эл. почты')],
    password: [V.req('Введите пароль'), V.min(6, 'Пароль не короче 6 символов')]
  }, async v => {
    try {
      const session = await login(v.email, v.password, !!v.remember);
      toast(`Вход выполнен: ${session.role === 'trainer' ? 'кабинет тренера' : 'личный кабинет'}`, 'ok');
      location.hash = session.role === 'trainer' ? '#/trainer' : '#/dashboard';
    } catch (e) { toast(e.message, 'danger'); }
  });
  return (
    <div className="auth">
      <h1>Добро пожаловать.</h1>
      <p className="auth-sub">Войди, чтобы продолжить.</p>
      <form className="auth-form" onSubmit={form.submit} noValidate>
        <Field id="email" label="Эл. почта:" error={form.errors.email}>
          <input type="email" id="email" className={ctl(form.errors.email)} value={form.values.email ?? state.rememberEmail ?? ''} onChange={form.set('email')} placeholder="ivan@gmail.com" />
        </Field>
        <Field id="password" label="Пароль:" error={form.errors.password}>
          <input type="password" id="password" className={ctl(form.errors.password)} value={form.values.password || ''} onChange={form.set('password')} />
        </Field>
        <p className="checkbox-field">
          <input type="checkbox" id="remember" checked={!!form.values.remember} onChange={form.set('remember')} />
          <label htmlFor="remember">Запомнить меня</label>
        </p>
        <button type="submit" className="btn btn-primary btn-block btn-lg">Войти →</button>
      </form>
      <p className="auth-switch">Впервые на FitLife? <a className="link" href="#/register">Создать аккаунт</a></p>
    </div>
  );
}

export function RegisterPage() {
  const { register, toast } = useStore();
  const form = useForm({
    fname: [V.req('Введите имя'), V.letters('Имя: только буквы, минимум 2')],
    lname: [V.req('Введите фамилию'), V.letters('Фамилия: только буквы, минимум 2')],
    email: [V.req('Введите эл. почту'), V.email('Некорректный формат эл. почты')],
    password: [V.req('Введите пароль'), V.min(6, 'Минимум 6 символов')]
  }, async v => {
    try {
      await register(v);
      toast('Аккаунт создан. Добро пожаловать в FitLife!', 'ok');
      location.hash = '#/dashboard';
    } catch (e) { toast(e.message, 'danger'); }
  });
  return (
    <div className="auth">
      <h1>Начни с FitLife.</h1>
      <p className="auth-sub">Одна экосистема. Твоё расписание, тренировки и прогресс — всё в одном месте.</p>
      <form className="auth-form" onSubmit={form.submit} noValidate>
        <Field id="fname" label="Имя:" error={form.errors.fname}>
          <input type="text" id="fname" className={ctl(form.errors.fname)} value={form.values.fname || ''} onChange={form.set('fname')} placeholder="Иван" />
        </Field>
        <Field id="lname" label="Фамилия:" error={form.errors.lname}>
          <input type="text" id="lname" className={ctl(form.errors.lname)} value={form.values.lname || ''} onChange={form.set('lname')} placeholder="Иванов" />
        </Field>
        <Field id="email" label="Эл. почта:" error={form.errors.email}>
          <input type="email" id="email" className={ctl(form.errors.email)} value={form.values.email || ''} onChange={form.set('email')} placeholder="ivan@gmail.com" />
        </Field>
        <Field id="password" label="Пароль:" error={form.errors.password}>
          <input type="password" id="password" className={ctl(form.errors.password)} value={form.values.password || ''} onChange={form.set('password')} placeholder="Минимум 6 символов" />
        </Field>
        <button type="submit" className="btn btn-primary btn-block btn-lg">Создать аккаунт →</button>
      </form>
      <p className="auth-switch">Уже есть аккаунт? <a className="link" href="#/login">Войти</a></p>
    </div>
  );
}

export function PaymentPage() {
  const { pay, toast, state } = useStore();
  const [busy, setBusy] = useState(false);
  const plan = planById(state.selectedPlan);

  useEffect(() => { if (!plan) location.hash = '#/plans'; }, [plan]);

  const form = useForm({
    card: [V.req('Введите номер карты'), V.card('Номер карты: 16 цифр, проверка Луна не пройдена')],
    holder: [V.req('Введите владельца карты'), V.holder('Имя владельца как на карте, минимум 5 букв')],
    exp: [V.req('Введите срок действия'), V.expiry('Формат MM/YY')],
    cvv: [V.req('Введите CVV'), V.cvv('CVV: 3 цифры')]
  }, async () => {
    setBusy(true);
    try {
      await pay(plan.id);
      toast(`Оплата прошла: абонемент «${plan.name}» активирован и отражён в личном кабинете`, 'ok');
      location.hash = '#/dashboard';
    } catch (e) {
      toast(e.message, 'danger');
    } finally { setBusy(false); }
  });

  if (!plan) return null;

  return (
    <div className="auth payment">
      <h1>Оплата тарифа</h1>
      <p className="auth-sub">Выбранный абонемент: <strong>{plan.name}</strong> · <a className="link" href="#/plans">изменить</a></p>
      <article className="card plan plan-featured payment-plan">
        <h2 className="plan-name">{plan.name}</h2>
        <p className="plan-price"><span className="price">${plan.price}</span> <span className="period">/ месяц</span></p>
        <ul className="plan-features">
          {plan.features.map(f => <li key={f}>{f}</li>)}
        </ul>
      </article>
      <p className="auth-sub">Заполните данные карты для оплаты</p>
      <form className="auth-form" onSubmit={form.submit} noValidate>
        <Field id="card" label="Номер карты:" error={form.errors.card}>
          <input type="text" id="card" inputMode="numeric" autoComplete="cc-number" className={ctl(form.errors.card)}
            value={form.values.card || ''}
            onChange={e => form.set('card')({ target: { ...e.target, value: normalizeCard(e.target.value) } })}
            placeholder="1234 5678 9012 3456" />
        </Field>
        <Field id="holder" label="Владелец карты:" error={form.errors.holder}>
          <input type="text" id="holder" autoComplete="cc-name" className={ctl(form.errors.holder)}
            value={form.values.holder || ''} onChange={e => form.set('holder')({ target: { ...e.target, value: e.target.value.toUpperCase() } })}
            placeholder="IVAN IVANOV" />
        </Field>
        <div className="form-row">
          <Field id="exp" label="Срок действия:" error={form.errors.exp}>
            <input type="text" id="exp" inputMode="numeric" autoComplete="cc-exp" className={ctl(form.errors.exp)}
              value={form.values.exp || ''} onChange={e => form.set('exp')({ target: { ...e.target, value: formatExpiry(e.target.value) } })}
              placeholder="MM/YY" />
          </Field>
          <Field id="cvv" label="CVV:" error={form.errors.cvv}>
            <input type="password" id="cvv" inputMode="numeric" autoComplete="cc-csc" className={ctl(form.errors.cvv)}
              value={form.values.cvv || ''} onChange={e => form.set('cvv')({ target: { ...e.target, value: e.target.value.replace(/\D/g, '').slice(0, 3) } })}
              placeholder="123" />
          </Field>
        </div>
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? 'Обработка платежа…' : `Оплатить $${plan.price} →`}
        </button>
      </form>
      <p className="secure-note">🔒 Платёж обрабатывается в защищённом режиме. Данные карты не сохраняются.</p>
    </div>
  );
}