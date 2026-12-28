import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store.jsx';

export default function DemoReset() {
  const { resetDemo, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const cancelRef = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => { busyRef.current = busy; }, [busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === 'Escape' && !busyRef.current) setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = () => { if (!busy) { setOpen(false); setError(null); } };

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await resetDemo();
      setOpen(false);
      toast('Демо-данные сброшены. Вход: alexey@fitlife.com / fitlife123', 'ok');
      location.hash = '#/login';
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="demo-pill" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="demo-dot" aria-hidden="true" />
        Демо-данные
      </button>

      {open && (
        <div className="modal-scrim" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="demo-reset-title">
            <h2 id="demo-reset-title">Сброс демо-данных</h2>
            <p className="modal-lead">
              Записи и пользователи хранятся на сервере, сессия — в браузере.
              Сброс вернёт серверное состояние к исходному и завершит текущий сеанс.
            </p>
            <ul className="modal-list">
              <li><span className="mark reset" aria-hidden="true">⟲</span> Записи, отмены и созданные занятия вернутся к исходным</li>
              <li><span className="mark reset" aria-hidden="true">⟲</span> Пользователи: останется демо-аккаунт <b>alexey@fitlife.com</b></li>
              <li><span className="mark reset" aria-hidden="true">⟲</span> Комментарии и срок абонемента обнулятся</li>
              <li><span className="mark reset" aria-hidden="true">⟲</span> Сессия будет удалена — потребуется вход</li>
              <li><span className="mark keep" aria-hidden="true">✓</span> Каталог занятий, тренеры и расписание не пострадают</li>
            </ul>
            <p className="modal-warn">Действие необратимо: отменить сброс нельзя.</p>
            {error && <p className="modal-error">Не удалось сбросить: {error}. Проверь, что сервер запущен на порту 4000.</p>}
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={close} disabled={busy} ref={cancelRef}>Отмена</button>
              <button type="button" className="btn btn-danger" onClick={run} disabled={busy}>
                {busy ? 'Сбрасываю…' : 'Сбросить и выйти'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}