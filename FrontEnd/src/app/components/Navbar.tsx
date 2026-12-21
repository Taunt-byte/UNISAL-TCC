"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BarChart3, ArrowLeftRight, LayoutDashboard, LogOut, Menu, Moon, Package, Sun, Users, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTema } from "../context/TemaContext";
import Logo from "./Logo";

const LINKS_PUBLICOS = [
  { href: "/", label: "Início" },
  { href: "/Sobre", label: "Sobre" },
  { href: "/Contato", label: "Contato" },
];

const LINKS_SISTEMA = [
  { href: "/EstoquePage", label: "Painel", Icone: LayoutDashboard },
  { href: "/Produtos", label: "Produtos", Icone: Package },
  { href: "/RegistroMovimentacao", label: "Movimentações", Icone: ArrowLeftRight },
  { href: "/GraficoEstoque", label: "Análises", Icone: BarChart3 },
];

/** Botão que alterna entre tema claro e escuro */
function BotaoTema() {
  const { escuro, alternar } = useTema();
  return (
    <button
      onClick={alternar}
      title={escuro ? "Usar tema claro" : "Usar tema escuro"}
      aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}
      className="rounded-lg p-2 text-suave transition hover:bg-elevado hover:text-forte"
    >
      {escuro ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

const iniciais = (nome = "") =>
  nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";

export default function Navbar() {
  const [aberto, setAberto] = useState(false);
  const { user, ready, logoutUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const links = ready && user
    ? [...LINKS_SISTEMA, ...(user.role === "admin" ? [{ href: "/Admin", label: "Usuários", Icone: Users }] : [])]
    : LINKS_PUBLICOS.map((l) => ({ ...l, Icone: undefined }));

  // Páginas de cadastro de produto/armazém contam como parte de "Produtos" / "Painel"
  const ativo = (href: string) =>
    pathname === href ||
    (href === "/Produtos" && pathname === "/adicionarProduto") ||
    (href === "/EstoquePage" && pathname === "/adicionarArmazem");

  async function sair() {
    setAberto(false);
    await logoutUser();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-borda bg-superficie/85 font-sans backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href={user ? "/EstoquePage" : "/"} aria-label="NexGestor - início" onClick={() => setAberto(false)}>
          <Logo />
        </Link>

        {/* LINKS (desktop) */}
        <nav className="hidden flex-1 items-center gap-1 md:flex">
          {ready &&
            links.map(({ href, label, Icone }) => (
              <Link
                key={href}
                href={href}
                aria-current={ativo(href) ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  ativo(href) ? "bg-destaque-suave text-destaque-texto" : "text-texto hover:bg-elevado hover:text-forte"
                }`}
              >
                {Icone && <Icone className="h-4 w-4" />}
                {label}
              </Link>
            ))}
        </nav>

        {/* CONTA (desktop) */}
        <div className="ml-auto hidden items-center gap-3 md:flex">
          <BotaoTema />
          {!ready ? (
            <div className="h-9 w-32 animate-pulse rounded-lg bg-elevado" />
          ) : user ? (
            <>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-destaque-suave text-sm font-semibold text-destaque-texto">
                  {iniciais(user.nome)}
                </span>
                <div className="hidden leading-tight lg:block">
                  <p className="text-sm font-medium text-forte">{user.nome}</p>
                  <p className="text-xs text-suave">{user.role === "admin" ? "Administrador" : "Operador"}</p>
                </div>
              </div>
              <button onClick={sair} title="Sair" className="botao-secundario px-3">
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-texto hover:text-forte">
                Entrar
              </Link>
              <Link href="/register" className="botao-primario">
                Criar conta
              </Link>
            </>
          )}
        </div>

        {/* BOTÕES MOBILE */}
        <div className="ml-auto flex items-center gap-1 md:hidden">
          <BotaoTema />
        </div>
        <button
          className="rounded-lg p-2 text-texto hover:bg-elevado md:hidden"
          onClick={() => setAberto(!aberto)}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={aberto}
        >
          {aberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* MENU MOBILE */}
      {aberto && ready && (
        <div className="border-t border-borda bg-superficie px-4 pb-4 pt-2 md:hidden">
          {user && (
            <div className="mb-2 flex items-center gap-3 border-b border-borda-suave px-2 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-destaque-suave font-semibold text-destaque-texto">
                {iniciais(user.nome)}
              </span>
              <div className="leading-tight">
                <p className="font-medium text-forte">{user.nome}</p>
                <p className="text-xs text-suave">{user.email}</p>
              </div>
            </div>
          )}
          <nav className="flex flex-col gap-1">
            {links.map(({ href, label, Icone }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setAberto(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  ativo(href) ? "bg-destaque-suave text-destaque-texto" : "text-texto hover:bg-elevado"
                }`}
              >
                {Icone && <Icone className="h-4 w-4" />}
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 border-t border-borda-suave pt-3">
            {user ? (
              <button onClick={sair} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50">
                <LogOut className="h-4 w-4" /> Sair
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setAberto(false)} className="botao-secundario">
                  Entrar
                </Link>
                <Link href="/register" onClick={() => setAberto(false)} className="botao-primario">
                  Criar conta
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
