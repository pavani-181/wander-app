import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be inside <ToastProvider>");
  return ctx;
}

let _showToast = null;
export function showToastGlobal(msg, type) {
  _showToast?.(msg, type);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const id = useRef(0);

  const showToast = useCallback((message, type = "info", duration = 3000) => {
    const key = ++id.current;
    setToasts((prev) => [...prev, { key, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.key !== key));
    }, duration);
  }, []);

  _showToast = showToast;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.key} className={`toast toast-${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Keep default export for backward compat
export default function Toast() {
  return null;
}
