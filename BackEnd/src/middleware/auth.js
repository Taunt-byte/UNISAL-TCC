import jwt from "jsonwebtoken";
import { db } from "../db.js";
import { COOKIE_NOME, JWT_SECRET } from "../config.js";

const buscarUsuario = db.prepare("SELECT id, nome, email, role, token_version FROM usuarios WHERE id = ?");

/**
 * Exige login. Lê o token do cookie httpOnly (navegador) ou do header
 * "Authorization: Bearer" (outros clientes) e confere no banco se o usuário
 * ainda existe e se a sessão não foi encerrada (logout / troca de senha).
 */
export function autenticar(req, res, next) {
  const header = req.headers.authorization || "";
  const token = req.cookies?.[COOKIE_NOME] || (header.startsWith("Bearer ") ? header.slice(7) : null);
  if (!token) return res.status(401).json({ error: "Faça login para continuar" });

  let dados;
  try {
    dados = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"], issuer: "nexgestor" });
  } catch {
    return res.status(401).json({ error: "Sessão expirada. Faça login novamente" });
  }

  const u = buscarUsuario.get(dados.id);
  if (!u || u.token_version !== dados.v) return res.status(401).json({ error: "Sessão expirada. Faça login novamente" });

  req.user = { id: String(u.id), nome: u.nome, email: u.email, role: u.role };
  next();
}

/** Só administradores passam. Use depois de autenticar. */
export function exigirAdmin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Apenas administradores podem fazer isso" });
  next();
}
