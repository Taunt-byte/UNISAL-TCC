// Peças visuais reaproveitadas pelas páginas (cartões, indicadores, títulos, carregamento)

export function Cartao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`cartao ${className}`}>{children}</div>;
}

const TONS = {
  violeta: "bg-destaque-suave text-destaque-texto",
  ambar: "bg-amber-50 text-amber-600",
  vermelho: "bg-red-50 text-red-600",
  verde: "bg-emerald-50 text-emerald-600",
} as const;

export function Kpi({ titulo, valor, detalhe, Icone, tom = "violeta" }: {
  titulo: string;
  valor: string;
  detalhe?: React.ReactNode;
  Icone: React.ElementType;
  tom?: keyof typeof TONS;
}) {
  return (
    <div className="cartao-brilho p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-suave">{titulo}</p>
        <span className={`rounded-lg p-2 ${TONS[tom]}`}>
          <Icone className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-forte">{valor}</p>
      {detalhe && <div className="mt-1 text-xs text-suave">{detalhe}</div>}
    </div>
  );
}

export function Esqueleto({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-lg bg-elevado ${className}`} />;
}

/** Título de seção com uma linha explicando como ler o conteúdo */
export function TituloSecao({ titulo, ajuda, children }: { titulo: string; ajuda?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 className="font-semibold text-forte">{titulo}</h3>
        {ajuda && <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-suave">{ajuda}</p>}
      </div>
      {children}
    </div>
  );
}

/** Cabeçalho de página: título, subtítulo e ações à direita */
export function CabecalhoPagina({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-forte sm:text-3xl">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-suave">{subtitulo}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Mensagem de erro/sucesso */
export function Aviso({ tipo, children }: { tipo: "erro" | "sucesso"; children: React.ReactNode }) {
  if (!children) return null;
  return <div role={tipo === "erro" ? "alert" : "status"} className={tipo === "erro" ? "alerta-erro" : "alerta-sucesso"}>{children}</div>;
}

/** Janela modal simples */
export function Modal({ titulo, aberto, onFechar, children }: {
  titulo: string; aberto: boolean; onFechar: () => void; children: React.ReactNode;
}) {
  if (!aberto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onFechar}>
      <div role="dialog" aria-modal="true" aria-label={titulo} className="cartao w-full max-w-lg p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold text-forte">{titulo}</h2>
        {children}
      </div>
    </div>
  );
}

export const numeroBR = (n: number, casas = 0) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

export const moedaCurta = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
