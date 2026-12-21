// Configuração central: lê o .env (se existir) e define os valores padrão.
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Carrega o .env sem precisar de biblioteca (Node 21.7+)
const arquivoEnv = path.join(raiz, ".env");
if (fs.existsSync(arquivoEnv)) process.loadEnvFile(arquivoEnv);

const env = process.env;

export const PRODUCAO = env.NODE_ENV === "production";
export const PORT = Number(env.PORT) || 4000;
export const FRONTEND_URL = (env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");

/**
 * Origens que podem chamar a API com o cookie de login.
 * Sempre: FRONTEND_URL. Fora de produção, também o site aberto pelo IP da rede local
 * (localhost, 127.0.0.1, 192.168.x.x, 10.x.x.x, 172.16-31.x.x) na mesma porta do FRONTEND_URL.
 */
const PORTA_FRONT = new URL(FRONTEND_URL).port || "80";
const REDE_LOCAL = /^(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/;

export function origemPermitida(origem) {
  if (!origem) return false;
  if (origem === FRONTEND_URL) return true;
  if (env.NODE_ENV === "production") return false;
  try {
    const u = new URL(origem);
    return u.protocol === "http:" && (u.port || "80") === PORTA_FRONT && REDE_LOCAL.test(u.hostname);
  } catch {
    return false;
  }
}
export const PERMITIR_CADASTRO = String(env.PERMITIR_CADASTRO ?? "true").toLowerCase() !== "false";
export const TRUST_PROXY = env.TRUST_PROXY ? Number(env.TRUST_PROXY) || 1 : false;

export const PASTA_DADOS = path.join(raiz, "data");
export const DB_FILE = env.DB_FILE ? path.resolve(raiz, env.DB_FILE) : path.join(PASTA_DADOS, "nexgestor.db");
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
fs.mkdirSync(PASTA_DADOS, { recursive: true });

/**
 * Segredo dos tokens JWT. Ordem: variável JWT_SECRET (mín. 32 caracteres) ou
 * arquivo data/jwt-secret.txt, criado automaticamente na primeira execução.
 */
function carregarSegredo() {
  if ((env.JWT_SECRET || "").length >= 32) return env.JWT_SECRET;
  if (env.JWT_SECRET) console.warn("⚠ JWT_SECRET tem menos de 32 caracteres; usando o segredo de data/jwt-secret.txt");

  const arquivo = path.join(PASTA_DADOS, "jwt-secret.txt");
  if (fs.existsSync(arquivo)) {
    const s = fs.readFileSync(arquivo, "utf8").trim();
    if (s.length >= 32) return s;
  }
  const novo = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(arquivo, novo, { mode: 0o600 });
  return novo;
}
export const JWT_SECRET = carregarSegredo();

export const COOKIE_NOME = "nexgestor_sessao";
export const SESSAO_MS = 8 * 60 * 60 * 1000; // 8 horas
const SAMESITE = ["lax", "strict", "none"].includes(env.COOKIE_SAMESITE) ? env.COOKIE_SAMESITE : "lax";

export const opcoesCookie = () => ({
  httpOnly: true, // o JavaScript da página não lê o token (protege contra XSS)
  secure: PRODUCAO || SAMESITE === "none", // em produção, só via HTTPS
  sameSite: SAMESITE, // não vai em requisições de outros sites (protege contra CSRF)
  path: "/",
});

export const EMAIL = {
  user: env.EMAIL_USER || "",
  pass: env.EMAIL_PASS || "",
  host: env.EMAIL_HOST || "",
  port: Number(env.EMAIL_PORT) || 587,
  secure: String(env.EMAIL_SECURE).toLowerCase() === "true",
  contato: env.EMAIL_CONTATO || env.EMAIL_USER || "",
};
