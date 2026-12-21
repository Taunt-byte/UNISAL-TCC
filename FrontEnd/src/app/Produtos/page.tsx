"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronsUpDown, Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Pagina from "../components/Pagina";
import { Aviso, CabecalhoPagina, Esqueleto, Modal, numeroBR } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { apiFetch, formatarMoeda } from "../lib/api";
import { Armazem, Item, formatarData } from "../components/types";

type Coluna = "nome" | "quantidade" | "armazem" | "custo";

function Produtos({ buscaInicial }: { buscaInicial: string }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [todos, setTodos] = useState<Item[]>([]);
  const [armazens, setArmazens] = useState<Armazem[]>([]);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(true);

  const [busca, setBusca] = useState(buscaInicial);
  const [filtroArmazem, setFiltroArmazem] = useState("");
  const [qtdMin, setQtdMin] = useState("");
  const [qtdMax, setQtdMax] = useState("");
  const [ordem, setOrdem] = useState<{ coluna: Coluna; dir: 1 | -1 }>({ coluna: "nome", dir: 1 });

  const [detalhe, setDetalhe] = useState<Item | null>(null);
  const [editando, setEditando] = useState<Item | null>(null);
  const [excluindo, setExcluindo] = useState<Item | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  function carregar() {
    return apiFetch<Item[]>("/items")
      .then(setTodos)
      .catch((e) => setErro(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    carregar();
    apiFetch<Armazem[]>("/armazens").then(setArmazens).catch(() => setArmazens([]));
  }, []);

  const produtos = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return todos
      .filter((p) => !termo || p.nome.toLowerCase().includes(termo))
      .filter((p) => !filtroArmazem || p.armazem === filtroArmazem)
      .filter((p) => qtdMin === "" || p.quantidade >= Number(qtdMin))
      .filter((p) => qtdMax === "" || p.quantidade <= Number(qtdMax))
      .sort((a, b) => {
        const c = ordem.coluna;
        if (c === "nome" || c === "armazem") return String(a[c] ?? "").localeCompare(String(b[c] ?? ""), "pt-BR") * ordem.dir;
        return (Number(a[c] ?? 0) - Number(b[c] ?? 0)) * ordem.dir;
      });
  }, [todos, busca, filtroArmazem, qtdMin, qtdMax, ordem]);

  const ordenar = (coluna: Coluna) =>
    setOrdem((o) => (o.coluna === coluna ? { coluna, dir: (o.dir * -1) as 1 | -1 } : { coluna, dir: 1 }));

  const cabecalho = (c: Coluna, texto: string, direita = false) => (
    <th className={`px-4 py-3 font-medium ${direita ? "text-right" : "text-left"}`}>
      <button onClick={() => ordenar(c)} className={`inline-flex items-center gap-1 uppercase hover:text-forte ${ordem.coluna === c ? "text-forte" : ""}`}>
        {texto}
        {ordem.coluna === c ? <span className="text-destaque-texto">{ordem.dir === 1 ? "↑" : "↓"}</span> : <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />}
      </button>
    </th>
  );

  async function confirmarExclusao() {
    if (!excluindo) return;
    setSalvando(true);
    try {
      await apiFetch(`/items/${excluindo._id}`, { method: "DELETE" });
      setExcluindo(null);
      carregar();
    } catch (e) {
      setErroModal((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    if (!editando) return;
    setSalvando(true);
    setErroModal("");
    try {
      const { nome, quantidade, custo, armazem, descricao } = editando;
      await apiFetch(`/items/${editando._id}`, { method: "PUT", body: JSON.stringify({ nome, quantidade, custo, armazem, descricao }) });
      setEditando(null);
      carregar();
    } catch (err) {
      setErroModal((err as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  const fecharModais = () => {
    setDetalhe(null);
    setEditando(null);
    setExcluindo(null);
    setErroModal("");
  };

  return (
    <>
      <CabecalhoPagina titulo="Produtos" subtitulo="Consulte, edite e organize os itens do estoque">
        <Link href="/adicionarProduto" className="botao-primario"><Plus className="h-4 w-4" /> Novo produto</Link>
      </CabecalhoPagina>

      {erro && <div className="mb-6"><Aviso tipo="erro">{erro}</Aviso></div>}

      <div className="cartao overflow-hidden">
        {/* FILTROS */}
        <div className="flex flex-wrap items-center gap-3 border-b border-borda p-4">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fraco" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome..." className="campo pl-9" aria-label="Buscar produto" />
          </div>
          <select value={filtroArmazem} onChange={(e) => setFiltroArmazem(e.target.value)} className="campo w-auto" aria-label="Armazém">
            <option value="">Todos os armazéns</option>
            {armazens.map((a) => <option key={a._id} value={a.nome}>{a.nome}</option>)}
          </select>
          <input type="number" min={0} placeholder="Qtd. mín." value={qtdMin} onChange={(e) => setQtdMin(e.target.value)} className="campo w-28" aria-label="Quantidade mínima" />
          <input type="number" min={0} placeholder="Qtd. máx." value={qtdMax} onChange={(e) => setQtdMax(e.target.value)} className="campo w-28" aria-label="Quantidade máxima" />
        </div>

        {/* TABELA */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-fundo text-xs uppercase tracking-wide text-suave">
              <tr>
                {cabecalho("nome", "Nome")}
                {cabecalho("armazem", "Armazém")}
                {cabecalho("quantidade", "Qtd.", true)}
                {cabecalho("custo", "Custo unit.", true)}
                <th className="px-4 py-3 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borda-suave">
              {loading ? (
                [...Array(6)].map((_, i) => <tr key={i}><td colSpan={5} className="px-4 py-3"><Esqueleto className="h-5 w-full" /></td></tr>)
              ) : produtos.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-fraco">Nenhum produto encontrado.</td></tr>
              ) : (
                produtos.map((p) => (
                  <tr key={p._id} className="hover:bg-elevado/60">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-forte">{p.nome}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-texto">{p.armazem || "—"}</td>
                    <td className={`px-4 py-3 text-right tabular-nums ${p.quantidade <= 5 ? "font-semibold text-amber-600" : ""}`}>{numeroBR(p.quantidade)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{formatarMoeda(p.custo)}</td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setDetalhe(p)} title="Ver detalhes" aria-label={`Ver ${p.nome}`} className="rounded-lg p-2 text-suave hover:bg-elevado hover:text-forte"><Eye className="h-4 w-4" /></button>
                        <button onClick={() => setEditando({ ...p })} title="Editar" aria-label={`Editar ${p.nome}`} className="rounded-lg p-2 text-suave hover:bg-elevado hover:text-forte"><Pencil className="h-4 w-4" /></button>
                        {isAdmin && (
                          <button onClick={() => setExcluindo(p)} title="Excluir" aria-label={`Excluir ${p.nome}`} className="rounded-lg p-2 text-suave hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-borda px-4 py-3 text-sm text-suave">{produtos.length} de {todos.length} produtos</div>
      </div>

      {/* DETALHES */}
      <Modal titulo="Detalhes do produto" aberto={!!detalhe} onFechar={fecharModais}>
        {detalhe && (
          <>
            <dl className="divide-y divide-borda-suave text-sm">
              {[
                ["Nome", detalhe.nome],
                ["Armazém", detalhe.armazem || "—"],
                ["Quantidade", numeroBR(detalhe.quantidade)],
                ["Custo unitário", formatarMoeda(detalhe.custo)],
                ["Valor em estoque", formatarMoeda((detalhe.custo || 0) * detalhe.quantidade)],
                ["Chegada", formatarData(detalhe.dataChegada)],
                ["Descrição", detalhe.descricao || "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-suave">{k}</dt>
                  <dd className="text-right font-medium text-forte">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex justify-end"><button onClick={fecharModais} className="botao-secundario">Fechar</button></div>
          </>
        )}
      </Modal>

      {/* EDIÇÃO */}
      <Modal titulo="Editar produto" aberto={!!editando} onFechar={fecharModais}>
        {editando && (
          <form onSubmit={salvarEdicao} className="space-y-4">
            <Aviso tipo="erro">{erroModal}</Aviso>
            <div>
              <label htmlFor="e-nome" className="rotulo">Nome</label>
              <input id="e-nome" required className="campo" value={editando.nome} onChange={(e) => setEditando({ ...editando, nome: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="e-qtd" className="rotulo">Quantidade</label>
                <input id="e-qtd" type="number" min={0} required className="campo" value={editando.quantidade} onChange={(e) => setEditando({ ...editando, quantidade: Number(e.target.value) })} />
              </div>
              <div>
                <label htmlFor="e-custo" className="rotulo">Custo unitário (R$)</label>
                <input id="e-custo" type="number" min={0} step="0.01" className="campo" value={editando.custo ?? 0} onChange={(e) => setEditando({ ...editando, custo: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label htmlFor="e-arm" className="rotulo">Armazém</label>
              <select id="e-arm" className="campo" value={editando.armazem ?? ""} onChange={(e) => setEditando({ ...editando, armazem: e.target.value })}>
                <option value="">Sem armazém</option>
                {armazens.map((a) => <option key={a._id} value={a.nome}>{a.nome}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="e-desc" className="rotulo">Descrição</label>
              <textarea id="e-desc" rows={3} className="campo resize-none" value={editando.descricao ?? ""} onChange={(e) => setEditando({ ...editando, descricao: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={fecharModais} className="botao-secundario">Cancelar</button>
              <button type="submit" disabled={salvando} className="botao-primario">{salvando ? "Salvando..." : "Salvar alterações"}</button>
            </div>
          </form>
        )}
      </Modal>

      {/* EXCLUSÃO */}
      <Modal titulo="Excluir produto" aberto={!!excluindo} onFechar={fecharModais}>
        {excluindo && (
          <>
            <Aviso tipo="erro">{erroModal}</Aviso>
            <p className="text-sm text-texto">
              Tem certeza que deseja excluir <strong className="text-forte">{excluindo.nome}</strong>
              {excluindo.armazem ? ` (${excluindo.armazem})` : ""}? O histórico de movimentações é mantido, mas o produto sai do estoque.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={fecharModais} className="botao-secundario">Cancelar</button>
              <button onClick={confirmarExclusao} disabled={salvando} className="botao-perigo"><Trash2 className="h-4 w-4" /> {salvando ? "Excluindo..." : "Excluir"}</button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

// A busca da barra superior chega como ?busca=... (a key recria a lista a cada nova busca)
function ComBusca() {
  const busca = useSearchParams().get("busca") ?? "";
  return <Produtos key={busca} buscaInicial={busca} />;
}

export default function ProdutosPage() {
  return (
    <Pagina protegido>
      <Suspense fallback={null}>
        <ComBusca />
      </Suspense>
    </Pagina>
  );
}
