"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight, BarChart3, Bell, ChevronDown, LayoutDashboard, LogOut, Menu, Moon, Package, PackagePlus,
  Search, ShoppingCart, Sun, Users, Warehouse, X,
} from "lucide-react";
import Logo from "./Logo";
import Protegido from "./Protegido";
import { useAuth } from "../context/AuthContext";
import { useTema } from "../context/TemaContext";
import { apiFetch } from "../lib/api";
import { Item } from "./types";

const MENU = [
  { href: "/EstoquePage", label: "Painel", Icone: LayoutDashboard },
  { href: "/Produtos", label: "Produtos", Icone: Package },
  { href: "/RegistroMovimentacao", label: "Movimentações", Icone: ArrowLeftRight },
  { href: "/GraficoEstoque", label: "Análises", Icone: BarChart3 },
];
const CADASTROS = [
  { href: "/adicionarProduto", label: "Novo produto", Icone: PackagePlus },
  { href: "/adicionarArmazem", label: "Novo armazém", Icone: Warehouse },
];

const iniciais = (nome = "") =>
  nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";

// ===================== Barra lateral =====================
function Sidebar({ aberta, onFechar }: { aberta: boolean; onFechar: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { escuro, alternar } = useTema();
  const menu = [...MENU, ...(user?.role === "admin" ? [{ href: "/Admin", label: "Usuários", Icone: Users }] : [])];

  const item = ({ href, label, Icone }: (typeof MENU)[number]) => {
    const ativo = pathname === href;
    return (
      <Link
        key={href}
        href={href}
        onClick={onFechar}
        aria-current={ativo ? "page" : undefined}
        className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
          ativo
            ? "bg-gradient-to-r from-violet-600/90 to-indigo-600/80 text-white shadow-lg shadow-violet-900/20 ring-1 ring-white/10"
            : "text-suave hover:bg-elevado hover:text-forte"
        }`}
      >
        <Icone className={`h-[18px] w-[18px] ${ativo ? "" : "text-fraco group-hover:text-destaque-texto"}`} />
        {label}
      </Link>
    );
  };

  return (
    <>
      {/* fundo escuro no celular quando o menu está aberto */}
      {aberta && <div className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden" onClick={onFechar} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-borda bg-superficie/95 backdrop-blur-xl transition-transform lg:translate-x-0 ${
          aberta ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Link href="/EstoquePage" onClick={onFechar}>
            <Logo />
          </Link>
          <button onClick={onFechar} className="rounded-lg p-1.5 text-suave hover:bg-elevado lg:hidden" aria-label="Fechar menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div className="space-y-1">{menu.map(item)}</div>
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-fraco">Cadastros</p>
            <div className="space-y-1">{CADASTROS.map(item)}</div>
          </div>

          {/* destaque, como o card "Upgrade" da referência */}
          <div className="cartao-brilho relative overflow-hidden p-4">
            <span className="inline-flex rounded-lg bg-violet-500/15 p-2 text-destaque-texto">
              <ShoppingCart className="h-5 w-5" />
            </span>
            <p className="mt-3 font-semibold text-forte">Previsão de compra</p>
            <p className="mt-1 text-xs leading-relaxed text-suave">Veja o que vai acabar e quanto comprar para os próximos 30 dias.</p>
            <Link href="/GraficoEstoque" onClick={onFechar} className="botao-primario mt-3 w-full py-1.5 text-xs">
              Ver análises
            </Link>
          </div>
        </nav>

        <div className="border-t border-borda p-3">
          <button onClick={alternar} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-suave transition hover:bg-elevado hover:text-forte">
            {escuro ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            <span>
              <span className="block font-medium text-texto">{escuro ? "Tema claro" : "Tema escuro"}</span>
              <span className="block text-xs text-fraco">Controle hoje, decida melhor amanhã.</span>
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}

// ===================== Barra superior =====================
function Topbar({ onMenu }: { onMenu: () => void }) {
  const router = useRouter();
  const { user, logoutUser } = useAuth();
  const { escuro, alternar } = useTema();
  const [busca, setBusca] = useState("");
  const [alertas, setAlertas] = useState<Item[]>([]);
  const [aberto, setAberto] = useState<"" | "alertas" | "conta">("");
  const buscaRef = useRef<HTMLInputElement>(null);

  // Produtos com estoque baixo viram notificações
  useEffect(() => {
    apiFetch<Item[]>("/items")
      .then((itens) => setAlertas(itens.filter((i) => i.quantidade <= 5).sort((a, b) => a.quantidade - b.quantidade)))
      .catch(() => setAlertas([]));
  }, []);

  // Ctrl+K (ou ⌘K) foca a busca
  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        buscaRef.current?.focus();
      }
      if (e.key === "Escape") setAberto("");
    };
    window.addEventListener("keydown", atalho);
    return () => window.removeEventListener("keydown", atalho);
  }, []);

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/Produtos?busca=${encodeURIComponent(busca.trim())}`);
  }

  async function sair() {
    setAberto("");
    await logoutUser();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-borda bg-fundo/70 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button onClick={onMenu} className="rounded-lg p-2 text-suave hover:bg-elevado lg:hidden" aria-label="Abrir menu">
          <Menu className="h-5 w-5" />
        </button>

        <form onSubmit={buscar} className="relative max-w-xl flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fraco" />
          <input
            ref={buscaRef}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar produtos..."
            aria-label="Buscar produtos"
            className="campo rounded-xl py-2.5 pl-10 pr-16"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-borda px-1.5 py-0.5 text-[10px] font-medium text-fraco sm:block">
            Ctrl K
          </kbd>
        </form>

        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={alternar} className="hidden rounded-xl p-2.5 text-suave transition hover:bg-elevado hover:text-forte sm:block" aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}>
            {escuro ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {/* NOTIFICAÇÕES */}
          <div className="relative">
            <button
              onClick={() => setAberto(aberto === "alertas" ? "" : "alertas")}
              className="relative rounded-xl p-2.5 text-suave transition hover:bg-elevado hover:text-forte"
              aria-label={`${alertas.length} alertas de estoque`}
            >
              <Bell className="h-5 w-5" />
              {alertas.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-bold text-white ring-2 ring-fundo">
                  {alertas.length}
                </span>
              )}
            </button>
            {aberto === "alertas" && (
              <div className="cartao absolute right-0 mt-2 w-80 overflow-hidden !bg-superficie shadow-xl">
                <p className="border-b border-borda px-4 py-3 text-sm font-semibold text-forte">Estoque baixo</p>
                {alertas.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-suave">Nenhum alerta no momento 🎉</p>
                ) : (
                  <ul className="max-h-72 divide-y divide-borda-suave overflow-y-auto">
                    {alertas.slice(0, 8).map((a) => (
                      <li key={a._id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-forte">{a.nome}</span>
                          <span className="block truncate text-xs text-suave">{a.armazem || "Sem armazém"}</span>
                        </span>
                        <span className={`selo ${a.quantidade === 0 ? "bg-red-50 text-red-700 ring-red-600/20" : "bg-amber-50 text-amber-700 ring-amber-600/20"}`}>
                          {a.quantidade === 0 ? "Zerado" : `${a.quantidade} un`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <Link href="/GraficoEstoque" onClick={() => setAberto("")} className="block border-t border-borda px-4 py-2.5 text-center text-sm font-medium text-destaque-texto hover:bg-elevado">
                  Ver previsão de reposição
                </Link>
              </div>
            )}
          </div>

          {/* CONTA */}
          <div className="relative">
            <button
              onClick={() => setAberto(aberto === "conta" ? "" : "conta")}
              className="flex items-center gap-2.5 rounded-xl border border-borda bg-superficie/60 py-1.5 pl-1.5 pr-2.5 transition hover:bg-elevado"
              aria-label="Menu da conta"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-xs font-bold text-white">
                {iniciais(user?.nome)}
              </span>
              <span className="hidden text-left leading-tight md:block">
                <span className="block text-sm font-medium text-forte">{user?.nome}</span>
                <span className="block text-[11px] text-suave">{user?.role === "admin" ? "Administrador" : "Operador"}</span>
              </span>
              <ChevronDown className="hidden h-4 w-4 text-fraco md:block" />
            </button>
            {aberto === "conta" && (
              <div className="cartao absolute right-0 mt-2 w-60 overflow-hidden !bg-superficie p-1.5 shadow-xl">
                <div className="px-3 py-2">
                  <p className="truncate text-sm font-medium text-forte">{user?.nome}</p>
                  <p className="truncate text-xs text-suave">{user?.email}</p>
                </div>
                <button onClick={alternar} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-texto hover:bg-elevado sm:hidden">
                  {escuro ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {escuro ? "Tema claro" : "Tema escuro"}
                </button>
                <button onClick={sair} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                  <LogOut className="h-4 w-4" /> Sair
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {aberto && <div className="fixed inset-0 -z-10" onClick={() => setAberto("")} />}
    </header>
  );
}

// ===================== Estrutura das páginas internas =====================
export default function LayoutApp({ children, admin = false, largura = "max-w-[1400px]" }: {
  children: React.ReactNode;
  admin?: boolean;
  largura?: string;
}) {
  const [menuAberto, setMenuAberto] = useState(false);
  return (
    <Protegido admin={admin} telaCheia>
      <div className="min-h-screen">
        <Sidebar aberta={menuAberto} onFechar={() => setMenuAberto(false)} />
        <div className="lg:pl-64">
          <Topbar onMenu={() => setMenuAberto(true)} />
          <main className={`mx-auto w-full ${largura} px-4 py-8 sm:px-6 lg:px-8`}>{children}</main>
        </div>
      </div>
    </Protegido>
  );
}
