import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { login as apiLogin, register as apiRegister, getMe } from "@/lib/api";

export interface AuthUser {
    id: string;
    name: string;
    email: string;
}

interface AuthContextValue {
    user: AuthUser | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = "rg-auth-token";

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [token, setToken] = useState<string | null>(() =>
        typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null
    );
    const [loading, setLoading] = useState(!!token); // loading if we have a stored token to verify

    // On mount, verify stored token
    useEffect(() => {
        if (!token) {
            setLoading(false);
            return;
        }
        getMe(token)
            .then((u) => {
                setUser(u);
            })
            .catch(() => {
                // Token is invalid
                localStorage.removeItem(TOKEN_KEY);
                setToken(null);
            })
            .finally(() => setLoading(false));
    }, [token]);

    const login = useCallback(async (email: string, password: string) => {
        const result = await apiLogin(email, password);
        localStorage.setItem(TOKEN_KEY, result.token);
        setToken(result.token);
        setUser(result.user);
    }, []);

    const register = useCallback(async (name: string, email: string, password: string) => {
        const result = await apiRegister(name, email, password);
        localStorage.setItem(TOKEN_KEY, result.token);
        setToken(result.token);
        setUser(result.user);
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
}
