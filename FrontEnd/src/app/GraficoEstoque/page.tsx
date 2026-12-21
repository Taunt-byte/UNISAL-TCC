"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area, Bar, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { AlertTriangle, CalendarClock, DollarSign, ShoppingCart, TrendingDown, TrendingUp } from "lucide-react";
import Pagina from "../components/Pagina";
import { coresGrafico, useTema } from "../context/TemaContext";
import { CabecalhoPagina, Cartao, Esqueleto, Kpi, TituloSecao, moedaCurta, numeroBR } from "../components/ui";
import { Armazem, Item } from "../components/types";
import { apiFetch, formatarMoeda } from "../lib/api";

// ===================== Tipos e regras de negócio =====================

interface Relatorio {
  dias: number;
  inicio: string;
  serie: { dia: string; entradas: number; saidas: number }[];
  totais: { entradas: number; saidas: number };
  totaisAnterior: { entradas: number; saidas: number };
  porProduto: { produtoId: string; entradas: number; saidas: number }[];
}

const META_COBERTURA = 30; // a sugestão de compra repõe o suficiente para 30 dias de vendas
const PERIODOS = [7, 30, 90] as const;
const CORES_ARMAZEM = ["#7c3aed", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#64748b"];

type Situacao = "zerado" | "critico" | "atencao" | "ok" | "parado";
const SITUACAO: Record<Situacao, { texto: string; classe: string; ordem: number }> = {
  zerado: { texto: "Sem estoque", classe: "bg-red-50 text-red-700 ring-red-600/20", ordem: 0 },
  critico: { texto: "Crítico", classe: "bg-orange-50 text-orange-700 ring-orange-600/20", ordem: 1 },
  atencao: { texto: "Atenção", classe: "bg-amber-50 text-amber-700 ring-amber-600/20", ordem: 2 },
  ok: { texto: "Saudável", classe: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", ordem: 3 },
  parado: { texto: "Parado", classe: "bg-elevado text-texto ring-slate-500/20", ordem: 4 },
};

/** Cobertura = por quantos dias o estoque atual dura no ritmo de vendas do período */
function situacaoDe(qtd: number, cobertura: number, mediaDia: number): Situacao {
  if (qtd === 0) return "zerado";
  if (mediaDia === 0) return "parado";
  if (cobertura < 7) return "critico";
  if (cobertura < 15) return "atencao";
  return "ok";
}

const diaCurto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Preenche os dias sem movimento e, no período de 90 dias, agrupa por semana */
function montarSerie(rel: Relatorio) {
  const porDia = new Map(rel.serie.map((s) => [s.dia, s]));
  const dias = [];
  const inicio = new Date(`${rel.inicio}T00:00:00Z`);
  for (let i = 0; i < rel.dias; i++) {
    const d = new Date(inicio.getTime() + i * 86400000).toISOString().slice(0, 10);
    const s = porDia.get(d);
    dias.push({ rotulo: diaCurto(d), entradas: s?.entradas ?? 0, saidas: s?.saidas ?? 0 });
  }
  if (rel.dias <= 30) return dias;

  const semanas = [];
  for (let i = 0; i < dias.length; i += 7) {
    const bloco = dias.slice(i, i + 7);
    semanas.push({
      rotulo: bloco[0].rotulo,
      entradas: bloco.reduce((s, d) => s + d.entradas, 0),
      saidas: bloco.reduce((s, d) => s + d.saidas, 0),
    });
  }
  return semanas;
}

// ===================== Página =====================

function Painel() {
  const cg = coresGrafico(useTema().escuro);
  const [dias, setDias] = useState<number>(30);
  const [armazem, setArmazem] = useState("");
  const [itens, setItens] = useState<Item[]>([]);
  const [armazens, setArmazens] = useState<Armazem[]>([]);
  const [rel, setRel] = useState<Relatorio | null>(null);
  const [erro, setErro] = useState("");
  const [soCompras, setSoCompras] = useState(true);

  const buscar = useCallback(
    (d: number, a: string) =>
      Promise.all([
        apiFetch<Item[]>("/items"),
        apiFetch<Armazem[]>("/armazens"),
        apiFetch<Relatorio>(`/relatorios?dias=${d}&armazem=${encodeURIComponent(a)}`),
      ])
        .then(([i, arm, r]) => {
          setItens(i);
          setArmazens(arm);
          setRel(r);
          setErro("");
        })
        .catch((e) => setErro((e as Error).message)),
    []
  );

  useEffect(() => {
    buscar(dias, armazem);
  }, [buscar, dias, armazem]);

  // ---------- análise por produto ----------
  const analise = useMemo(() => {
    if (!rel) return null;
    const mov = new Map(rel.porProduto.map((p) => [p.produtoId, p]));
    const linhas = itens
      .filter((i) => !armazem || i.armazem === armazem)
      .map((i) => {
        const saidas = mov.get(i._id)?.saidas ?? 0;
        const mediaDia = saidas / rel.dias;
        const cobertura = mediaDia > 0 ? i.quantidade / mediaDia : Infinity;
        const sugestao = mediaDia > 0 ? Math.max(0, Math.ceil(mediaDia * META_COBERTURA - i.quantidade)) : 0;
        return {
          ...i,
          valor: (i.custo || 0) * i.quantidade,
          saidas,
          mediaDia,
          cobertura,
          sugestao,
          custoSugestao: sugestao * (i.custo || 0),
          situacao: situacaoDe(i.quantidade, cobertura, mediaDia),
        };
      });

    const valorTotal = linhas.reduce((s, l) => s + l.valor, 0);
    const unidades = linhas.reduce((s, l) => s + l.quantidade, 0);
    const mediaGeral = rel.totais.saidas / rel.dias;
    const parados = linhas.filter((l) => l.situacao === "parado");
    const emRisco = linhas.filter((l) => l.situacao === "zerado" || l.situacao === "critico");

    // Curva ABC: ordena pelo valor e acumula. A = até 80% do valor, B = até 95%, C = resto
    let acumulado = 0;
    const abc = [...linhas]
      .filter((l) => l.valor > 0)
      .sort((a, b) => b.valor - a.valor)
      .map((l) => {
        const antes = acumulado;
        acumulado += l.valor;
        const pct = valorTotal ? (acumulado / valorTotal) * 100 : 0;
        const classe = antes / (valorTotal || 1) < 0.8 ? "A" : antes / (valorTotal || 1) < 0.95 ? "B" : "C";
        return { ...l, pctAcumulado: pct, classe };
      });
    const resumoABC = (["A", "B", "C"] as const).map((c) => {
      const grupo = abc.filter((x) => x.classe === c);
      const valor = grupo.reduce((s, x) => s + x.valor, 0);
      return { classe: c, itens: grupo.length, valor, pct: valorTotal ? (valor / valorTotal) * 100 : 0 };
    });

    const porArmazem = new Map<string, number>();
    linhas.forEach((l) => porArmazem.set(l.armazem || "Sem armazém", (porArmazem.get(l.armazem || "Sem armazém") || 0) + l.valor));

    return {
      linhas,
      valorTotal,
      unidades,
      cobertura: mediaGeral > 0 ? unidades / mediaGeral : Infinity,
      parados,
      valorParado: parados.reduce((s, l) => s + l.valor, 0),
      emRisco,
      abc,
      resumoABC,
      maisVendidos: [...linhas].filter((l) => l.saidas > 0).sort((a, b) => b.saidas - a.saidas).slice(0, 6),
      valorArmazem: [...porArmazem.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
      compras: linhas.filter((l) => l.sugestao > 0),
    };
  }, [rel, itens, armazem]);

  const serie = useMemo(() => (rel ? montarSerie(rel) : []), [rel]);
  const variacao = rel && rel.totaisAnterior.saidas > 0
    ? ((rel.totais.saidas - rel.totaisAnterior.saidas) / rel.totaisAnterior.saidas) * 100
    : null;

  const tabela = useMemo(() => {
    if (!analise) return [];
    return (soCompras ? analise.linhas.filter((l) => l.sugestao > 0 || l.situacao === "zerado") : analise.linhas)
      .slice()
      .sort((a, b) => SITUACAO[a.situacao].ordem - SITUACAO[b.situacao].ordem || a.cobertura - b.cobertura);
  }, [analise, soCompras]);

  const carregando = !analise;

  return (
    <>
      <CabecalhoPagina titulo="Painel Avançado de Estoque" subtitulo="Movimentação, concentração de valor e previsão de reposição">
        <div className="inline-flex rounded-lg border border-borda bg-superficie p-0.5 shadow-sm" role="group" aria-label="Período">
          {PERIODOS.map((p) => (
            <button
              key={p}
              onClick={() => setDias(p)}
              aria-pressed={dias === p}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${dias === p ? "bg-violet-600 text-white" : "text-texto hover:bg-elevado"}`}
            >
              {p} dias
            </button>
          ))}
        </div>
        <select value={armazem} onChange={(e) => setArmazem(e.target.value)} className="campo w-auto" aria-label="Armazém">
          <option value="">Todos os armazéns</option>
          {armazens.map((a) => <option key={a._id} value={a.nome}>{a.nome}</option>)}
        </select>
      </CabecalhoPagina>

      {erro && <div className="alerta-erro mb-6">{erro}</div>}

      {/* INDICADORES */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {carregando ? (
          [0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-[118px]" />)
        ) : (
          <>
            <Kpi
              titulo="Valor em estoque"
              valor={formatarMoeda(analise.valorTotal)}
              detalhe={`${numeroBR(analise.unidades)} unidades em ${analise.linhas.length} itens`}
              Icone={DollarSign}
            />
            <Kpi
              titulo={`Saídas em ${dias} dias`}
              valor={`${numeroBR(rel!.totais.saidas)} un`}
              Icone={variacao !== null && variacao < 0 ? TrendingDown : TrendingUp}
              detalhe={
                variacao === null ? "Sem dados do período anterior" : (
                  <span className={variacao >= 0 ? "text-emerald-600" : "text-red-600"}>
                    {variacao >= 0 ? "▲" : "▼"} {numeroBR(Math.abs(variacao), 1)}% <span className="text-suave">vs. {dias} dias anteriores</span>
                  </span>
                )
              }
            />
            <Kpi
              titulo="Cobertura do estoque"
              valor={Number.isFinite(analise.cobertura) ? `${numeroBR(analise.cobertura)} dias` : "—"}
              detalhe="Quanto o estoque dura no ritmo atual de saídas"
              Icone={CalendarClock}
            />
            <Kpi
              titulo="Itens em risco"
              valor={numeroBR(analise.emRisco.length)}
              tom={analise.emRisco.length ? "vermelho" : "verde"}
              Icone={AlertTriangle}
              detalhe={`Zerados ou com menos de 7 dias · ${analise.parados.length} parados (${moedaCurta(analise.valorParado)})`}
            />
          </>
        )}
      </div>

      {/* MOVIMENTAÇÃO + MAIS VENDIDOS */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Cartao className="p-5 lg:col-span-2">
          <TituloSecao
            titulo="Entradas x saídas"
            ajuda={`Unidades que entraram (compras/reposições) e saíram (vendas/consumo) ${dias > 30 ? "por semana" : "por dia"}. Saídas constantemente acima das entradas indicam que o estoque está diminuindo.`}
          />
          {carregando ? <Esqueleto className="h-[280px]" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={serie} margin={{ left: -10, right: 8 }}>
                <defs>
                  <linearGradient id="gradSaidas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={cg.grade} />
                <XAxis dataKey="rotulo" tick={{ fill: cg.eixo, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis tick={{ fill: cg.eixo, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={cg.tooltip} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="entradas" name="Entradas" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Area dataKey="saidas" name="Saídas" type="monotone" stroke="#7c3aed" strokeWidth={2} fill="url(#gradSaidas)" />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </Cartao>

        <Cartao className="p-5">
          <TituloSecao titulo="Mais vendidos" ajuda={`Produtos com mais saídas nos últimos ${dias} dias.`} />
          {carregando ? <Esqueleto className="h-[240px]" /> : analise.maisVendidos.length === 0 ? (
            <p className="py-12 text-center text-sm text-fraco">Nenhuma saída no período</p>
          ) : (
            <ul className="space-y-3">
              {analise.maisVendidos.map((p, i) => (
                <li key={p._id}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate">
                      <span className="mr-2 tabular-nums text-fraco">{i + 1}.</span>
                      <span className="font-medium text-forte">{p.nome}</span>
                      <span className="text-xs text-fraco"> · {p.armazem || "Sem armazém"}</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-forte">{numeroBR(p.saidas)} un</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-elevado">
                    <div className="h-1.5 rounded-full bg-destaque-suave0" style={{ width: `${(p.saidas / analise.maisVendidos[0].saidas) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>

      {/* CURVA ABC + VALOR POR ARMAZÉM */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Cartao className="p-5 lg:col-span-2">
          <TituloSecao
            titulo="Curva ABC do valor em estoque"
            ajuda="Poucos itens costumam concentrar a maior parte do dinheiro parado em estoque. Classe A = itens que somam 80% do valor (merecem controle rigoroso), B = os próximos 15%, C = os últimos 5%."
          />
          {carregando ? <Esqueleto className="h-[300px]" /> : (
            <>
              <div className="mb-4 grid grid-cols-3 gap-3">
                {analise.resumoABC.map((r) => (
                  <div key={r.classe} className="rounded-lg border border-borda px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white ${r.classe === "A" ? "bg-violet-600" : r.classe === "B" ? "bg-violet-400" : "bg-violet-200 text-violet-800 dark:bg-violet-900 dark:text-violet-200"}`}>
                        {r.classe}
                      </span>
                      <span className="text-sm font-semibold text-forte">{numeroBR(r.pct, 0)}% do valor</span>
                    </div>
                    <p className="mt-1 text-xs text-suave">{r.itens} {r.itens === 1 ? "item" : "itens"} · {moedaCurta(r.valor)}</p>
                  </div>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={analise.abc.slice(0, 20)} margin={{ left: 0, right: 0 }}>
                  <CartesianGrid vertical={false} stroke={cg.grade} />
                  <XAxis dataKey="nome" tick={false} axisLine={{ stroke: cg.grade }} height={8} />
                  <YAxis yAxisId="v" tickFormatter={moedaCurta} tick={{ fill: cg.eixo, fontSize: 11 }} axisLine={false} tickLine={false} width={70} />
                  <YAxis yAxisId="p" orientation="right" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: cg.eixo, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip
                    contentStyle={cg.tooltip}
                    labelFormatter={(_, p) => (p?.[0] ? `${p[0].payload.nome} · ${p[0].payload.armazem || "Sem armazém"} (classe ${p[0].payload.classe})` : "")}
                    formatter={(v, nome) => (nome === "Acumulado" ? [`${numeroBR(Number(v), 1)}%`, nome] : [formatarMoeda(Number(v)), nome])}
                  />
                  <Bar yAxisId="v" dataKey="valor" name="Valor em estoque" radius={[4, 4, 0, 0]} maxBarSize={28}>
                    {analise.abc.slice(0, 20).map((x) => (
                      <Cell key={x._id} fill={x.classe === "A" ? "#7c3aed" : x.classe === "B" ? "#a78bfa" : "#ddd6fe"} />
                    ))}
                  </Bar>
                  <Line yAxisId="p" dataKey="pctAcumulado" name="Acumulado" type="monotone" stroke="#f59e0b" strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
              {analise.abc.length > 20 && <p className="mt-1 text-xs text-fraco">Mostrando os 20 itens de maior valor de {analise.abc.length}.</p>}
            </>
          )}
        </Cartao>

        <Cartao className="p-5">
          <TituloSecao titulo="Valor por armazém" ajuda="Onde está o dinheiro investido em estoque." />
          {carregando ? <Esqueleto className="h-[300px]" /> : analise.valorArmazem.length === 0 ? (
            <p className="py-12 text-center text-sm text-fraco">Sem dados</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={analise.valorArmazem} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
                    {analise.valorArmazem.map((_, i) => <Cell key={i} fill={CORES_ARMAZEM[i % CORES_ARMAZEM.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatarMoeda(Number(v))} contentStyle={cg.tooltip} />
                </PieChart>
              </ResponsiveContainer>
              <ul className="mt-2 space-y-2 text-sm">
                {analise.valorArmazem.map((a, i) => (
                  <li key={a.name} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: CORES_ARMAZEM[i % CORES_ARMAZEM.length] }} />
                    <span className="flex-1 truncate text-texto">{a.name}</span>
                    <span className="tabular-nums text-suave">{numeroBR(analise.valorTotal ? (a.value / analise.valorTotal) * 100 : 0, 0)}%</span>
                    <span className="w-24 text-right font-medium tabular-nums text-forte">{moedaCurta(a.value)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Cartao>
      </div>

      {/* PREVISÃO DE REPOSIÇÃO */}
      <Cartao className="mt-6 overflow-hidden">
        <div className="border-b border-borda p-5">
          <TituloSecao
            titulo="Previsão de reposição e sugestão de compra"
            ajuda={`Com base na média de saídas dos últimos ${dias} dias, estima em quantos dias cada item acaba e quanto comprar para ter estoque para ${META_COBERTURA} dias. Itens "parados" não tiveram saída no período.`}
          >
            {analise && (
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-suave">Compra sugerida</p>
                  <p className="font-semibold text-forte">
                    {formatarMoeda(analise.compras.reduce((s, c) => s + c.custoSugestao, 0))}
                    <span className="ml-1 text-xs font-normal text-suave">({analise.compras.length} itens)</span>
                  </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-texto">
                  <input type="checkbox" checked={soCompras} onChange={(e) => setSoCompras(e.target.checked)} className="h-4 w-4 accent-violet-600" />
                  Só o que precisa comprar
                </label>
              </div>
            )}
          </TituloSecao>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-fundo text-xs uppercase tracking-wide text-suave">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Produto</th>
                <th className="px-4 py-3 text-left font-medium">Armazém</th>
                <th className="px-4 py-3 text-right font-medium">Estoque</th>
                <th className="px-4 py-3 text-right font-medium">Saídas ({dias}d)</th>
                <th className="px-4 py-3 text-right font-medium">Média/dia</th>
                <th className="px-4 py-3 text-right font-medium">Dura</th>
                <th className="px-4 py-3 text-left font-medium">Situação</th>
                <th className="px-4 py-3 text-right font-medium">Comprar</th>
                <th className="px-4 py-3 text-right font-medium">Custo estimado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borda-suave">
              {carregando ? (
                [...Array(5)].map((_, i) => <tr key={i}><td colSpan={9} className="px-4 py-3"><Esqueleto className="h-5 w-full" /></td></tr>)
              ) : tabela.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-fraco">Nenhum item precisa de reposição agora. 🎉</td></tr>
              ) : (
                tabela.map((l) => {
                  const s = SITUACAO[l.situacao];
                  return (
                    <tr key={l._id} className="hover:bg-elevado/60">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-forte">{l.nome}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-texto">{l.armazem || "—"}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{numeroBR(l.quantidade)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{numeroBR(l.saidas)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{numeroBR(l.mediaDia, 1)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                        {l.quantidade === 0 ? "—" : Number.isFinite(l.cobertura) ? `${numeroBR(l.cobertura)} dias` : "∞"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${s.classe}`}>{s.texto}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-forte">
                        {l.sugestao > 0 ? (
                          <span className="inline-flex items-center gap-1"><ShoppingCart className="h-3.5 w-3.5 text-violet-500" />{numeroBR(l.sugestao)}</span>
                        ) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{l.sugestao > 0 ? formatarMoeda(l.custoSugestao) : "—"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Cartao>
    </>
  );
}

export default function GraficoEstoque() {
  return (
    <Pagina protegido>
      <Painel />
    </Pagina>
  );
}
