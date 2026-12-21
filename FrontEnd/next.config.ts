import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

// Em desenvolvimento, permite abrir o site pelo IP da rede (ex.: 192.168.0.10:3000, pelo celular).
// Sem isso o Next bloqueia os scripts de desenvolvimento e a página fica sem funcionar.
// Para liberar outro endereço: DEV_ORIGINS=meu-pc.local,10.0.0.5 npm run dev
const origensDev = [
  "192.168.*.*",
  "10.*.*.*",
  "172.*.*.*",
  "*.local",
  ...(process.env.DEV_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean),
];

// Content Security Policy: o navegador só carrega scripts, estilos e conexões das origens listadas.
// Isso reduz muito o estrago de um eventual XSS.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  // em desenvolvimento a API pode estar em localhost ou no IP da rede, sempre na porta 4000
  `connect-src 'self' ${api}${dev ? " http://*:4000 ws: wss:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: origensDev,
  // A raiz do projeto também tem um package.json (atalho "npm run dev"); isto evita o aviso do Next
  turbopack: { root: process.cwd() },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" }, // impede o site de ser embutido (clickjacking)
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Não envia a URL completa (que pode ter o token de redefinição) para outros sites
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
        ],
      },
    ];
  },
};

export default nextConfig;
