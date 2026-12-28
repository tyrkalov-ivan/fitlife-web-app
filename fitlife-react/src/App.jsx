import { lazy, Suspense, useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Toasts from './components/Toasts.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const Classes = lazy(() => import('./pages/Classes.jsx'));
const Trainers = lazy(() => import('./pages/Trainers.jsx'));
const LoginPage = lazy(() => import('./pages/Auth.jsx').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/Auth.jsx').then(m => ({ default: m.RegisterPage })));
const PaymentPage = lazy(() => import('./pages/Auth.jsx').then(m => ({ default: m.PaymentPage })));
const PlansPage = lazy(() => import('./pages/Plans.jsx'));
const TrainerCabinetPage = lazy(() => import('./pages/TrainerCabinet.jsx').then(m => ({ default: m.TrainerCabinetPage })));
const TrainerClassesPage = lazy(() => import('./pages/TrainerClasses.jsx'));
const TrainerStatsPage = lazy(() => import('./pages/TrainerCabinet.jsx').then(m => ({ default: m.TrainerStatsPage })));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));

const ROUTES = {
  '/': Home, '/classes': Classes, '/trainers': Trainers,
  '/login': LoginPage, '/register': RegisterPage, '/plans': PlansPage, '/payment': PaymentPage,
  '/trainer': TrainerCabinetPage, '/trainer/classes': TrainerClassesPage, '/stats': TrainerStatsPage, '/dashboard': Dashboard
};
const TITLES = {
  '/': 'FitLife — фитнес-центр в Таганроге', '/classes': 'Занятия — FitLife', '/trainers': 'Тренеры — FitLife',
  '/login': 'Вход — FitLife', '/register': 'Регистрация — FitLife', '/plans': 'Тарифы — FitLife', '/payment': 'Оплата тарифа — FitLife',
  '/trainer': 'Клиенты и занятия — FitLife', '/trainer/classes': 'Занятия клуба — FitLife',
  '/stats': 'Статистика — FitLife', '/dashboard': 'Личный кабинет — FitLife'
};

function useRoute() {
  const [hash, setHash] = useState(location.hash || '#/');
  useEffect(() => {
    const onChange = () => setHash(location.hash || '#/');
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash.slice(1) || '/';
}

export default function App() {
  const route = useRoute();
  const { state, ready, error, reload } = useStore();

  useEffect(() => { document.title = TITLES[route] || TITLES['/']; }, [route]);
  useEffect(() => { window.scrollTo(0, 0); }, [route]);
  useEffect(() => {
    const role = state.session?.role || null;
    const trainerPage = route === '/trainer' || route === '/trainer/classes' || route === '/stats';
    if (trainerPage && role !== 'trainer') location.hash = role ? '#/dashboard' : '#/login';
    if (route === '/dashboard' && role === 'trainer') location.hash = '#/trainer';
  }, [route, state.session]);

  if (!ready) {
    return (
      <>
        <div className="boot">
          <p className="logo">FitLife</p>
          {error ? (
            <>
              <p className="boot-error">Не удалось связаться с сервером: {error}</p>
              <p className="boot-hint">Запусти start.bat в корне проекта или сервер вручную: cd server && npm run dev</p>
              <button type="button" className="btn btn-primary" onClick={reload}>Повторить</button>
            </>
          ) : (
            <div className="spinner" role="status" aria-label="Загрузка" />
          )}
        </div>
        <Toasts />
      </>
    );
  }

  const Page = ROUTES[route] || Home;
  return (
    <>
      <a className="skip-link" href="#main">К содержимому</a>
      <Header route={route} />
      <main id="main">
        <Suspense fallback={<div className="boot"><div className="spinner" role="status" aria-label="Загрузка раздела" /></div>}>
          <Page />
        </Suspense>
      </main>
      <Footer route={route} />
      <Toasts />
    </>
  );
}