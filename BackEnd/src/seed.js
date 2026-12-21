// npm run seed  -> cria os dados de demonstração (sem duplicar)
// npm run reset -> APAGA todos os dados e recria os de demonstração
import "./verificarNode.js";
import { PRODUCAO } from "./config.js";
import { db } from "./db.js";
import { popularDemo } from "./dadosDemo.js";

if (PRODUCAO && !process.argv.includes("--forcar")) {
  console.error("❌ NODE_ENV=production: o seed cria um usuário com senha conhecida e não roda em produção.");
  process.exit(1);
}

if (process.argv.includes("--reset")) {
  db.exec("DELETE FROM historico; DELETE FROM movimentacoes; DELETE FROM produtos; DELETE FROM armazens; DELETE FROM usuarios;");
  db.exec("DELETE FROM sqlite_sequence;");
  console.log("🗑  Dados apagados");
}

popularDemo();
console.log("✅ Banco pronto!");
