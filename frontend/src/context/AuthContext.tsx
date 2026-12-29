import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getCurrentUser,
  googleSignIn,
  registerUser,
  signIn,
} from "../services/api";
import { reconnectSocket } from "../services/socketClient";
import type { User } from "../types";

export interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User | null>;
  loginWithGoogle: (credential: string) => Promise<User | null>;
  register: (
    name: string,
    email: string,
    password: string,
    phone?: string,
  ) => Promise<User | null>;
  logout: () => void;
  Logout: () => void;
  refreshUser: () => Promise<User | null>;
  updateUserSession: (nextUser: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): User | null {
  try {
    const token = localStorage.getItem("mh_token");
    if (!token) return null;
    return JSON.parse(localStorage.getItem("mh_user") || "null") as User | null;
  } catch {
    return null;
  }
}

function saveSession(token: string | null | undefined, userData: User | null) {
  if (token) {
    localStorage.setItem("mh_token", token);
  }
  if (userData) {
    localStorage.setItem("mh_user", JSON.stringify(userData));
  }
}

function clearSession() {
  localStorage.removeItem("mh_token");
  localStorage.removeItem("mh_user");
  localStorage.removeItem("mh_cart");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser);
  const [authReady, setAuthReady] = useState(
    () => typeof localStorage === "undefined" || !localStorage.getItem("mh_token"),
  );

  const applySession = useCallback(
    (token: string | null | undefined, userData: User | null) => {
      if (userData) {
        saveSession(token, userData);
        setUser(userData);
      }
      if (token) {
        reconnectSocket();
      }
      setAuthReady(true);
      return userData || null;
    },
    [],
  );

  const updateUserSession = useCallback((nextUser: User | null) => {
    if (nextUser) {
      saveSession(null, nextUser);
    }
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    reconnectSocket();
    window.dispatchEvent(new Event("mh:logout"));
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      logout();
    }
    window.addEventListener("mh:unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("mh:unauthorized", handleUnauthorized);
  }, [logout]);

  useEffect(() => {
    const token =
      typeof localStorage !== "undefined"
        ? localStorage.getItem("mh_token")
        : null;
    if (!token) return;

    let isCancelled = false;

    async function verifySession() {
      try {
        const result = await getCurrentUser();
        if (!isCancelled && result?.user) {
          applySession(null, result.user);
        }
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (!isCancelled && status === 401) {
          clearSession();
          setUser(null);
        }
      } finally {
        if (!isCancelled) {
          setAuthReady(true);
        }
      }
    }

    verifySession();

    return () => {
      isCancelled = true;
    };
  }, [applySession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await signIn(email, password);
      const nextUser: User = result.user || {
        name: email.split("@")[0],
        email,
        role: "customer",
      };
      return applySession(result.token, nextUser);
    },
    [applySession],
  );

  const loginWithGoogle = useCallback(
    async (credential: string) => {
      const result = await googleSignIn(credential);
      return applySession(result.token, result.user || null);
    },
    [applySession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string, phone?: string) => {
      const result = await registerUser(name, email, password, phone);
      const nextUser: User = result.user || {
        name,
        email,
        phone,
        role: "customer",
      };
      return applySession(result.token, nextUser);
    },
    [applySession],
  );

  const refreshUser = useCallback(async () => {
    const result = await getCurrentUser();
    return applySession(null, result?.user || null);
  }, [applySession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      isAuthenticated: Boolean(user),
      login,
      loginWithGoogle,
      register,
      logout,
      Logout: logout,
      refreshUser,
      updateUserSession,
    }),
    [
      user,
      authReady,
      login,
      loginWithGoogle,
      register,
      logout,
      refreshUser,
      updateUserSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
