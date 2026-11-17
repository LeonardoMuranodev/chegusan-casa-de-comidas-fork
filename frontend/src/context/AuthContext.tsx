import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { api } from "../services/api";
import { queryClient } from "../services/queryClient";

const SESSION_STORAGE_KEY = 'chegusan_session'

export interface User {
  id: string;
  first_name: string;
  last_name?: string;
  email: string;
  rol: string;
  /** Sucursal asignada al usuario (null si no está atado a una). */
  branchId?: string | null;
  phone?: string;
  address?: string;
  birth_date?: string;
  bio?: string;
  avatar_url?: string;
}

interface AuthContextType {
  user: User | null;
  login: (userData: User) => void;
  logout: () => void;
  updateUser: (userData: User) => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const hasSessionFlag = localStorage.getItem(SESSION_STORAGE_KEY) === 'true'

    if (!hasSessionFlag) {
      setLoading(false);
      return;
    }

    api
      .get<User>("/auth/me")
      .then((res) => {
        if (!cancelled) setUser(res.data);
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = (userData: User) => {
    queryClient.clear();
    setUser(userData);
    setLoading(false);
    localStorage.setItem(SESSION_STORAGE_KEY, 'true');
  };

  const logout = () => {
    queryClient.clear();
    setUser(null);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  };

  const updateUser = (userData: User) => {
    setUser(userData);
  };

  return (
    <AuthContext.Provider
      value={{ user, login, logout, updateUser, isAuthenticated: !!user, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
