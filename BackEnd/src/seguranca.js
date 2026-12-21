// Utilitários de segurança: senhas, textos, limites de requisição e proteções.
import { rateLimit } from "express-rate-limit";
import { origemPermitida } from "./config.js";

export const BCRYPT_CUSTO = 12;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Retorna a mensagem de erro, ou null se a senha for aceitável. */
export function validarSenha(senha) {
  if (typeof senha !== "string" || senha.length < 8) return "A senha deve ter pelo menos 8 caracteres";
  if (Buffer.byteLength(senha) > 72) return "A senha deve ter no máximo 72 caracteres";
  if (!/[A-Za-z]/.test(senha) || !/\d/.test(senha)) return "A senha deve ter letras e números";
  return null;
}

export const escaparHtml = (t) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Converte para texto, tira espaços e limita o tamanho. */
export const texto = (v, max = 200) => (v === undefined || v === null ? "" : String(v).trim().slice(0, max));

/** Converte para número; retorna null se não for um número válido. */
export const numero = (v) => (v === "" || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));

/** Só aceita corpo JSON simples (objeto com valores de texto/número/booleano), sem objetos aninhados. */
export function corpoSimples(req, res, next) {
  const b = req.body;
  if (b === undefined || (b && typeof b === "object" && !Array.isArray(b) &&
      Object.entries(b).every(([k, v]) => k !== "__proto__" && k !== "constructor" && (v === null || typeof v !== "object")))) {
    return next();
  }
  return res.status(400).json({ error: "Dados inválidos" });
}

/** Em requisições que alteram dados, só aceita chamadas vindas do próprio front-end (anti-CSRF). */
export function verificarOrigem(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origem = req.headers.origin;
  if (origem && !origemPermitida(origem)) return res.status(403).json({ error: "Origem não permitida" });
  next();
}

const limitador = (max, minutos, mensagem) =>
  rateLimit({
    windowMs: minutos * 60 * 1000,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: mensagem },
  });

export const limites = {
  geral: limitador(500, 15, "Muitas requisições. Aguarde alguns minutos."),
  login: limitador(10, 15, "Muitas tentativas de login. Tente novamente em 15 minutos."),
  cadastro: limitador(10, 60, "Muitos cadastros a partir deste endereço. Tente mais tarde."),
  senha: limitador(5, 60, "Muitos pedidos de redefinição de senha. Tente mais tarde."),
  contato: limitador(5, 60, "Muitas mensagens enviadas. Tente mais tarde."),
};

/** Envolve rotas para que qualquer erro vá para o tratador de erros (e não derrube o servidor). */
export const rota = (fn) => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
