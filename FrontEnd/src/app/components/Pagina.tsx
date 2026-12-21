import Navbar from "./Navbar";
import Footer from "./Footer";
import LayoutApp from "./LayoutApp";

/**
 * Estrutura comum das páginas.
 * - protegido/admin: área do sistema, com barra lateral e barra superior (LayoutApp)
 * - público: menu no topo e rodapé
 */
export default function Pagina({ children, protegido = false, admin = false, largura, cheia = false }: {
  children: React.ReactNode;
  protegido?: boolean;
  admin?: boolean;
  largura?: string;
  /** cheia = conteúdo ocupa a largura toda, sem margens (ex.: página inicial) */
  cheia?: boolean;
}) {
  if (protegido || admin) {
    return (
      <LayoutApp admin={admin} largura={largura}>
        {children}
      </LayoutApp>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className={cheia ? "w-full flex-1" : `mx-auto w-full ${largura ?? "max-w-7xl"} flex-1 px-4 py-8 sm:px-6`}>{children}</main>
      <Footer />
    </div>
  );
}
