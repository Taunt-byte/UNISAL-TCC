"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Check } from "lucide-react";
import Pagina from "../components/Pagina";
import { Aviso, CabecalhoPagina, Cartao, TituloSecao, numeroBR } from "../components/ui";
import { apiFetch } from "../lib/api";
import { Item, Movimentacao } from "../components/types";

function Movimentacoes() {
  const [movs, setMovs] = useState<Movimentacao[]>([]);
  const [itens, setItens] = useState<Item[]>([]);
  const [form, setForm] = useState({ produtoId: "", tipo: "entrada" as "entrada" | "saida", quantidade: "" });
  const [aviso, setAviso] = useState<{ tipo: "erro" | "sucesso"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [filtro, setFiltro] = useState<"" | "entrada" | "saida">("");

  useEffect(() => {
    apiFetch<Movimentacao[]>("/movimentacoes").then(setMovs).catch((e) => setAviso({ tipo: "erro", texto: e.message }));
    apiFetch<Item[]>("/items").then(setItens).catch(() => setItens([]));
  }, []);

  const selecionado = itens.find((i) => i._id === form.produtoId);
  const itensOrdenados = useMemo(() => [...itens].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")), [itens]);
  const lista = filtro ? movs.filter((m) => m.tipo === filtro) : movs;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    if (!form.produtoId || !form.quantidade) {
      setAviso({ tipo: "erro", texto: "Selecione o produto e informe a quantidade." });
      return;
    }
    setEnviando(true);
    try {
      const data = await apiFetch<{ mov: Movimentacao; novoEstoque: number }>("/movimentacoes", {
        method: "POST",
        body: JSON.stringify({ ...form, quantidade: Number(form.quantidade) }),
      });
      setMovs((prev) => [data.mov, ...prev]);
      setItens((prev) => prev.map((i) => (i._id === form.produtoId ? { ...i, quantidade: data.novoEstoque } : i)));
      setAviso({ tipo: "sucesso", texto: `${form.tipo === "entrada" ? "Entrada" : "Saída"} registrada. Estoque atual de ${data.mov.produto}: ${data.novoEstoque} un.` });
      setForm({ ...form, quantidade: "" });
    } catch (err) {
      setAviso({ tipo: "erro", texto: (err as Error).message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <CabecalhoPagina titulo="Movimentações" subtitulo="Registre entradas (compras, devoluções) e saídas (vendas, consumo) de produtos" />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* FORMULÁRIO */}
        <Cartao className="h-fit p-6">
          <TituloSecao titulo="Nova movimentação" />
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo">
              {(["entrada", "saida"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={form.tipo === t}
                  onClick={() => setForm({ ...form, tipo: t })}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                    form.tipo === t
                      ? t === "entrada" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"
                      : "border-borda text-suave hover:bg-elevado"
                  }`}
                >
                  {t === "entrada" ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  {t === "entrada" ? "Entrada" : "Saída"}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="produto" className="rotulo">Produto</label>
              <select id="produto" value={form.produtoId} onChange={(e) => setForm({ ...form, produtoId: e.target.value })} className="campo">
                <option value="">Selecione...</option>
                {itensOrdenados.map((i) => (
                  <option key={i._id} value={i._id}>{i.nome}{i.armazem ? ` — ${i.armazem}` : ""}</option>
                ))}
              </select>
              {selecionado && (
                <p className="mt-1.5 text-xs text-suave">Estoque atual: <strong className="text-forte">{numeroBR(selecionado.quantidade)} un</strong></p>
              )}
            </div>
            <div>
              <label htmlFor="qtd" className="rotulo">Quantidade</label>
              <input id="qtd" type="number" min={1} step={1} value={form.quantidade} onChange={(e) => setForm({ ...form, quantidade: e.target.value })} className="campo" />
            </div>
            {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
            <button type="submit" disabled={enviando} className="botao-primario w-full py-2.5">
              <Check className="h-4 w-4" /> {enviando ? "Registrando..." : "Registrar"}
            </button>
          </form>
        </Cartao>

        {/* HISTÓRICO */}
        <Cartao className="overflow-hidden lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borda p-4">
            <h3 className="font-semibold text-forte">Histórico <span className="font-normal text-suave">(últimas 100)</span></h3>
            <select value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)} className="campo w-auto" aria-label="Filtrar por tipo">
              <option value="">Todas</option>
              <option value="entrada">Só entradas</option>
              <option value="saida">Só saídas</option>
            </select>
          </div>
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-fundo text-xs uppercase tracking-wide text-suave">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Produto</th>
                  <th className="px-4 py-3 text-left font-medium">Tipo</th>
                  <th className="px-4 py-3 text-right font-medium">Qtd.</th>
                  <th className="px-4 py-3 text-right font-medium">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borda-suave">
                {lista.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-12 text-center text-fraco">Nenhuma movimentação registrada.</td></tr>
                ) : (
                  lista.map((m) => (
                    <tr key={m._id} className="hover:bg-elevado/60">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-forte">{m.produto}</td>
                      <td className="px-4 py-3">
                        <span className={`selo ${m.tipo === "entrada" ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-red-50 text-red-700 ring-red-600/20"}`}>
                          {m.tipo === "entrada" ? "Entrada" : "Saída"}
                        </span>
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold tabular-nums ${m.tipo === "entrada" ? "text-emerald-600" : "text-red-600"}`}>
                        {m.tipo === "entrada" ? "+" : "−"}{numeroBR(m.quantidade)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-suave">{new Date(m.data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Cartao>
      </div>
    </>
  );
}

export default function RegistroMovimentacao() {
  return (
    <Pagina protegido>
      <Movimentacoes />
    </Pagina>
  );
}
