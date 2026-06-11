import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  exiting: boolean;
}

interface ToastAPI {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastAPI | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Clear all pending timers when provider unmounts
  useEffect(() => () => { Object.values(timers.current).forEach(clearTimeout); }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.map((t) => t.id === id ? { ...t, exiting: true } : t));
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 320);
  }, []);

  const show = useCallback((message: string, type: ToastType) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type, exiting: false }]);
    timers.current[id] = setTimeout(() => dismiss(id), 3200);
  }, [dismiss]);

  const api: ToastAPI = {
    success: (m) => show(m, 'success'),
    error:   (m) => show(m, 'error'),
    info:    (m) => show(m, 'info'),
  };

  const icons: Record<ToastType, string> = {
    success: '✓',
    error:   '✕',
    info:    'ℹ',
  };

  const colors: Record<ToastType, string> = {
    success: 'border-l-emerald-500 bg-white',
    error:   'border-l-red-500 bg-white',
    info:    'border-l-brand-gold bg-white',
  };

  const iconColors: Record<ToastType, string> = {
    success: 'bg-emerald-100 text-emerald-700',
    error:   'bg-red-100 text-red-700',
    info:    'bg-amber-100 text-amber-700',
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* Toast container */}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast-item pointer-events-auto flex items-center gap-3 min-w-[260px] max-w-sm rounded-2xl border border-l-4 shadow-xl px-4 py-3 ${colors[toast.type]} ${toast.exiting ? 'toast-exit' : 'toast-enter'}`}
          >
            <span className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${iconColors[toast.type]}`}>
              {icons[toast.type]}
            </span>
            <p className="text-sm font-medium text-text-main flex-1">{toast.message}</p>
            <button
              onClick={() => dismiss(toast.id)}
              className="text-text-muted hover:text-text-main text-lg leading-none shrink-0 transition-colors"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastAPI {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
