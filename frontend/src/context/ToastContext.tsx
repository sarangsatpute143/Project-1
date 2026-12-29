import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export interface ToastContextValue {
  message: string;
  showToast: (text: string) => void;
  clearToast: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const timerId = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string) => {
    setMessage(text);

    if (timerId.current) {
      clearTimeout(timerId.current);
    }
    timerId.current = setTimeout(() => {
      setMessage("");
    }, 3000);
  }, []);

  const clearToast = useCallback(() => {
    if (timerId.current) {
      clearTimeout(timerId.current);
    }
    setMessage("");
  }, []);

  useEffect(() => {
    return () => {
      if (timerId.current) {
        clearTimeout(timerId.current);
      }
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ message, showToast, clearToast }),
    [message, showToast, clearToast],
  );

  return (
    <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const toast = useContext(ToastContext);
  if (toast === null) {
    throw new Error("useToast must be used inside ToastProvider.");
  }
  return toast;
}
