"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

export interface User {
  id: string;
  nome: string;
  email: string;
  role: "admin" | "operador";
}

interface AuthContextType {
  user: User | null;
  /** false enquanto ainda estamos perguntando ao servidor quem está logado */
  ready: boolean;
  loginUser: (userData: User) => void;
  logoutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Versões antigas guardavam o token no localStorage: remove o que sobrou
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    } catch {}

    // A sessão está no cookie httpOnly; o servidor diz se ela ainda vale
    apiFetch<{ user: User }>("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  const loginUser = (userData: User) => setUser(userData);

  const logoutUser = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // mesmo se o servidor falhar, limpa a sessão na tela
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, ready, loginUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro do AuthProvider");
  return ctx;
};
