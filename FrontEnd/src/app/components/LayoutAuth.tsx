import { Boxes } from "lucide-react";
import Pagina from "./Pagina";

/** Moldura das telas de login, cadastro e redefinição de senha */
export default function LayoutAuth({ titulo, subtitulo, children, rodape }: {
  titulo: string; subtitulo?: string; children: React.ReactNode; rodape?: React.ReactNode;
}) {
  return (
    <Pagina largura="max-w-md">
      <div className="py-6 sm:py-12">
        <div className="cartao p-8">
          <div className="mb-6 text-center">
            <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm">
              <Boxes className="h-6 w-6" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-forte">{titulo}</h1>
            {subtitulo && <p className="mt-1 text-sm text-suave">{subtitulo}</p>}
          </div>
          {children}
        </div>
        {rodape && <div className="mt-6 text-center text-sm text-suave">{rodape}</div>}
      </div>
    </Pagina>
  );
}
