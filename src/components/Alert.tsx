import type { ReactNode } from 'react';

export default function Alert({ type, children }: { type: 'success' | 'error' | 'info'; children: ReactNode }) {
  const typeClass = type === 'success' ? 'app-alert--success' : type === 'error' ? 'app-alert--error' : 'app-alert--info';
  return (
    <div className={`app-alert ${typeClass}`}>
      {children}
    </div>
  );
}
