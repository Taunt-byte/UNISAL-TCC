"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import LayoutAuth from "../components/LayoutAuth";
import { Aviso } from "../components/ui";
import { apiFetch, validarSenha } from "../lib/api";

export default function Register() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const erroSenha = validarSenha(password);
    if (erroSenha) return setError(erroSenha);
    if (password !== confirm) return setError("As senhas não coincidem");

    setLoading(true);
    try {
      await apiFetch("/auth/register", { method: "POST", body: JSON.stringify({ nome, email, password }) });
      setMessage("Conta criada! Redirecionando para o login...");
      setTimeout(() => router.push("/login"), 1500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LayoutAuth
      titulo="Criar conta"
      subtitulo="Comece a organizar o seu estoque"
      rodape={<>Já tem conta? <Link href="/login" className="link">Entrar</Link></>}
    >
      <form onSubmit={handleRegister} className="space-y-4">
        <Aviso tipo="erro">{error}</Aviso>
        <Aviso tipo="sucesso">{message}</Aviso>
        <div>
          <label htmlFor="nome" className="rotulo">Nome completo</label>
          <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} className="campo" autoComplete="name" required />
        </div>
        <div>
          <label htmlFor="email" className="rotulo">E-mail</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="campo" autoComplete="email" required />
        </div>
        <div>
          <label htmlFor="senha" className="rotulo">Senha</label>
          <input id="senha" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="campo" autoComplete="new-password" required />
          <p className="mt-1 text-xs text-suave">Mínimo de 8 caracteres, com letras e números.</p>
        </div>
        <div>
          <label htmlFor="confirmar" className="rotulo">Confirmar senha</label>
          <input id="confirmar" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="campo" autoComplete="new-password" required />
        </div>
        <button type="submit" disabled={loading} className="botao-primario w-full py-2.5">
          <UserPlus className="h-4 w-4" /> {loading ? "Criando conta..." : "Criar conta"}
        </button>
      </form>
    </LayoutAuth>
  );
}
