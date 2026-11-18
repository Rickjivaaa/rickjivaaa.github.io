import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, loadServerUrl, setUnauthorizedHandler, tokenStore } from "./api";

export type User = { id: string; name: string; email: string; phone: string | null; role: "CUSTOMER" | "ADMIN"; hasCpf: boolean; gender: "FEMALE" | "MALE" | null };

type Ctx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, code?: string) => Promise<void>;
  register: (data: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const t = await tokenStore.get();
    if (!t) return setUser(null);
    try {
      setUser((await api<{ user: User }>("me")).user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      tokenStore.clear();
      setUser(null);
    });
    // estado só é atualizado nos callbacks (resposta do armazenamento/servidor)
    // primeiro o endereço do servidor salvo no aparelho, depois a sessão
    loadServerUrl()
      .then(() => tokenStore.get())
      .then((t) => (t ? api<{ user: User }>("me").then((r) => setUser(r.user)) : undefined))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string, code?: string) => {
    const r = await api<{ token: string; user: User }>("auth/login", { method: "POST", body: { email, password, code } });
    await tokenStore.set(r.token);
    setUser(r.user);
  };

  const register = async (data: Record<string, unknown>) => {
    const r = await api<{ token: string; user: User }>("auth/register", { method: "POST", body: data });
    await tokenStore.set(r.token);
    setUser(r.user);
  };

  const logout = async () => {
    await api("auth/logout", { method: "POST" }).catch(() => {});
    await tokenStore.clear();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</AuthContext.Provider>;
}

export function useAuth(): Ctx {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth fora do AuthProvider");
  return c;
}
