export interface Item {
  _id: string;
  nome: string;
  quantidade: number;
  custo: number;
  armazem?: string;
  categoria?: string;
  descricao?: string;
  dataChegada?: string;
  createdAt?: string;
}

export interface Armazem {
  _id: string;
  nome: string;
  localizacao?: string;
  tipo?: string;
  capacidade?: number;
  responsavel?: string;
}

export interface Movimentacao {
  _id: string;
  produtoId: string;
  produto: string;
  tipo: "entrada" | "saida";
  quantidade: number;
  data: string;
}

export const getDatePart = (iso?: string | null, fallbackIso?: string | null) => {
  const s = iso ?? fallbackIso;
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return s.split?.("T")?.[0] ?? s;
};

/** Mostra uma data ISO como dd/mm/aaaa (sem erro de fuso horário). */
export const formatarData = (iso?: string | null) => {
  const d = getDatePart(iso);
  if (!d) return "-";
  const [a, m, dia] = d.split("-");
  return `${dia}/${m}/${a}`;
};
