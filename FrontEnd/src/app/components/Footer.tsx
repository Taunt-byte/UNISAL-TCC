import Link from "next/link";
import { Github, GraduationCap, Mail, MapPin } from "lucide-react";
import Logo from "./Logo";

const COLUNAS = [
  {
    titulo: "Sistema",
    links: [
      { href: "/EstoquePage", label: "Acessar sistema" },
      { href: "/Produtos", label: "Produtos" },
      { href: "/RegistroMovimentacao", label: "Movimentações" },
      { href: "/GraficoEstoque", label: "Análises" },
    ],
  },
  {
    titulo: "Institucional",
    links: [
      { href: "/", label: "Início" },
      { href: "/Sobre", label: "Sobre o projeto" },
      { href: "/Contato", label: "Contato" },
      { href: "/register", label: "Criar conta" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-borda bg-superficie text-sm text-texto">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12">
        {/* MARCA */}
        <div className="md:col-span-5">
          <Logo />
          <p className="mt-4 max-w-sm leading-relaxed text-suave">
            Controle de estoque para pequenas empresas: produtos, armazéns, entradas e saídas, análises e sugestão
            de compra em um só lugar.
          </p>
          <a
            href="https://github.com/Taunt-byte/UNISAL-TCC"
            target="_blank"
            rel="noopener noreferrer"
            className="botao-secundario mt-5"
          >
            <Github className="h-4 w-4" /> Código no GitHub
          </a>
        </div>

        {/* LINKS */}
        {COLUNAS.map((col) => (
          <div key={col.titulo} className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-forte">{col.titulo}</h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition hover:text-destaque-texto">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* CONTATO */}
        <div className="md:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-forte">Contato</h3>
          <ul className="mt-4 space-y-3">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-fraco" /> Lorena - SP
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-fraco" />
              <Link href="/Contato" className="transition hover:text-destaque-texto">Fale conosco pelo formulário</Link>
            </li>
            <li className="flex items-start gap-2.5">
              <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-fraco" />
              <span>Trabalho de Conclusão de Curso · Engenharia da Computação · UNISAL</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-borda">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-suave sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} NexGestor. Todos os direitos reservados.</p>
          <p>Desenvolvido por Lucas Neves da Silva</p>
        </div>
      </div>
    </footer>
  );
}
