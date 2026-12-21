"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, ChevronsUpDown,
  DollarSign, Layers, Plus, RefreshCw, Search, TrendingDown, TrendingUp,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { apiFetch, formatarMoeda } from "../lib/api";
import { Item, Movimentacao, formatarData } from "./types";
import { Esqueleto, TituloSecao, moedaCurta, numeroBR } from "./ui";
import { coresGrafico, useTema } from "../context/TemaContext";
import { useAuth } from "../context/AuthContext";

// ===================== Tipos e regras =====================

interface Relatorio {
  dias: number;
  inicio: string;
  serie: { dia: string; entradas: number; saidas: number }[];
  totais: { entradas: number; saidas: number };
  totaisAnterior: { entradas: number; saidas: number };
  porProduto: { produtoId: string; entradas: number; saidas: number }[];
}

const POR_PAGINA = 8;
const META_COBERTURA = 30;
const CORES = ["#8b5cf6", "#6366f1", "#22d3ee", "#a78bfa", "#34d399", "#f472b6"];

type Situacao = "zerado" | "critico" | "atencao" | "ok" | "parado";
const SITUACAO: Record<Situacao, { texto: string; classe: string; ordem: number }> = {
  zerado: { texto: "Sem estoque", classe: "bg-red-50 text-red-700 ring-red-600/20", ordem: 0 },
  critico: { texto: "Crítico", classe: "bg-orange-50 text-orange-700 ring-orange-600/20", ordem: 1 },
  atencao: { texto: "Atenção", classe: "bg-amber-50 text-amber-700 ring-amber-600/20", ordem: 2 },
  ok: { texto: "Saudável", classe: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", ordem: 3 },
  parado: { texto: "Parado", classe: "bg-elevado text-suave ring-slate-500/20", ordem: 4 },
};

const diaCurto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const pct = (atual: number, anterior: number) => (anterior > 0 ? ((atual - anterior) / anterior) * 100 : null);

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function tempoRelativo(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ontem" : `há ${d} dias`;
}

/** Preenche os dias sem movimento do relatório */
function serieDiaria(rel: Relatorio) {
  const porDia = new Map(rel.serie.map((s) => [s.dia, s]));
  const inicio = new Date(`${rel.inicio}T00:00:00Z`).getTime();
  return Array.from({ length: rel.dias }, (_, i) => {
    const dia = new Date(inicio + i * 86400000).toISOString().slice(0, 10);
    const s = porDia.get(dia);
    return { dia, rotulo: diaCurto(dia), entradas: s?.entradas ?? 0, saidas: s?.saidas ?? 0 };
  });
}

// ===================== Peças visuais =====================

function Sparkline({ dados, chave, cor }: { dados: object[]; chave: string; cor: string }) {
  const id = `spark-${chave}-${cor.replace("#", "")}`;
  return (
    <ResponsiveContainer width="100%" height={44}>
      <AreaChart data={dados} margin={{ top: 4, bottom: 0, left: 0, right: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={cor} stopOpacity={0.45} />
            <stop offset="100%" stopColor={cor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey={chave} stroke={cor} strokeWidth={2} fill={`url(#${id})`} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function Tendencia({ valor, invertida = false }: { valor: number | null; invertida?: boolean }) {
  if (valor === null) return <span className="text-xs text-fraco">sem comparação</span>;
  const bom = invertida ? valor < 0 : valor >= 0;
  const Icone = valor >= 0 ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${bom ? "text-emerald-600" : "text-red-600"}`}>
      <Icone className="h-3.5 w-3.5" /> {numeroBR(Math.abs(valor), 1)}%
    </span>
  );
}

function KpiCard({ titulo, valor, Icone, tom, rodape, children }: {
  titulo: string; valor: string; Icone: React.ElementType; tom: string; rodape?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <div className="cartao-brilho flex flex-col p-5">
      <div className="flex items-center gap-3">
        <span className={`rounded-xl p-2.5 ${tom}`}><Icone className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-suave">{titulo}</p>
          <p className="truncate text-2xl font-semibold tracking-tight text-forte">{valor}</p>
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="shrink-0 pb-1 text-xs text-suave">{rodape}</div>
        <div className="h-11 w-28">{children}</div>
      </div>
    </div>
  );
}

function Th({ col, children, direita = false, ordem, onOrdenar }: {
  col: string; children: React.ReactNode; direita?: boolean; ordem: { col: string; dir: 1 | -1 }; onOrdenar: (c: string) => void;
}) {
  const ativa = ordem.col === col;
  return (
    <th className={`px-4 py-3 font-medium ${direita ? "text-right" : "text-left"}`} aria-sort={ativa ? (ordem.dir === 1 ? "ascending" : "descending") : "none"}>
      <button onClick={() => onOrdenar(col)} className={`inline-flex items-center gap-1 uppercase hover:text-forte ${ativa ? "text-forte" : ""}`}>
        {children}
        {ativa ? <span className="text-destaque-texto">{ordem.dir === 1 ? "↑" : "↓"}</span> : <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />}
      </button>
    </th>
  );
}

// ===================== Painel =====================

export default function DashboardProdutos() {
  const { user } = useAuth();
  const cg = coresGrafico(useTema().escuro);

  const [produtos, setProdutos] = useState<Item[]>([]);
  const [movs, setMovs] = useState<Movimentacao[]>([]);
  const [rel30, setRel30] = useState<Relatorio | null>(null);
  const [rel90, setRel90] = useState<Relatorio | null>(null);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(true);

  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<{ col: string; dir: 1 | -1 }>({ col: "situacao", dir: 1 });
  const [pagina, setPagina] = useState(1);

  const buscar = useCallback(
    () =>
      Promise.all([
        apiFetch<Item[]>("/items"),
        apiFetch<Movimentacao[]>("/movimentacoes"),
        apiFetch<Relatorio>("/relatorios?dias=30"),
        apiFetch<Relatorio>("/relatorios?dias=90"),
      ])
        .then(([p, m, r30, r90]) => {
          setProdutos(p);
          setMovs(m);
          setRel30(r30);
          setRel90(r90);
          setErro("");
        })
        .catch((e) => setErro((e as Error).message))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    buscar();
  }, [buscar]);

  // ---------- cálculos ----------
  const d = useMemo(() => {
    if (!rel30 || !rel90) return null;
    const diaria = serieDiaria(rel30);
    const unidades = produtos.reduce((s, p) => s + p.quantidade, 0);
    const valor = produtos.reduce((s, p) => s + (p.custo || 0) * p.quantidade, 0);

    // Reconstrói o total de unidades dia a dia, voltando a partir do estoque atual
    let acumulado = unidades;
    const historico = [...diaria].reverse().map((dia) => {
      const ponto = { dia: dia.dia, unidades: acumulado };
      acumulado = acumulado - dia.entradas + dia.saidas;
      return ponto;
    }).reverse();
    const unidadesInicio = acumulado;

    // Cobertura e situação de cada produto (média de saídas dos últimos 30 dias)
    const mov = new Map(rel30.porProduto.map((x) => [x.produtoId, x.saidas]));
    const linhas = produtos.map((p) => {
      const saidas = mov.get(p._id) ?? 0;
      const media = saidas / rel30.dias;
      const cobertura = media > 0 ? p.quantidade / media : Infinity;
      const situacao: Situacao =
        p.quantidade === 0 ? "zerado" : media === 0 ? "parado" : cobertura < 7 ? "critico" : cobertura < 15 ? "atencao" : "ok";
      const sugestao = media > 0 ? Math.max(0, Math.ceil(media * META_COBERTURA - p.quantidade)) : 0;
      return { ...p, saidas, media, cobertura, situacao, sugestao, valor: (p.custo || 0) * p.quantidade };
    });

    const porArmazem = new Map<string, number>();
    linhas.forEach((l) => porArmazem.set(l.armazem || "Sem armazém", (porArmazem.get(l.armazem || "Sem armazém") || 0) + l.valor));

    // Semanas dos últimos 90 dias
    const d90 = serieDiaria(rel90);
    const semanas = [];
    for (let i = d90.length % 7; i < d90.length; i += 7) {
      const bloco = d90.slice(i, i + 7);
      semanas.push({ rotulo: bloco[0].rotulo, entradas: bloco.reduce((s, x) => s + x.entradas, 0), saidas: bloco.reduce((s, x) => s + x.saidas, 0) });
    }

    const mediaGeral = rel30.totais.saidas / rel30.dias;
    const reposicao = linhas.filter((l) => ["zerado", "critico", "atencao"].includes(l.situacao));

    return {
      diaria,
      historico,
      unidades,
      valor,
      linhas,
      reposicao,
      zerados: linhas.filter((l) => l.situacao === "zerado").length,
      parados: linhas.filter((l) => l.situacao === "parado"),
      armazens: [...porArmazem.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
      semanas,
      varUnidades: pct(unidades, unidadesInicio),
      varSaidas: pct(rel30.totais.saidas, rel30.totaisAnterior.saidas),
      varEntradas: pct(rel30.totais.entradas, rel30.totaisAnterior.entradas),
      cobertura: mediaGeral > 0 ? unidades / mediaGeral : Infinity,
      compra: linhas.reduce((s, l) => s + l.sugestao * (l.custo || 0), 0),
      criticos: [...linhas].filter((l) => l.situacao !== "parado").sort((a, b) => a.cobertura - b.cobertura).slice(0, 6),
    };
  }, [produtos, rel30, rel90]);

  // ---------- tabela ----------
  const filtrados = useMemo(() => {
    if (!d) return [];
    const termo = busca.trim().toLowerCase();
    return d.linhas
      .filter((p) => !termo || p.nome.toLowerCase().includes(termo) || (p.armazem || "").toLowerCase().includes(termo))
      .sort((a, b) => {
        const { col, dir } = ordem;
        if (col === "situacao") return (SITUACAO[a.situacao].ordem - SITUACAO[b.situacao].ordem || a.cobertura - b.cobertura) * dir;
        if (col === "nome" || col === "armazem") return String(a[col] ?? "").localeCompare(String(b[col] ?? ""), "pt-BR") * dir;
        return (Number(a[col as "quantidade"]) - Number(b[col as "quantidade"])) * dir;
      });
  }, [d, busca, ordem]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const visiveis = filtrados.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA);
  const ordenar = (col: string) => setOrdem((o) => (o.col === col ? { col, dir: (o.dir * -1) as 1 | -1 } : { col, dir: 1 }));

  const periodo = rel30 ? `${diaCurto(rel30.inicio)} – ${diaCurto(new Date().toISOString())}` : "";

  return (
    <div className="space-y-6">
      {/* SAUDAÇÃO */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-suave">{saudacao()}, {user?.nome?.split(" ")[0]} 👋</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-forte sm:text-4xl">Painel de Estoque</h1>
          <p className="mt-1.5 text-sm text-suave">Acompanhe. Planeje. Reponha. A visão completa do seu estoque.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl border border-borda bg-superficie/60 px-3.5 py-2 text-sm text-texto">
            <CalendarDays className="h-4 w-4 text-fraco" /> Últimos 30 dias {periodo && <span className="text-suave">· {periodo}</span>}
          </span>
          <button onClick={() => { setLoading(true); buscar(); }} className="botao-secundario rounded-xl" aria-label="Atualizar dados">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <Link href="/adicionarProduto" className="botao-primario rounded-xl"><Plus className="h-4 w-4" /> Novo produto</Link>
        </div>
      </div>

      {erro && <div className="alerta-erro">{erro}</div>}

      {/* INDICADORES */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {!d ? (
          [0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-[132px] rounded-2xl" />)
        ) : (
          <>
            <KpiCard titulo="Valor em estoque" valor={formatarMoeda(d.valor)} Icone={DollarSign} tom="bg-violet-500/15 text-destaque-texto"
              rodape={<span className="text-suave">{produtos.length} produtos · {d.armazens.length} armazéns</span>}>
              <Sparkline dados={d.historico} chave="unidades" cor="#8b5cf6" />
            </KpiCard>
            <KpiCard titulo="Unidades em estoque" valor={numeroBR(d.unidades)} Icone={Layers} tom="bg-indigo-500/15 text-indigo-500"
              rodape={<><Tendencia valor={d.varUnidades} /><span className="block">vs. 30 dias atrás</span></>}>
              <Sparkline dados={d.historico} chave="unidades" cor="#6366f1" />
            </KpiCard>
            <KpiCard titulo="Saídas (30 dias)" valor={`${numeroBR(rel30!.totais.saidas)} un`} Icone={ArrowUpRight} tom="bg-cyan-500/15 text-cyan-500"
              rodape={<><Tendencia valor={d.varSaidas} /><span className="block">vs. mês anterior</span></>}>
              <Sparkline dados={d.diaria} chave="saidas" cor="#22d3ee" />
            </KpiCard>
            <KpiCard titulo="Precisam de reposição" valor={numeroBR(d.reposicao.length)} Icone={AlertTriangle}
              tom={d.reposicao.length ? "bg-amber-500/15 text-amber-500" : "bg-emerald-500/15 text-emerald-500"}
              rodape={<span className="text-suave">{d.zerados} sem estoque</span>}>
              <div className="flex h-full items-end gap-1">
                {(["zerado", "critico", "atencao", "ok", "parado"] as Situacao[]).map((s) => {
                  const n = d.linhas.filter((l) => l.situacao === s).length;
                  const cor = { zerado: "bg-red-500", critico: "bg-orange-500", atencao: "bg-amber-400", ok: "bg-emerald-500", parado: "bg-slate-400" }[s];
                  return <div key={s} title={`${SITUACAO[s].texto}: ${n}`} className={`flex-1 rounded-t ${cor}`} style={{ height: `${Math.max(8, (n / Math.max(1, d.linhas.length)) * 100)}%`, opacity: 0.85 }} />;
                })}
              </div>
            </KpiCard>
          </>
        )}
      </div>

      {/* MOVIMENTAÇÃO + RESUMO */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="cartao p-5 lg:col-span-2">
          <TituloSecao titulo="Movimentação" ajuda="Unidades que entraram e saíram por dia nos últimos 30 dias" />
          {!d ? <Esqueleto className="h-[260px]" /> : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={d.diaria} margin={{ left: -16, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gEnt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.35} /><stop offset="100%" stopColor="#34d399" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gSai" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={cg.grade} strokeDasharray="3 3" />
                <XAxis dataKey="rotulo" tick={{ fill: cg.eixo, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis tick={{ fill: cg.eixo, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={cg.tooltip} />
                <Legend iconType="circle" align="right" verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="entradas" name="Entradas" stroke="#34d399" strokeWidth={2} fill="url(#gEnt)" />
                <Area type="monotone" dataKey="saidas" name="Saídas" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#gSai)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="cartao flex flex-col p-5">
          <TituloSecao titulo="Resumo do mês" />
          {!d ? <Esqueleto className="h-[240px]" /> : (
            <>
              <dl className="space-y-3 text-sm">
                {[
                  ["Entradas", `${numeroBR(rel30!.totais.entradas)} un`, <Tendencia key="e" valor={d.varEntradas} />],
                  ["Saídas", `${numeroBR(rel30!.totais.saidas)} un`, <Tendencia key="s" valor={d.varSaidas} />],
                ].map(([k, v, t]) => (
                  <div key={k as string} className="flex items-center justify-between gap-3">
                    <dt className="text-suave">{k}</dt>
                    <dd className="flex items-center gap-3"><span className="font-semibold tabular-nums text-forte">{v}</span><span className="w-14 text-right">{t}</span></dd>
                  </div>
                ))}
              </dl>
              <div className="my-4 border-t border-borda" />
              <dl className="space-y-3 text-sm">
                {[
                  ["Saldo do mês", `${rel30!.totais.entradas - rel30!.totais.saidas >= 0 ? "+" : ""}${numeroBR(rel30!.totais.entradas - rel30!.totais.saidas)} un`],
                  ["Cobertura média", Number.isFinite(d.cobertura) ? `${numeroBR(d.cobertura)} dias` : "—"],
                  ["Itens parados", `${d.parados.length} (${moedaCurta(d.parados.reduce((s, p) => s + p.valor, 0))})`],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-3">
                    <dt className="text-suave">{k}</dt>
                    <dd className="font-semibold tabular-nums text-forte">{v}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/GraficoEstoque" className="mt-auto flex items-center justify-between rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 transition hover:bg-violet-500/15">
                <span className="text-sm font-semibold text-forte">Compra sugerida</span>
                <span className="font-bold tabular-nums text-destaque-texto">{formatarMoeda(d.compra)}</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* VALOR POR ARMAZÉM + SEMANAS */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="cartao p-5">
          <TituloSecao titulo="Valor por armazém" ajuda="Onde está o dinheiro investido em estoque" />
          {!d ? <Esqueleto className="h-[220px]" /> : (
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-[200px] w-[200px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={d.armazens} dataKey="value" nameKey="name" innerRadius={66} outerRadius={92} paddingAngle={3} stroke="none" cornerRadius={4}>
                      {d.armazens.map((_, i) => <Cell key={i} fill={CORES[i % CORES.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatarMoeda(Number(v))} contentStyle={cg.tooltip} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-bold text-forte">{moedaCurta(d.valor)}</span>
                  <span className="text-xs text-suave">em estoque</span>
                </div>
              </div>
              <ul className="w-full space-y-3 text-sm">
                {d.armazens.map((a, i) => (
                  <li key={a.name} className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CORES[i % CORES.length] }} />
                    <span className="flex-1 truncate text-texto">{a.name}</span>
                    <span className="font-semibold tabular-nums text-forte">{numeroBR(d.valor ? (a.value / d.valor) * 100 : 0)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="cartao p-5">
          <TituloSecao titulo="Entradas x saídas por semana" ajuda="Últimas 12 semanas" />
          {!d ? <Esqueleto className="h-[220px]" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.semanas} margin={{ left: -16, right: 4 }} barGap={4}>
                <defs>
                  <linearGradient id="bEnt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0.7} /></linearGradient>
                  <linearGradient id="bSai" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a78bfa" /><stop offset="100%" stopColor="#6366f1" stopOpacity={0.7} /></linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={cg.grade} strokeDasharray="3 3" />
                <XAxis dataKey="rotulo" tick={{ fill: cg.eixo, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: cg.eixo, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: cg.cursor }} contentStyle={cg.tooltip} />
                <Legend iconType="circle" align="right" verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="entradas" name="Entradas" fill="url(#bEnt)" radius={[4, 4, 0, 0]} maxBarSize={14} />
                <Bar dataKey="saidas" name="Saídas" fill="url(#bSai)" radius={[4, 4, 0, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* COBERTURA + ATIVIDADE */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="cartao p-5">
          <TituloSecao titulo="Cobertura dos itens críticos" ajuda={`Por quantos dias o estoque dura no ritmo atual (barra cheia = ${META_COBERTURA} dias ou mais)`}>
            <Link href="/GraficoEstoque" className="link text-xs">Ver todos</Link>
          </TituloSecao>
          {!d ? <Esqueleto className="h-[220px]" /> : d.criticos.length === 0 ? (
            <p className="py-10 text-center text-sm text-fraco">Sem dados de saída no período.</p>
          ) : (
            <ul className="space-y-4">
              {d.criticos.map((p) => {
                const largura = p.quantidade === 0 ? 0 : Math.min(100, (p.cobertura / META_COBERTURA) * 100);
                const cor = p.situacao === "zerado" || p.situacao === "critico" ? "from-red-500 to-orange-400" : p.situacao === "atencao" ? "from-amber-400 to-yellow-300" : "from-violet-500 to-cyan-400";
                return (
                  <li key={p._id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] items-center gap-4 text-sm">
                    <span className="truncate">
                      <span className="font-medium text-forte">{p.nome}</span>
                      <span className="block truncate text-xs text-suave">{p.armazem || "Sem armazém"}</span>
                    </span>
                    <div className="h-2 overflow-hidden rounded-full bg-elevado">
                      <div className={`h-full rounded-full bg-gradient-to-r ${cor}`} style={{ width: `${Math.max(largura, 2)}%` }} />
                    </div>
                    <span className="w-16 text-right font-semibold tabular-nums text-forte">
                      {p.quantidade === 0 ? "zerado" : `${numeroBR(p.cobertura)} d`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="cartao p-5">
          <TituloSecao titulo="Atividade recente">
            <Link href="/RegistroMovimentacao" className="link text-xs">Ver todas</Link>
          </TituloSecao>
          {loading && movs.length === 0 ? <Esqueleto className="h-[220px]" /> : movs.length === 0 ? (
            <p className="py-10 text-center text-sm text-fraco">Nenhuma movimentação ainda.</p>
          ) : (
            <ul className="divide-y divide-borda-suave">
              {movs.slice(0, 5).map((m) => (
                <li key={m._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ${m.tipo === "entrada" ? "bg-emerald-50 text-emerald-600 ring-emerald-500/20" : "bg-violet-500/10 text-destaque-texto ring-violet-500/20"}`}>
                    {m.tipo === "entrada" ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-forte">{m.tipo === "entrada" ? "Entrada de" : "Saída de"} {m.produto}</p>
                    <p className="text-xs text-suave">{new Date(m.data).toLocaleDateString("pt-BR")} · {tempoRelativo(m.data)}</p>
                  </div>
                  <span className={`text-sm font-semibold tabular-nums ${m.tipo === "entrada" ? "text-emerald-600" : "text-texto"}`}>
                    {m.tipo === "entrada" ? "+" : "−"}{numeroBR(m.quantidade)} un
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* TABELA */}
      <div className="cartao overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-borda p-4">
          <div className="mr-auto">
            <h3 className="font-semibold text-forte">Situação dos produtos</h3>
            <p className="text-xs text-suave">Ordenado pelos que precisam de atenção primeiro</p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fraco" />
            <input value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} placeholder="Filtrar produto ou armazém..." className="campo w-64 pl-9" aria-label="Filtrar produtos" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-elevado/40 text-xs tracking-wide text-suave">
              <tr>
                <Th col="nome" ordem={ordem} onOrdenar={ordenar}>Produto</Th>
                <Th col="armazem" ordem={ordem} onOrdenar={ordenar}>Armazém</Th>
                <Th col="quantidade" direita ordem={ordem} onOrdenar={ordenar}>Estoque</Th>
                <Th col="valor" direita ordem={ordem} onOrdenar={ordenar}>Valor</Th>
                <Th col="saidas" direita ordem={ordem} onOrdenar={ordenar}>Saídas 30d</Th>
                <Th col="dataChegada" ordem={ordem} onOrdenar={ordenar}>Chegada</Th>
                <Th col="situacao" ordem={ordem} onOrdenar={ordenar}>Situação</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borda-suave">
              {!d ? (
                [...Array(5)].map((_, i) => <tr key={i}><td colSpan={7} className="px-4 py-3"><Esqueleto className="h-5 w-full" /></td></tr>)
              ) : visiveis.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-fraco">Nenhum produto encontrado.</td></tr>
              ) : (
                visiveis.map((p) => (
                  <tr key={p._id} className="hover:bg-elevado/50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-forte">{p.nome}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-texto">{p.armazem || "—"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{numeroBR(p.quantidade)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums text-forte">{formatarMoeda(p.valor)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{numeroBR(p.saidas)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-suave">{formatarData(p.dataChegada)}</td>
                    <td className="px-4 py-3"><span className={`selo ${SITUACAO[p.situacao].classe}`}>{SITUACAO[p.situacao].texto}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-borda px-4 py-3 text-sm text-suave">
          <span>{filtrados.length === 0 ? "0 produtos" : `${(paginaAtual - 1) * POR_PAGINA + 1}–${Math.min(paginaAtual * POR_PAGINA, filtrados.length)} de ${filtrados.length}`}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPagina(paginaAtual - 1)} disabled={paginaAtual === 1} className="rounded-lg p-1.5 hover:bg-elevado disabled:opacity-40" aria-label="Página anterior"><ChevronLeft className="h-4 w-4" /></button>
            <span className="px-2 tabular-nums">{paginaAtual} / {totalPaginas}</span>
            <button onClick={() => setPagina(paginaAtual + 1)} disabled={paginaAtual === totalPaginas} className="rounded-lg p-1.5 hover:bg-elevado disabled:opacity-40" aria-label="Próxima página"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
