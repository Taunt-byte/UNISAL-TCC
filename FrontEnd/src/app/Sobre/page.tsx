import Link from "next/link";
import { Code2, Database, GraduationCap, Lightbulb, Rocket, ShieldCheck, Target } from "lucide-react";
import Pagina from "../components/Pagina";
import { CabecalhoPagina } from "../components/ui";

const VALORES = [
  { Icone: Rocket, titulo: "Eficiência", texto: "Processos rápidos, interface direta e informação clara para decidir." },
  { Icone: ShieldCheck, titulo: "Confiabilidade", texto: "Dados protegidos, regras que impedem erros e histórico de alterações." },
  { Icone: Lightbulb, titulo: "Inteligência", texto: "Análises que transformam movimentações em decisões de compra." },
];

const TECNOLOGIAS = [
  ["Front-end", "Next.js 16, React 19, TypeScript, Tailwind CSS, Recharts"],
  ["Back-end", "Node.js, Express, autenticação JWT em cookie seguro"],
  ["Banco de dados", "SQLite (relacional, com chaves estrangeiras e transações)"],
  ["Segurança", "bcrypt, Helmet, limite de tentativas, CSP, papéis de acesso"],
];

export default function SobrePage() {
  return (
    <Pagina largura="max-w-5xl">
      <CabecalhoPagina titulo="Sobre o NexGestor" subtitulo="Um sistema de controle de estoque para micro e pequenas empresas" />

      <div className="space-y-6">
        <section className="cartao p-6 sm:p-8">
          <div className="flex items-center gap-2 text-destaque-texto"><Target className="h-5 w-5" /><h2 className="font-semibold">O problema</h2></div>
          <p className="mt-3 leading-relaxed text-texto">
            Muitos pequenos negócios controlam o estoque em cadernos ou planilhas. Isso gera falta de produtos na
            hora da venda, compras em excesso, dinheiro parado em mercadoria que não gira e nenhuma visão clara do
            que acontece no dia a dia.
          </p>
          <p className="mt-3 leading-relaxed text-texto">
            O NexGestor centraliza produtos, armazéns e movimentações, calcula o valor do estoque, aponta o que está
            acabando e sugere quanto comprar com base no ritmo real de vendas.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {VALORES.map(({ Icone, titulo, texto }) => (
            <div key={titulo} className="cartao p-6">
              <span className="inline-flex rounded-lg bg-destaque-suave p-2.5 text-destaque-texto"><Icone className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold text-forte">{titulo}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-suave">{texto}</p>
            </div>
          ))}
        </section>

        <section className="cartao p-6 sm:p-8">
          <div className="flex items-center gap-2 text-destaque-texto"><Code2 className="h-5 w-5" /><h2 className="font-semibold">Tecnologias</h2></div>
          <dl className="mt-4 divide-y divide-borda-suave">
            {TECNOLOGIAS.map(([area, desc]) => (
              <div key={area} className="grid gap-1 py-3 sm:grid-cols-4">
                <dt className="text-sm font-medium text-forte">{area}</dt>
                <dd className="text-sm text-suave sm:col-span-3">{desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="cartao p-6">
            <div className="flex items-center gap-2 text-destaque-texto"><GraduationCap className="h-5 w-5" /><h2 className="font-semibold">O projeto</h2></div>
            <p className="mt-3 text-sm leading-relaxed text-texto">
              Trabalho de Conclusão de Curso de Engenharia da Computação no Centro Universitário Salesiano de São
              Paulo (UNISAL), unidade de Lorena.
            </p>
          </div>
          <div className="cartao p-6">
            <div className="flex items-center gap-2 text-destaque-texto"><Database className="h-5 w-5" /><h2 className="font-semibold">Desenvolvedor</h2></div>
            <p className="mt-3 text-sm leading-relaxed text-texto">
              Desenvolvido por <strong className="text-forte">Lucas Neves da Silva</strong>, estudante de Engenharia da
              Computação. O código está disponível no{" "}
              <a href="https://github.com/Taunt-byte/UNISAL-TCC" target="_blank" rel="noopener noreferrer" className="link">GitHub</a>.
            </p>
          </div>
        </section>

        <div className="text-center">
          <Link href="/Contato" className="botao-secundario">Fale com a gente</Link>
        </div>
      </div>
    </Pagina>
  );
}
