import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, XCircle, X } from 'lucide-react';

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const nextId = useRef(0);

  const remove = useCallback((id) => setItems((s) => s.filter((t) => t.id !== id)), []);
  const push = useCallback((type, text) => {
    const id = ++nextId.current;
    setItems((s) => [...s.slice(-3), { id, type, text }]);
    setTimeout(() => remove(id), type === 'error' ? 5000 : 3500);
  }, [remove]);

  const value = useMemo(() => ({
    success: (text) => push('success', text),
    error: (text) => push('error', text),
  }), [push]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {items.map((t) => (
          <div key={t.id} role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-lg border-l-4 bg-white p-3 shadow-lg ring-1 ring-slate-200 ${
              t.type === 'success' ? 'border-emerald-500' : 'border-red-500'}`}>
            {t.type === 'success'
              ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" />
              : <XCircle size={20} className="mt-0.5 shrink-0 text-red-600" />}
            <p className="flex-1 text-sm font-medium text-slate-800">{t.text}</p>
            <button onClick={() => remove(t.id)} className="text-slate-400 hover:text-slate-600" aria-label="Dismiss"><X size={16} /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
