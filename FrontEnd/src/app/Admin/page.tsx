"use client";

import React, { useEffect, useState } from "react";
import Pagina from "../components/Pagina";
import { Aviso, CabecalhoPagina, Esqueleto } from "../components/ui";
import { apiFetch } from "../lib/api";
import { formatarData } from "../components/types";
import { useAuth } from "../context/AuthContext";

type Usuario = { _id: string; nome: string; email: string; role: "admin" | "operador"; createdAt?: string };

const iniciais = (nome = "") => nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";

function Usuarios() {
  const { user: eu } = useAuth();
  const [users, setUsers] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<Usuario[]>("/auth/users")
      .then(setUsers)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function mudarPapel(u: Usuario, role: Usuario["role"]) {
    if (!confirm(`Mudar ${u.email} para ${role === "admin" ? "administrador" : "operador"}?`)) return;
    try {
      await apiFetch(`/auth/users/${u._id}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
      setUsers((prev) => prev.map((x) => (x._id === u._id ? { ...x, role } : x)));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const admins = users.filter((u) => u.role === "admin").length;

  return (
    <>
      <CabecalhoPagina
        titulo="Usuários"
        subtitulo={loading ? "Carregando..." : `${users.length} contas · ${admins} ${admins === 1 ? "administrador" : "administradores"}`}
      />
      {error && <div className="mb-6"><Aviso tipo="erro">{error}</Aviso></div>}

      <div className="cartao overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-fundo text-xs uppercase tracking-wide text-suave">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Usuário</th>
                <th className="px-4 py-3 text-left font-medium">Cadastro</th>
                <th className="px-4 py-3 text-left font-medium">Papel</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borda-suave">
              {loading
                ? [...Array(3)].map((_, i) => <tr key={i}><td colSpan={3} className="px-4 py-3"><Esqueleto className="h-8 w-full" /></td></tr>)
                : users.map((u) => (
                    <tr key={u._id} className="hover:bg-elevado/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destaque-suave text-sm font-semibold text-destaque-texto">{iniciais(u.nome)}</span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-forte">{u.nome}{u._id === eu?.id && <span className="ml-2 text-xs font-normal text-suave">(você)</span>}</p>
                            <p className="truncate text-xs text-suave">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-texto">{formatarData(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        {u._id === eu?.id ? (
                          <span className="selo bg-destaque-suave text-destaque-texto ring-violet-500/20">{u.role === "admin" ? "Administrador" : "Operador"}</span>
                        ) : (
                          <select value={u.role} onChange={(e) => mudarPapel(u, e.target.value as Usuario["role"])} className="campo w-auto py-1.5" aria-label={`Papel de ${u.nome}`}>
                            <option value="operador">Operador</option>
                            <option value="admin">Administrador</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-4 text-xs text-suave">Administradores gerenciam usuários e podem excluir produtos. Operadores cadastram, editam e registram movimentações.</p>
    </>
  );
}

export default function UsersPage() {
  return (
    <Pagina admin largura="max-w-4xl">
      <Usuarios />
    </Pagina>
  );
}
