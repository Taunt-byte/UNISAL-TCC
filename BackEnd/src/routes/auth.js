// Login, cadastro, sessão, recuperação de senha e gestão de usuários
import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { db } from "../db.js";
import { COOKIE_NOME, FRONTEND_URL, JWT_SECRET, PERMITIR_CADASTRO, SESSAO_MS, opcoesCookie } from "../config.js";
import { autenticar, exigirAdmin } from "../middleware/auth.js";
import { enviarEmail } from "../email.js";
import { BCRYPT_CUSTO, EMAIL_REGEX, escaparHtml, limites, rota, texto, validarSenha } from "../seguranca.js";

const router = Router();

const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");
// Hash "falso" para o login demorar o mesmo tempo quando o e-mail não existe
// (assim ninguém descobre quais e-mails estão cadastrados medindo o tempo de resposta).
const HASH_FALSO = bcrypt.hashSync("senha-inexistente-123", BCRYPT_CUSTO);

const publico = (u) => ({ id: String(u.id), nome: u.nome, email: u.email, role: u.role });

const sql = {
  porEmail: db.prepare("SELECT * FROM usuarios WHERE email = ?"),
  existeEmail: db.prepare("SELECT 1 FROM usuarios WHERE email = ?"),
  existeAdmin: db.prepare("SELECT 1 FROM usuarios WHERE role = 'admin' LIMIT 1"),
  inserir: db.prepare("INSERT INTO usuarios (nome, email, senha_hash, role) VALUES (?, ?, ?, ?) RETURNING *"),
  logout: db.prepare("UPDATE usuarios SET token_version = token_version + 1 WHERE id = ?"),
  salvarReset: db.prepare("UPDATE usuarios SET reset_token_hash = ?, reset_expira = ? WHERE id = ?"),
  porReset: db.prepare("SELECT * FROM usuarios WHERE reset_token_hash = ? AND reset_expira > ?"),
  novaSenha: db.prepare(
    "UPDATE usuarios SET senha_hash = ?, reset_token_hash = NULL, reset_expira = NULL, token_version = token_version + 1 WHERE id = ?"
  ),
  listar: db.prepare("SELECT id, nome, email, role, criado_em FROM usuarios ORDER BY criado_em DESC"),
  mudarPapel: db.prepare("UPDATE usuarios SET role = ? WHERE id = ? RETURNING *"),
};

// POST /auth/register
router.post("/register", limites.cadastro, rota(async (req, res) => {
  if (!PERMITIR_CADASTRO) return res.status(403).json({ error: "Cadastro desativado. Peça acesso a um administrador." });

  const nome = texto(req.body.nome, 100);
  const email = texto(req.body.email, 254).toLowerCase();
  const senha = typeof req.body.password === "string" ? req.body.password : "";

  if (!nome || !email || !senha) return res.status(400).json({ error: "Nome, e-mail e senha são obrigatórios" });
  if (!EMAIL_REGEX.test(email)) return res.status(400).json({ error: "E-mail inválido" });
  const erroSenha = validarSenha(senha);
  if (erroSenha) return res.status(400).json({ error: erroSenha });
  if (sql.existeEmail.get(email)) return res.status(400).json({ error: "E-mail já cadastrado" });

  const hash = await bcrypt.hash(senha, BCRYPT_CUSTO);
  // O primeiro usuário do sistema (ou o primeiro quando não há admin) vira administrador
  const role = sql.existeAdmin.get() ? "operador" : "admin";

  let user;
  try {
    user = sql.inserir.get(nome, email, hash, role);
  } catch (err) {
    if (String(err.message).includes("UNIQUE")) return res.status(400).json({ error: "E-mail já cadastrado" });
    throw err;
  }

  enviarEmail({
    to: email,
    subject: "Cadastro realizado - NexGestor",
    html: `<h3>Bem-vindo ao NexGestor, ${escaparHtml(nome)}!</h3><p>Sua conta foi criada com sucesso.</p>`,
  });

  res.status(201).json({ message: "Usuário criado com sucesso", user: publico(user) });
}));

// POST /auth/login
router.post("/login", limites.login, rota(async (req, res) => {
  const email = texto(req.body.email, 254).toLowerCase();
  const senha = typeof req.body.password === "string" ? req.body.password.slice(0, 200) : "";

  const user = sql.porEmail.get(email);
  const ok = await bcrypt.compare(senha, user?.senha_hash || HASH_FALSO);
  if (!user || !ok) return res.status(401).json({ error: "E-mail ou senha incorretos" });

  const token = jwt.sign({ id: user.id, v: user.token_version }, JWT_SECRET, {
    algorithm: "HS256",
    issuer: "nexgestor",
    expiresIn: Math.floor(SESSAO_MS / 1000),
  });

  res.cookie(COOKIE_NOME, token, { ...opcoesCookie(), maxAge: SESSAO_MS });
  res.json({ user: publico(user) });
}));

// POST /auth/logout -> encerra a sessão de verdade, também no servidor
router.post("/logout", autenticar, (req, res) => {
  sql.logout.run(req.user.id);
  res.clearCookie(COOKIE_NOME, opcoesCookie());
  res.json({ message: "Sessão encerrada" });
});

// GET /auth/me -> quem está logado
router.get("/me", autenticar, (req, res) => res.json({ user: req.user }));

// POST /auth/forgot -> envia link de redefinição
router.post("/forgot", limites.senha, rota(async (req, res) => {
  const email = texto(req.body.email, 254).toLowerCase();
  const resposta = { message: "Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha." };

  const user = sql.porEmail.get(email);
  if (!user) return res.json(resposta); // não revela se o e-mail existe

  const token = crypto.randomBytes(32).toString("hex");
  const expira = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hora
  sql.salvarReset.run(hashToken(token), expira, user.id); // no banco fica só o hash

  const link = `${FRONTEND_URL}/reset-password?token=${token}`;
  await enviarEmail({
    to: email,
    subject: "Redefinição de senha - NexGestor",
    html: `<p>Olá, ${escaparHtml(user.nome)}!</p><p>Clique no link para criar uma nova senha (válido por 1 hora):</p><p><a href="${link}">${link}</a></p><p>Se não foi você que pediu, ignore este e-mail.</p>`,
    textoConsole: `Link de redefinição: ${link}`,
  });

  res.json(resposta);
}));

// POST /auth/reset -> grava a nova senha (o link só funciona uma vez)
router.post("/reset", limites.senha, rota(async (req, res) => {
  const token = texto(req.body.token, 128);
  const senha = typeof req.body.password === "string" ? req.body.password : "";

  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ error: "Link inválido ou expirado" });
  const erroSenha = validarSenha(senha);
  if (erroSenha) return res.status(400).json({ error: erroSenha });

  const user = sql.porReset.get(hashToken(token), new Date().toISOString());
  if (!user) return res.status(400).json({ error: "Link inválido ou expirado" });

  // Troca a senha e derruba as sessões abertas com a senha antiga
  sql.novaSenha.run(await bcrypt.hash(senha, BCRYPT_CUSTO), user.id);
  res.json({ message: "Senha alterada com sucesso" });
}));

// GET /auth/users (admin)
router.get("/users", autenticar, exigirAdmin, (req, res) => {
  res.json(sql.listar.all().map((u) => ({ _id: String(u.id), nome: u.nome, email: u.email, role: u.role, verified: true, createdAt: u.criado_em })));
});

// PATCH /auth/users/:id/role (admin)
router.patch("/users/:id/role", autenticar, exigirAdmin, (req, res) => {
  const id = Number(req.params.id);
  const role = req.body.role;
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Usuário inválido" });
  if (!["admin", "operador"].includes(role)) return res.status(400).json({ error: "Papel inválido" });
  if (String(id) === req.user.id) return res.status(400).json({ error: "Você não pode alterar o seu próprio papel" });

  const user = sql.mudarPapel.get(role, id);
  if (!user) return res.status(404).json({ error: "Usuário não encontrado" });
  res.json(publico(user)); // o papel é lido do banco a cada requisição, então vale na hora
});

export default router;
