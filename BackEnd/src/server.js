// ===================== API - NexGestor (TCC UNISAL) =====================
// Express + SQLite. Rode com: npm run dev  (ou "npm run dev" na raiz do projeto)
import "./verificarNode.js"; // primeiro: avisa se a versão do Node for antiga
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { DB_FILE, PORT, PRODUCAO, TRUST_PROXY, EMAIL, origemPermitida } from "./config.js";
import { contar } from "./db.js";
import { autenticar } from "./middleware/auth.js";
import { corpoSimples, escaparHtml, limites, rota, texto, verificarOrigem, EMAIL_REGEX } from "./seguranca.js";
import { enviarEmail } from "./email.js";
import { popularDemo, DEMO } from "./dadosDemo.js";
import authRoutes from "./routes/auth.js";
import estoqueRoutes from "./routes/estoque.js";

const app = express();
app.disable("x-powered-by");
if (TRUST_PROXY) app.set("trust proxy", TRUST_PROXY);

app.use(helmet()); // cabeçalhos HTTP de segurança
// Responde com o cabeçalho de CORS só para origens permitidas (ver origemPermitida em config.js)
app.use(cors({ origin: (origem, cb) => cb(null, origemPermitida(origem)), credentials: true }));
app.use(limites.geral);
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());
app.use(corpoSimples);
app.use(verificarOrigem);

app.get("/", (req, res) => res.json({ status: "ok", api: "NexGestor" }));

app.use("/auth", authRoutes);

// Formulário de contato do site (público)
app.post("/contato", limites.contato, rota(async (req, res) => {
  const nome = texto(req.body.nome, 100);
  const email = texto(req.body.email, 254);
  const mensagem = texto(req.body.mensagem, 3000);
  if (!nome || !email || !mensagem) return res.status(400).json({ error: "Preencha todos os campos" });
  if (!EMAIL_REGEX.test(email)) return res.status(400).json({ error: "E-mail inválido" });

  await enviarEmail({
    to: EMAIL.contato || "contato@nexgestor.com",
    subject: `Contato pelo site - ${nome.replace(/[\r\n]/g, " ")}`,
    html: `<p><b>Nome:</b> ${escaparHtml(nome)}</p><p><b>E-mail:</b> ${escaparHtml(email)}</p><p>${escaparHtml(mensagem).replace(/\n/g, "<br>")}</p>`,
    textoConsole: `${nome} <${email}>: ${mensagem}`,
  });
  res.json({ message: "Mensagem enviada" });
}));

// Daqui para baixo, tudo exige login
app.use(autenticar, estoqueRoutes);

// =================== ERROS ===================
app.use((req, res) => res.status(404).json({ error: "Rota não encontrada" }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Dados grandes demais" });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "JSON inválido" });
  if (String(err.code).startsWith("ERR_SQLITE") && /CHECK|FOREIGN KEY/.test(err.message)) {
    return res.status(400).json({ error: "Dados inválidos. Confira os campos e tente novamente." });
  }
  console.error("❌ Erro:", PRODUCAO ? err.message : err);
  res.status(500).json({ error: "Erro interno no servidor" });
});

// =================== INICIAR ===================
// Banco novo em desenvolvimento? Já cria os dados de demonstração.
const bancoNovo = contar("usuarios") === 0;
if (bancoNovo && !PRODUCAO) {
  popularDemo({ silencioso: true });
  console.log(`🌱 Banco criado com dados de demonstração. Login: ${DEMO.email} / ${DEMO.senha}`);
}

app.listen(PORT, () => {
  console.log(`✅ Banco SQLite: ${DB_FILE}`);
  console.log(`🚀 API rodando em http://localhost:${PORT}`);
});
