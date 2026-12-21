import Link from "next/link";
import {
  ArrowRight, ArrowLeftRight, BarChart3, Bell, Boxes, LayoutDashboard, PackageSearch, ShieldCheck, ShoppingCart, Warehouse,
} from "lucide-react";

const RECURSOS = [
  { Icone: PackageSearch, titulo: "Cadastro de produtos", texto: "Produtos com custo, armazém e data de chegada, com busca, filtros e ordenação." },
  { Icone: ArrowLeftRight, titulo: "Entradas e saídas", texto: "Cada movimentação atualiza o estoque na hora e bloqueia saídas sem saldo." },
  { Icone: Warehouse, titulo: "Vários armazéns", texto: "Saiba onde cada item está e quanto dinheiro há em cada local." },
  { Icone: BarChart3, titulo: "Análises e curva ABC", texto: "Gráficos de movimentação e os itens que concentram o valor do estoque." },
  { Icone: ShoppingCart, titulo: "Sugestão de compra", texto: "Previsão de quando cada item acaba e quanto comprar para 30 dias." },
  { Icone: ShieldCheck, titulo: "Acesso seguro", texto: "Login protegido, papéis de administrador e operador e histórico de alterações." },
];

const PASSOS = [
  { n: "1", titulo: "Cadastre", texto: "Crie seus armazéns e cadastre os produtos com quantidade e custo." },
  { n: "2", titulo: "Movimente", texto: "Registre cada entrada e saída. O estoque se atualiza sozinho." },
  { n: "3", titulo: "Decida", texto: "Acompanhe o painel, veja o que está acabando e planeje as compras." },
];

/** Prévia ilustrativa do painel (não são dados reais) */
function PreviaPainel() {
  const barras = [38, 55, 42, 70, 48, 62, 80, 58, 66, 74];
  return (
    <div className="cartao relative overflow-hidden p-5 shadow-xl" aria-hidden>
      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-forte">
        <LayoutDashboard className="h-4 w-4 text-destaque-texto" /> Visão geral do estoque
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[["Produtos", "128"], ["Unidades", "3.540"], ["Para repor", "6"]].map(([t, v], i) => (
          <div key={t} className="rounded-lg border border-borda p-3">
            <p className="text-[11px] text-suave">{t}</p>
            <p className={`text-lg font-semibold ${i === 2 ? "text-amber-600" : "text-forte"}`}>{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex h-28 items-end gap-1.5 rounded-lg border border-borda p-3">
        {barras.map((h, i) => (
          <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-violet-600 to-violet-400" style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
        <Bell className="h-3.5 w-3.5" /> Monitor 24&quot; acaba em 5 dias — sugerido comprar 28 un
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-borda">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_0%,rgba(124,58,237,0.15),transparent)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-borda bg-superficie px-3 py-1 text-xs font-medium text-suave">
              <Boxes className="h-3.5 w-3.5 text-destaque-texto" /> TCC · Engenharia da Computação · UNISAL
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-forte sm:text-5xl">
              Seu estoque organizado, <span className="text-destaque-texto">sem planilhas</span>.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-suave">
              O NexGestor controla produtos, armazéns e movimentações, mostra o que está acabando e sugere quanto
              comprar — tudo num painel simples, feito para pequenas empresas.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/EstoquePage" className="botao-primario px-5 py-2.5">
                Acessar o sistema <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/register" className="botao-secundario px-5 py-2.5">Criar conta grátis</Link>
            </div>
          </div>
          <PreviaPainel />
        </div>
      </section>

      {/* RECURSOS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-forte">Tudo o que o controle de estoque precisa</h2>
          <p className="mt-3 text-suave">Do cadastro à decisão de compra, em um só lugar.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {RECURSOS.map(({ Icone, titulo, texto }) => (
            <div key={titulo} className="cartao p-6 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="inline-flex rounded-lg bg-destaque-suave p-2.5 text-destaque-texto">
                <Icone className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-semibold text-forte">{titulo}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-suave">{texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="border-y border-borda bg-superficie">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight text-forte">Como funciona</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {PASSOS.map((p) => (
              <div key={p.n} className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-lg font-bold text-white">{p.n}</span>
                <h3 className="mt-4 font-semibold text-forte">{p.titulo}</h3>
                <p className="mx-auto mt-1.5 max-w-xs text-sm text-suave">{p.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CHAMADA FINAL */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 px-8 py-12 text-center text-white shadow-lg">
          <h2 className="text-2xl font-bold sm:text-3xl">Pronto para organizar o seu estoque?</h2>
          <p className="mx-auto mt-3 max-w-xl text-violet-100">Crie sua conta e comece a cadastrar produtos em poucos minutos.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="botao bg-white text-violet-700 hover:bg-violet-50">Criar conta</Link>
            <Link href="/login" className="botao border border-white/30 text-white hover:bg-white/10">Já tenho conta</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
