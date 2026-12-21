"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";

/**
 * Só mostra o conteúdo para quem está logado (e, com admin, só para administradores).
 * Isto é só a parte visual: quem protege os dados de verdade é a API.
 */
export default function Protegido({ children, admin = false, telaCheia = false }: { children: React.ReactNode; admin?: boolean; telaCheia?: boolean }) {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className={`flex flex-1 items-center justify-center gap-2 text-suave ${telaCheia ? "min-h-screen" : "py-32"}`}>
        <Loader2 className="h-5 w-5 animate-spin" /> Carregando...
      </div>
    );
  }

  if (admin && user.role !== "admin") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-32 text-center">
        <ShieldAlert className="h-10 w-10 text-amber-600" />
        <p className="font-semibold text-forte">Acesso restrito a administradores</p>
        <p className="text-sm text-suave">Peça a um administrador para liberar o seu acesso.</p>
      </div>
    );
  }

  return <>{children}</>;
}
