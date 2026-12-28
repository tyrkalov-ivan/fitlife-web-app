import { useStore } from '../store.jsx';

const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');

const CSS = `
.hd-bar{position:sticky;top:0;z-index:50;background:rgba(12,12,12,.88);backdrop-filter:blur(12px);border-bottom:1px solid #1e2126}
.hd-in{max-width:1240px;margin:0 auto;padding:0 20px;min-height:64px;display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.hd-logo{color:#fff;font-weight:800;font-size:20px;letter-spacing:-.02em;text-decoration:none;flex:0 0 auto}
.hd-logo:hover{color:#ff5a1f}
.hd-nav{display:flex;align-items:center;gap:22px;flex:1 1 auto;justify-content:center;min-width:0;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#ff5a1f #16181c;padding:6px 2px}
.hd-nav::-webkit-scrollbar{height:6px}
.hd-nav::-webkit-scrollbar-track{background:#16181c;border-radius:6px}
.hd-nav::-webkit-scrollbar-thumb{background:#ff5a1f;border-radius:6px}
.hd-nav::-webkit-scrollbar-thumb:hover{background:#ff7a45}
.hd-link{color:#9aa0a6;font-size:14px;text-decoration:none;white-space:nowrap;padding:6px 2px;border-bottom:2px solid transparent;transition:color .15s,border-color .15s}
.hd-link:hover{color:#fff}
.hd-link.is-on{color:#ff5a1f;border-bottom-color:#ff5a1f;font-weight:600}
.hd-right{display:flex;align-items:center;gap:10px;flex:0 0 auto;margin-left:auto}
.hd-user{display:flex;align-items:center;gap:8px;background:#16181c;border:1px solid #23262b;border-radius:999px;padding:5px 14px 5px 5px;text-decoration:none;transition:border-color .15s}
.hd-user:hover{border-color:#ff5a1f}
.hd-ava{width:28px;height:28px;border-radius:50%;background:#ff5a1f;color:#0c0c0c;font-weight:800;font-size:11px;display:grid;place-items:center;flex:0 0 auto}
.hd-name{color:#fff;font-size:14px;font-weight:600;white-space:nowrap;max-width:180px;overflow:hidden;text-overflow:ellipsis}
.hd-cta{background:#ff5a1f;color:#0c0c0c;font-weight:700;font-size:14px;border:0;border-radius:10px;padding:9px 14px;text-decoration:none;white-space:nowrap;transition:background .15s}
.hd-cta:hover{background:#ff7a45}
.hd-ghost{background:#16181c;border:1px solid #2a2e34;color:#cfd3d8;font-size:14px;border-radius:10px;padding:8px 14px;text-decoration:none;white-space:nowrap;transition:border-color .15s,color .15s}
.hd-ghost:hover{border-color:#ff5a1f;color:#fff}
.hd-out{width:34px;height:34px;border-radius:10px;background:#16181c;border:1px solid #2a2e34;color:#9aa0a6;cursor:pointer;display:grid;place-items:center;transition:border-color .15s,color .15s}
.hd-out:hover{border-color:#ff6b6b;color:#ff6b6b}
@media(max-width:900px){
  .hd-in{padding:10px 16px;gap:12px}
  .hd-nav{order:3;flex:1 1 100%;justify-content:flex-start}
  .hd-name{max-width:110px}
}
`;

export default function Header({ route }) {
  const { state, logout, toast } = useStore();
  const role = state.session?.role || null;

  const links = role === 'trainer'
    ? [
      { href: '#/', label: 'Главная', at: '/' },
      { href: '#/trainer', label: 'Клиенты и занятия', at: '/trainer' },
      { href: '#/trainer/classes', label: 'Занятия', at: '/trainer/classes' },
      { href: '#/stats', label: 'Статистика', at: '/stats' }
    ]
    : [
      { href: '#/', label: 'Главная', at: '/' },
      { href: '#/classes', label: 'Занятия', at: '/classes' },
      { href: '#/trainers', label: 'Тренеры', at: '/trainers' }
    ];

  const doLogout = async () => {
    await logout();
    toast('Вы вышли из аккаунта', 'ok');
    location.hash = '#/';
  };

  return (
    <header className="hd-bar">
      <style>{CSS}</style>
      <div className="hd-in">
        <a className="hd-logo" href="#/">FitLife</a>
        <nav className="hd-nav" aria-label="Основная навигация">
          {links.map(l => (
            <a key={l.at} className={'hd-link' + (route === l.at ? ' is-on' : '')} href={l.href} aria-current={route === l.at ? 'page' : undefined}>{l.label}</a>
          ))}
        </nav>
        <div className="hd-right">
          {state.session ? (
            <>
              <a className="hd-user" href={role === 'trainer' ? '#/trainer' : '#/dashboard'} title="Личный кабинет">
                <span className="hd-ava">{initials(state.session.name)}</span>
                <span className="hd-name">{state.session.name}</span>
              </a>
              <a className="hd-cta" href={role === 'trainer' ? '#/trainer' : '#/classes'}>
                {role === 'trainer' ? 'Создать занятие +' : 'Записаться +'}
              </a>
              <button type="button" className="hd-out" onClick={doLogout} title="Выйти" aria-label="Выйти из аккаунта">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 3v9" /><path d="M6.3 6.3a8 8 0 1 0 11.4 0" />
                </svg>
              </button>
            </>
          ) : (
            <>
              <a className="hd-ghost" href="#/login">Войти</a>
              <a className="hd-cta" href="#/register">Регистрация</a>
            </>
          )}
        </div>
      </div>
    </header>
  );
}