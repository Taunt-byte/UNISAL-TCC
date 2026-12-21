"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, PackagePlus } from "lucide-react";
import Pagina from "../components/Pagina";
import { Aviso, CabecalhoPagina } from "../components/ui";
import { apiFetch, formatarMoeda } from "../lib/api";
import { Armazem } from "../components/types";

const VAZIO = { nome: "", quantidade: "", armazem: "", dataChegada: "", custo: "", categoria: "", descricao: "" };

function Formulario() {
  const [form, setForm] = useState(VAZIO);
  const [armazens, setArmazens] = useState<Armazem[]>([]);
  const [aviso, setAviso] = useState<{ tipo: "erro" | "sucesso"; texto: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<Armazem[]>("/armazens").then(setArmazens).catch(() => setArmazens([]));
  }, []);

  const mudar = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const total = (Number(form.custo) || 0) * (Number(form.quantidade) || 0);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    setLoading(true);
    try {
      await apiFetch("/items", {
        method: "POST",
        body: JSON.stringify({ ...form, quantidade: Number(form.quantidade), custo: Number(form.custo) || 0 }),
      });
      setAviso({ tipo: "sucesso", texto: `"${form.nome}" cadastrado com sucesso.` });
      setForm(VAZIO);
    } catch (err) {
      setAviso({ tipo: "erro", texto: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Link href="/Produtos" className="mb-4 inline-flex items-center gap-1.5 text-sm text-suave hover:text-forte"><ArrowLeft className="h-4 w-4" /> Voltar para produtos</Link>
      <CabecalhoPagina titulo="Novo produto" subtitulo="A quantidade informada entra no estoque como uma movimentação de entrada" />

      <form onSubmit={enviar} className="cartao space-y-6 p-6 sm:p-8">
        {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="nome" className="rotulo">Nome do produto *</label>
            <input id="nome" name="nome" value={form.nome} onChange={mudar} required maxLength={120} className="campo" placeholder="Ex.: Teclado mecânico" />
          </div>
          <div>
            <label htmlFor="quantidade" className="rotulo">Quantidade inicial *</label>
            <input id="quantidade" name="quantidade" type="number" min={0} step={1} value={form.quantidade} onChange={mudar} required className="campo" />
          </div>
          <div>
            <label htmlFor="custo" className="rotulo">Custo unitário (R$)</label>
            <input id="custo" name="custo" type="number" min={0} step="0.01" value={form.custo} onChange={mudar} className="campo" placeholder="0,00" />
          </div>
          <div>
            <label htmlFor="armazem" className="rotulo">Armazém *</label>
            <select id="armazem" name="armazem" value={form.armazem} onChange={mudar} required className="campo">
              <option value="">Selecione...</option>
              {armazens.map((a) => <option key={a._id} value={a.nome}>{a.nome}</option>)}
            </select>
            {armazens.length === 0 && (
              <p className="mt-1.5 text-xs text-suave">Nenhum armazém ainda. <Link href="/adicionarArmazem" className="link">Cadastrar armazém</Link></p>
            )}
          </div>
          <div>
            <label htmlFor="dataChegada" className="rotulo">Data de chegada *</label>
            <input id="dataChegada" name="dataChegada" type="date" value={form.dataChegada} onChange={mudar} required className="campo" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="categoria" className="rotulo">Categoria</label>
            <input id="categoria" name="categoria" value={form.categoria} onChange={mudar} maxLength={80} className="campo" placeholder="Ex.: Periféricos" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="descricao" className="rotulo">Descrição</label>
            <textarea id="descricao" name="descricao" rows={3} value={form.descricao} onChange={mudar} maxLength={1000} className="campo resize-none" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-borda pt-6">
          <p className="text-sm text-suave">Valor em estoque: <strong className="text-forte">{formatarMoeda(total)}</strong></p>
          <div className="flex gap-2">
            <Link href="/Produtos" className="botao-secundario">Cancelar</Link>
            <button type="submit" disabled={loading} className="botao-primario"><PackagePlus className="h-4 w-4" /> {loading ? "Salvando..." : "Cadastrar produto"}</button>
          </div>
        </div>
      </form>
    </>
  );
}

export default function AdicionarProduto() {
  return (
    <Pagina protegido largura="max-w-3xl">
      <Formulario />
    </Pagina>
  );
}
