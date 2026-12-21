"use client";

import { useState } from "react";
import { Clock, GraduationCap, MapPin, Send } from "lucide-react";
import Pagina from "../components/Pagina";
import { Aviso, CabecalhoPagina } from "../components/ui";
import { apiFetch } from "../lib/api";

export default function ContatoPage() {
  const [form, setForm] = useState({ nome: "", email: "", mensagem: "" });
  const [loading, setLoading] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "erro" | "sucesso"; texto: string } | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    setLoading(true);
    try {
      await apiFetch("/contato", { method: "POST", body: JSON.stringify(form) });
      setAviso({ tipo: "sucesso", texto: "Mensagem enviada! Responderemos o mais rápido possível." });
      setForm({ nome: "", email: "", mensagem: "" });
    } catch (err) {
      setAviso({ tipo: "erro", texto: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Pagina largura="max-w-5xl">
      <CabecalhoPagina titulo="Contato" subtitulo="Dúvidas, sugestões ou interesse no projeto? Mande uma mensagem." />

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="cartao space-y-4 p-6 lg:col-span-2">
          {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nome" className="rotulo">Nome</label>
              <input id="nome" name="nome" value={form.nome} onChange={handleChange} className="campo" required maxLength={100} />
            </div>
            <div>
              <label htmlFor="email" className="rotulo">E-mail</label>
              <input id="email" name="email" type="email" value={form.email} onChange={handleChange} className="campo" required />
            </div>
          </div>
          <div>
            <label htmlFor="mensagem" className="rotulo">Mensagem</label>
            <textarea id="mensagem" name="mensagem" rows={6} value={form.mensagem} onChange={handleChange} className="campo resize-none" required maxLength={3000} />
          </div>
          <button type="submit" disabled={loading} className="botao-primario">
            <Send className="h-4 w-4" /> {loading ? "Enviando..." : "Enviar mensagem"}
          </button>
        </form>

        <aside className="space-y-4">
          {[
            { Icone: MapPin, titulo: "Localização", texto: "Lorena - SP" },
            { Icone: GraduationCap, titulo: "Instituição", texto: "UNISAL — Centro Universitário Salesiano de São Paulo" },
            { Icone: Clock, titulo: "Resposta", texto: "Normalmente em até 2 dias úteis" },
          ].map(({ Icone, titulo, texto }) => (
            <div key={titulo} className="cartao flex gap-3 p-5">
              <span className="h-fit rounded-lg bg-destaque-suave p-2 text-destaque-texto"><Icone className="h-5 w-5" /></span>
              <div>
                <p className="text-sm font-semibold text-forte">{titulo}</p>
                <p className="text-sm text-suave">{texto}</p>
              </div>
            </div>
          ))}
        </aside>
      </div>
    </Pagina>
  );
}
