"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Tema claro/escuro. A escolha fica salva no navegador (localStorage "tema").
 * O script em layout.tsx aplica o tema antes da página aparecer, sem "piscar".
 */
const EVENTO = "tema-alterado";

function assinar(callback: () => void) {
  window.addEventListener(EVENTO, callback);
  return () => window.removeEventListener(EVENTO, callback);
}

const estaEscuro = () => document.documentElement.classList.contains("dark");

export function useTema() {
  const escuro = useSyncExternalStore(assinar, estaEscuro, () => false);

  const alternar = useCallback(() => {
    const novo = !estaEscuro();
    document.documentElement.classList.toggle("dark", novo);
    try {
      localStorage.setItem("tema", novo ? "escuro" : "claro");
    } catch {}
    window.dispatchEvent(new Event(EVENTO));
  }, []);

  return { escuro, alternar };
}

/** Script que roda antes de tudo (colocado no <head>) */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem("tema");if(t==="escuro"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

/** Cores dos gráficos (Recharts não lê as variáveis CSS) */
export function coresGrafico(escuro: boolean) {
  return {
    grade: escuro ? "#253044" : "#e2e8f0",
    eixo: escuro ? "#94a3b8" : "#64748b",
    rotulo: escuro ? "#cbd5e1" : "#334155",
    cursor: escuro ? "rgba(139,92,246,0.12)" : "#f5f3ff",
    tooltip: {
      borderRadius: 8,
      fontSize: 13,
      border: `1px solid ${escuro ? "#253044" : "#e2e8f0"}`,
      background: escuro ? "#111827" : "#ffffff",
      color: escuro ? "#f1f5f9" : "#0f172a",
    },
  };
}
