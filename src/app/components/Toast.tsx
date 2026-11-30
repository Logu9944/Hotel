import { createContext, ReactNode, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';
type ToastItem = { id: string; message: string; variant: ToastVariant };

const ToastContext = createContext<{
  toast: (message: string, variant?: ToastVariant) => void;
} | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setItems((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs shadow-lg backdrop-blur-md transition ${
              item.variant === 'success'
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
                : item.variant === 'error'
                  ? 'border-red-200 bg-red-50/95 text-red-900'
                  : 'border-forest/15 bg-cream/95 text-forest'
            }`}
          >
            {item.variant === 'success' ? (
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-700" />
            ) : item.variant === 'error' ? (
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-700" />
            ) : (
              <Info size={16} className="mt-0.5 shrink-0 text-gold" />
            )}
            <p className="flex-1 leading-5">{item.message}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
              className="opacity-50 hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
