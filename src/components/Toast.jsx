import { createContext, useCallback, useContext, useState } from 'react';
import { Icon } from './ui.jsx';

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, { tone = 'ok', action } = {}) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, tone, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 7000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            <Icon name={t.tone === 'ok' ? 'check' : 'warn'} />
            <span>{t.message}</span>
            {t.action && <a href={t.action.href} target="_blank" rel="noreferrer">{t.action.label}</a>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
