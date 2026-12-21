import { Boxes } from "lucide-react";

/** Marca do NexGestor: ícone + nome */
export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm">
        <Boxes className="h-[18px] w-[18px]" />
      </span>
      <span className="text-lg font-bold tracking-tight text-forte">
        Nex<span className="text-destaque-texto">Gestor</span>
      </span>
    </span>
  );
}
