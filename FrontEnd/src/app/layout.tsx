import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "./context/AuthContext";
import { SCRIPT_TEMA } from "./context/TemaContext";

export const metadata: Metadata = {
  title: "NexGestor — Controle de Estoque",
  description: "Sistema de controle de estoque desenvolvido como TCC na UNISAL",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: a classe "dark" é colocada pelo script antes do React carregar
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-screen antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
