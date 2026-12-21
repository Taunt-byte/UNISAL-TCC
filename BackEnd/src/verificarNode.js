// O banco usa o SQLite que já vem no Node (módulo node:sqlite), disponível a partir do Node 22.13.
const [maior, menor] = process.versions.node.split(".").map(Number);
if (maior < 22 || (maior === 22 && menor < 13)) {
  console.error(
    `❌ Este projeto precisa do Node.js 22.13 ou mais novo (você está usando o ${process.versions.node}).\n` +
      "   Baixe a versão LTS em https://nodejs.org e rode de novo."
  );
  process.exit(1);
}
