import { useStore } from '../store.jsx';

export default function Toasts() {
  const { toasts, dismiss } = useStore();
  return (
    <div className="toast-stack">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`} role="status">
          <span>{t.msg}</span>
          {t.undo && (
            <button type="button" className="toast-undo" onClick={() => { t.undo(); dismiss(t.id); }}>Отменить</button>
          )}
          <button type="button" className="toast-close" aria-label="Закрыть уведомление" onClick={() => dismiss(t.id)}>✕</button>
        </div>
      ))}
    </div>
  );
}