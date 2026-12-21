// Torna um usuário administrador: npm run admin -- email@exemplo.com
import "./verificarNode.js";
import { db } from "./db.js";

const email = String(process.argv[2] || "").trim().toLowerCase();
if (!email) {
  console.error("Uso: npm run admin -- email@exemplo.com");
  process.exit(1);
}

const r = db.prepare("UPDATE usuarios SET role = 'admin' WHERE email = ? RETURNING email").get(email);
console.log(r ? `✅ ${r.email} agora é administrador` : `❌ Usuário ${email} não encontrado`);
