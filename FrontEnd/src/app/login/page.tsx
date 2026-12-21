"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogIn } from "lucide-react";
import LayoutAuth from "../components/LayoutAuth";
import { Aviso } from "../components/ui";
import { useAuth, User } from "../context/AuthContext";
import { apiFetch } from "../lib/api";

export default function Login() {
  const router = useRouter();
  const { user, ready, loginUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Já está logado? Vai direto para o painel
  useEffect(() => {
    if (ready && user) router.replace("/EstoquePage");
  }, [ready, user, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch<{ user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      loginUser(data.user);
      router.push("/EstoquePage");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LayoutAuth
      titulo="Entrar no NexGestor"
      subtitulo="Acesse o painel de controle de estoque"
      rodape={<>Ainda não tem conta? <Link href="/register" className="link">Criar conta</Link></>}
    >
      <form onSubmit={handleLogin} className="space-y-4">
        <Aviso tipo="erro">{error}</Aviso>
        <div>
          <label htmlFor="email" className="rotulo">E-mail</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="campo" autoComplete="email" placeholder="voce@empresa.com" required />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="senha" className="text-sm font-medium text-texto">Senha</label>
            <Link href="/reset-password" className="link text-xs">Esqueci minha senha</Link>
          </div>
          <input id="senha" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="campo" autoComplete="current-password" required />
        </div>
        <button disabled={loading} className="botao-primario w-full py-2.5">
          <LogIn className="h-4 w-4" /> {loading ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </LayoutAuth>
  );
}
