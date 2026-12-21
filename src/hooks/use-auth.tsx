import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { api, ApiError, getToken, setToken, UNAUTHORIZED_EVENT } from "@/lib/api";
import type { User } from "@/lib/types";

type Status = "loading" | "authed" | "guest" | "error";
interface AuthResult {
  token: string;
  user: User;
}
interface AuthCtx {
  user: User | null;
  status: Status;
  login: (identifier: string, password: string) => Promise<void>;
  register: (form: FormData) => Promise<void>;
  logout: () => void;
  setUser: (u: User) => void;
  reload: () => void;
}
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  const reload = useCallback(() => {
    if (!getToken()) {
      setStatus("guest");
      return;
    }
    setStatus("loading");
    api<{ user: User }>("/api/auth/me")
      .then((r) => {
        setUser(r.user);
        setStatus("authed");
      })
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status !== 0 && e.status < 500) {
          setToken(null);
          setStatus("guest");
        } else setStatus("error");
      });
  }, []);

  useEffect(() => {
    reload();
    const onOut = () => {
      setUser(null);
      setStatus("guest");
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onOut);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onOut);
  }, [reload]);

  // Theme follows the signed-in user's preference; visitors follow their device.
  const theme = user?.preferences?.theme ?? "system";
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && mq.matches));
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  const value = useMemo<AuthCtx>(() => {
    const accept = (r: AuthResult) => {
      setToken(r.token);
      setUser(r.user);
      setStatus("authed");
    };
    return {
      user,
      status,
      setUser,
      reload,
      login: async (identifier, password) =>
        accept(await api<AuthResult>("/api/auth/login", { method: "POST", body: { identifier, password } })),
      register: async (form) => accept(await api<AuthResult>("/api/auth/register", { method: "POST", body: form })),
      logout: () => {
        setToken(null);
        setUser(null);
        setStatus("guest");
        qc.clear();
      },
    };
  }, [user, status, reload, qc]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
