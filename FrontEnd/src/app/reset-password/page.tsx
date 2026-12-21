"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { KeyRound, Mail } from "lucide-react";
import LayoutAuth from "../components/LayoutAuth";
import { Aviso } from "../components/ui";
import { apiFetch, validarSenha } from "../lib/api";

function Formulario({ token }: { token: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Passo 1: pedir o link por e-mail
  const pedirLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const data = await apiFetch<{ message: string }>("/auth/forgot", { method: "POST", body: JSON.stringify({ email }) });
      setMessage(data.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  // Passo 2: definir a nova senha (usuário chegou pelo link do e-mail)
  const salvarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    const erroSenha = validarSenha(senha);
    if (erroSenha) return setError(erroSenha);
    if (senha !== confirm) return setError("As senhas não coincidem");

    setLoading(true);
    try {
      await apiFetch("/auth/reset", { method: "POST", body: JSON.stringify({ token, password: senha }) });
      setMessage("Senha alterada! Redirecionando para o login...");
      setTimeout(() => router.push("/login"), 1500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return token ? (
    <form onSubmit={salvarSenha} className="space-y-4">
      <Aviso tipo="erro">{error}</Aviso>
      <Aviso tipo="sucesso">{message}</Aviso>
      <div>
        <label htmlFor="senha" className="rotulo">Nova senha</label>
        <input id="senha" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} className="campo" autoComplete="new-password" required />
        <p className="mt-1 text-xs text-suave">Mínimo de 8 caracteres, com letras e números.</p>
      </div>
      <div>
        <label htmlFor="confirmar" className="rotulo">Confirmar nova senha</label>
        <input id="confirmar" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="campo" autoComplete="new-password" required />
      </div>
      <button type="submit" disabled={loading} className="botao-primario w-full py-2.5">
        <KeyRound className="h-4 w-4" /> {loading ? "Salvando..." : "Salvar nova senha"}
      </button>
    </form>
  ) : (
    <form onSubmit={pedirLink} className="space-y-4">
      <Aviso tipo="erro">{error}</Aviso>
      <Aviso tipo="sucesso">{message}</Aviso>
      <div>
        <label htmlFor="email" className="rotulo">E-mail da conta</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="campo" autoComplete="email" required />
      </div>
      <button type="submit" disabled={loading} className="botao-primario w-full py-2.5">
        <Mail className="h-4 w-4" /> {loading ? "Enviando..." : "Enviar link de redefinição"}
      </button>
    </form>
  );
}

function Conteudo() {
  const token = useSearchParams().get("token");
  return (
    <LayoutAuth
      titulo={token ? "Criar nova senha" : "Redefinir senha"}
      subtitulo={token ? "Escolha uma senha nova para a sua conta" : "Enviaremos um link para o seu e-mail"}
      rodape={<Link href="/login" className="link">Voltar para o login</Link>}
    >
      <Formulario token={token} />
    </LayoutAuth>
  );
}

export default function ResetPassword() {
  return (
    <Suspense fallback={null}>
      <Conteudo />
    </Suspense>
  );
}
