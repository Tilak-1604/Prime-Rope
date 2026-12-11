import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

let nextToastId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, description, variant = 'default', duration = 4000 }) => {
      const id = nextToastId++;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      if (duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }
      return id;
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      show: pushToast,
      success: (title, description) =>
        pushToast({ title, description, variant: 'success' }),
      error: (title, description) =>
        pushToast({ title, description, variant: 'destructive', duration: 6000 }),
      warning: (title, description) =>
        pushToast({ title, description, variant: 'warning', duration: 5000 }),
      info: (title, description) =>
        pushToast({ title, description, variant: 'default' }),
      dismiss,
    }),
    [pushToast, dismiss]
  );

  const value = useMemo(
    () => ({ toasts, toast, dismiss }),
    [toasts, toast, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
