"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Warehouse } from "lucide-react";
import Pagina from "../components/Pagina";
import { Aviso, CabecalhoPagina } from "../components/ui";
import { apiFetch } from "../lib/api";

const VAZIO = { nome: "", localizacao: "", tipo: "", capacidade: "", responsavel: "", descricao: "", dataInauguracao: "" };
const TIPOS = ["Paletes", "Materiais Leves", "Frigorificado", "Graneleiro", "Ar Livre", "Produtos Químicos"];

/** Converte aaaa-mm-dd (campo de data) para dd/mm/aaaa (formato salvo pela API) */
const paraBR = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "");

function Formulario() {
  const [form, setForm] = useState(VAZIO);
  const [aviso, setAviso] = useState<{ tipo: "erro" | "sucesso"; texto: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const mudar = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    setLoading(true);
    try {
      await apiFetch("/armazens", { method: "POST", body: JSON.stringify({ ...form, dataInauguracao: paraBR(form.dataInauguracao) }) });
      setAviso({ tipo: "sucesso", texto: `Armazém "${form.nome}" cadastrado com sucesso.` });
      setForm(VAZIO);
    } catch (err) {
      setAviso({ tipo: "erro", texto: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Link href="/EstoquePage" className="mb-4 inline-flex items-center gap-1.5 text-sm text-suave hover:text-forte"><ArrowLeft className="h-4 w-4" /> Voltar para o painel</Link>
      <CabecalhoPagina titulo="Novo armazém" subtitulo="Locais onde os produtos ficam guardados" />

      <form onSubmit={enviar} className="cartao space-y-6 p-6 sm:p-8">
        {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="nome" className="rotulo">Nome *</label>
            <input id="nome" name="nome" value={form.nome} onChange={mudar} required maxLength={120} className="campo" placeholder="Ex.: Armazém Principal" />
          </div>
          <div>
            <label htmlFor="localizacao" className="rotulo">Localização</label>
            <input id="localizacao" name="localizacao" value={form.localizacao} onChange={mudar} maxLength={200} className="campo" placeholder="Ex.: Galpão 3" />
          </div>
          <div>
            <label htmlFor="tipo" className="rotulo">Tipo</label>
            <select id="tipo" name="tipo" value={form.tipo} onChange={mudar} className="campo">
              <option value="">Selecione...</option>
              {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="capacidade" className="rotulo">Capacidade (m³ ou kg)</label>
            <input id="capacidade" name="capacidade" type="number" min={0} value={form.capacidade} onChange={mudar} className="campo" placeholder="Ex.: 15000" />
          </div>
          <div>
            <label htmlFor="responsavel" className="rotulo">Responsável</label>
            <input id="responsavel" name="responsavel" value={form.responsavel} onChange={mudar} maxLength={120} className="campo" />
          </div>
          <div>
            <label htmlFor="dataInauguracao" className="rotulo">Data de inauguração</label>
            <input id="dataInauguracao" name="dataInauguracao" type="date" value={form.dataInauguracao} onChange={mudar} className="campo" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="descricao" className="rotulo">Observações</label>
            <textarea id="descricao" name="descricao" rows={3} value={form.descricao} onChange={mudar} maxLength={1000} className="campo resize-none" />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-borda pt-6">
          <Link href="/EstoquePage" className="botao-secundario">Cancelar</Link>
          <button type="submit" disabled={loading} className="botao-primario"><Warehouse className="h-4 w-4" /> {loading ? "Salvando..." : "Cadastrar armazém"}</button>
        </div>
      </form>
    </>
  );
}

export default function AddArmazemPage() {
  return (
    <Pagina protegido largura="max-w-3xl">
      <Formulario />
    </Pagina>
  );
}
