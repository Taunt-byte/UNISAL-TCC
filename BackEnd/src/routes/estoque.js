// Produtos (/items), movimentações, armazéns e indicadores do dashboard.
// Todas as rotas daqui exigem login (ver server.js).
import { Router } from "express";
import { db, transacao } from "../db.js";
import { exigirAdmin } from "../middleware/auth.js";
import { numero, texto } from "../seguranca.js";

const router = Router();

// ---------- Conversão linha do banco -> JSON usado pelo front-end ----------
const produtoJson = (p) => ({
  _id: String(p.id),
  nome: p.nome,
  quantidade: p.quantidade,
  custo: p.custo,
  categoria: p.categoria,
  descricao: p.descricao,
  armazem: p.armazem_nome || "",
  dataChegada: p.data_chegada,
  createdAt: p.criado_em,
});

const armazemJson = (a) => ({
  _id: String(a.id),
  nome: a.nome,
  localizacao: a.localizacao,
  tipo: a.tipo,
  capacidade: a.capacidade,
  responsavel: a.responsavel,
  descricao: a.descricao,
  dataInauguracao: a.data_inauguracao,
  criadoEm: a.criado_em,
});

const movJson = (m) => ({
  _id: String(m.id),
  produtoId: m.produto_id == null ? null : String(m.produto_id),
  produto: m.produto_nome,
  tipo: m.tipo,
  quantidade: m.quantidade,
  data: m.data,
});

const SELECT_PRODUTO = `
  SELECT p.*, a.nome AS armazem_nome
  FROM produtos p LEFT JOIN armazens a ON a.id = p.armazem_id`;

const sql = {
  listarProdutos: db.prepare(`${SELECT_PRODUTO} ORDER BY p.criado_em DESC, p.id DESC`),
  produtoPorId: db.prepare(`${SELECT_PRODUTO} WHERE p.id = ?`),
  armazemPorNome: db.prepare("SELECT id FROM armazens WHERE nome = ?"),
  inserirProduto: db.prepare(`
    INSERT INTO produtos (nome, quantidade, custo, categoria, descricao, armazem_id, data_chegada)
    VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`),
  atualizarProduto: db.prepare(`
    UPDATE produtos SET nome = ?, quantidade = ?, custo = ?, categoria = ?, descricao = ?, armazem_id = ?, data_chegada = ?
    WHERE id = ?`),
  excluirProduto: db.prepare("DELETE FROM produtos WHERE id = ?"),
  historico: db.prepare("INSERT INTO historico (produto_id, acao, valor_antigo, valor_novo, usuario_id) VALUES (?, ?, ?, ?, ?)"),

  // Atualização atômica: na saída, só desconta se houver estoque suficiente
  entrada: db.prepare("UPDATE produtos SET quantidade = quantidade + ? WHERE id = ? RETURNING id, nome, quantidade"),
  saida: db.prepare("UPDATE produtos SET quantidade = quantidade - ? WHERE id = ? AND quantidade >= ? RETURNING id, nome, quantidade"),
  inserirMov: db.prepare("INSERT INTO movimentacoes (produto_id, produto_nome, tipo, quantidade, usuario_id) VALUES (?, ?, ?, ?, ?) RETURNING *"),
  listarMov: db.prepare("SELECT * FROM movimentacoes ORDER BY data DESC, id DESC LIMIT 100"),

  listarArmazens: db.prepare("SELECT * FROM armazens ORDER BY nome"),
  inserirArmazem: db.prepare(`
    INSERT INTO armazens (nome, localizacao, tipo, capacidade, responsavel, descricao, data_inauguracao)
    VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`),

  stats: db.prepare(`
    SELECT COUNT(*) AS totalProdutos,
           COALESCE(SUM(quantidade), 0) AS produtosEmEstoque,
           COALESCE(SUM(custo * quantidade), 0) AS custoTotal
    FROM produtos`),
  vendidos: db.prepare("SELECT COALESCE(SUM(quantidade), 0) AS n FROM movimentacoes WHERE tipo = 'saida'"),
};

/** Valida e normaliza os dados de um produto vindos do formulário. Retorna { dados } ou { erro }. */
function lerProduto(body, atual = {}) {
  const v = (campo) => (body[campo] !== undefined ? body[campo] : atual[campo]);

  const nome = texto(v("nome"), 120);
  const quantidade = numero(v("quantidade") ?? 0);
  const custo = numero(v("custo") ?? 0) ?? 0;
  const dataChegada = texto(v("dataChegada"), 30) || null;
  const nomeArmazem = texto(v("armazem"), 120);

  if (!nome) return { erro: "O nome do produto é obrigatório" };
  if (quantidade === null || !Number.isInteger(quantidade) || quantidade < 0 || quantidade > 1e9)
    return { erro: "Quantidade deve ser um número inteiro de 0 a 1.000.000.000" };
  if (custo < 0 || custo > 1e9) return { erro: "Custo inválido" };
  if (dataChegada && isNaN(Date.parse(dataChegada))) return { erro: "Data de chegada inválida" };

  let armazemId = null;
  if (nomeArmazem) {
    const a = sql.armazemPorNome.get(nomeArmazem);
    if (!a) return { erro: `Armazém "${nomeArmazem}" não encontrado` };
    armazemId = a.id;
  }

  return {
    dados: {
      nome, quantidade, custo, armazemId,
      categoria: texto(v("categoria"), 80) || null,
      descricao: texto(v("descricao"), 1000) || null,
      dataChegada: dataChegada ? dataChegada.slice(0, 10) : null,
    },
  };
}

const idValido = (v) => Number.isInteger(Number(v)) && Number(v) > 0;

// =================== PRODUTOS ===================
router.get("/items", (req, res) => res.json(sql.listarProdutos.all().map(produtoJson)));

router.post("/items", (req, res) => {
  const { dados, erro } = lerProduto(req.body);
  if (erro) return res.status(400).json({ error: erro });

  const produto = transacao(() => {
    const { id } = sql.inserirProduto.get(dados.nome, dados.quantidade, dados.custo, dados.categoria, dados.descricao, dados.armazemId, dados.dataChegada);
    const p = sql.produtoPorId.get(id);
    sql.historico.run(id, "criado", null, JSON.stringify(produtoJson(p)), req.user.id);
    if (p.quantidade > 0) sql.inserirMov.get(id, p.nome, "entrada", p.quantidade, req.user.id);
    return p;
  });

  res.status(201).json(produtoJson(produto));
});

router.put("/items/:id", (req, res) => {
  if (!idValido(req.params.id)) return res.status(400).json({ error: "Produto inválido" });
  const antigo = sql.produtoPorId.get(req.params.id);
  if (!antigo) return res.status(404).json({ error: "Item não encontrado" });

  const { dados, erro } = lerProduto(req.body, produtoJson(antigo));
  if (erro) return res.status(400).json({ error: erro });

  const novo = transacao(() => {
    sql.atualizarProduto.run(dados.nome, dados.quantidade, dados.custo, dados.categoria, dados.descricao, dados.armazemId, dados.dataChegada, antigo.id);
    const p = sql.produtoPorId.get(antigo.id);
    sql.historico.run(antigo.id, "editado", JSON.stringify(produtoJson(antigo)), JSON.stringify(produtoJson(p)), req.user.id);
    return p;
  });

  res.json(produtoJson(novo));
});

router.delete("/items/:id", exigirAdmin, (req, res) => {
  if (!idValido(req.params.id)) return res.status(400).json({ error: "Produto inválido" });
  const antigo = sql.produtoPorId.get(req.params.id);
  if (!antigo) return res.status(404).json({ error: "Item não encontrado" });

  transacao(() => {
    sql.excluirProduto.run(antigo.id);
    sql.historico.run(antigo.id, "removido", JSON.stringify(produtoJson(antigo)), null, req.user.id);
  });
  res.json({ message: "Item removido" });
});

// =================== MOVIMENTAÇÕES ===================
router.get("/movimentacoes", (req, res) => res.json(sql.listarMov.all().map(movJson)));

router.post("/movimentacoes", (req, res) => {
  const { tipo, produtoId } = req.body;
  const q = numero(req.body.quantidade);

  if (!["entrada", "saida"].includes(tipo)) return res.status(400).json({ error: "Tipo deve ser entrada ou saída" });
  if (q === null || !Number.isInteger(q) || q <= 0 || q > 1e9)
    return res.status(400).json({ error: "Quantidade deve ser um número inteiro maior que zero" });
  if (!idValido(produtoId)) return res.status(400).json({ error: "Selecione um produto" });

  const resultado = transacao(() => {
    const item = tipo === "entrada" ? sql.entrada.get(q, produtoId) : sql.saida.get(q, produtoId, q);
    if (!item) return null;
    const mov = sql.inserirMov.get(item.id, item.nome, tipo, q, req.user.id);
    return { mov: movJson(mov), novoEstoque: item.quantidade };
  });

  if (!resultado) {
    return sql.produtoPorId.get(produtoId)
      ? res.status(400).json({ error: "Estoque insuficiente" })
      : res.status(404).json({ error: "Item não encontrado" });
  }
  res.status(201).json(resultado);
});

// =================== ARMAZÉNS ===================
router.get("/armazens", (req, res) => res.json(sql.listarArmazens.all().map(armazemJson)));

router.post("/armazens", (req, res) => {
  const b = req.body;
  const nome = texto(b.nome, 120);
  const capacidade = numero(b.capacidade);
  const dataInauguracao = texto(b.dataInauguracao, 10) || null;

  if (!nome) return res.status(400).json({ error: "O nome do armazém é obrigatório" });
  if (capacidade !== null && (capacidade < 0 || capacidade > 1e12)) return res.status(400).json({ error: "Capacidade inválida" });
  if (dataInauguracao && !/^\d{2}\/\d{2}\/\d{4}$/.test(dataInauguracao))
    return res.status(400).json({ error: "Data de inauguração inválida. Use dd/mm/aaaa." });

  try {
    const a = sql.inserirArmazem.get(
      nome, texto(b.localizacao, 200) || null, texto(b.tipo, 80) || null, capacidade,
      texto(b.responsavel, 120) || null, texto(b.descricao, 1000) || null, dataInauguracao
    );
    res.status(201).json(armazemJson(a));
  } catch (err) {
    if (String(err.message).includes("UNIQUE")) return res.status(400).json({ error: "Já existe um armazém com esse nome" });
    throw err;
  }
});

// =================== DASHBOARD ===================
router.get("/dashboard/stats", (req, res) => {
  res.json({ ...sql.stats.get(), produtosVendidos: sql.vendidos.get().n });
});

// =================== RELATÓRIOS (Painel Avançado) ===================
// GET /relatorios?dias=30&armazem=Nome
// Série diária de entradas/saídas, totais do período (e do período anterior, para comparar)
// e quanto cada produto movimentou no período.
const FILTRO_ARMAZEM = `(? = '' OR a.nome = ?)`;
const JOIN_MOV = `FROM movimentacoes m
  LEFT JOIN produtos p ON p.id = m.produto_id
  LEFT JOIN armazens a ON a.id = p.armazem_id`;

const rel = {
  serie: db.prepare(`
    SELECT substr(m.data, 1, 10) AS dia,
           SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE 0 END) AS entradas,
           SUM(CASE WHEN m.tipo = 'saida' THEN m.quantidade ELSE 0 END) AS saidas
    ${JOIN_MOV}
    WHERE m.data >= ? AND ${FILTRO_ARMAZEM}
    GROUP BY dia ORDER BY dia`),
  totais: db.prepare(`
    SELECT COALESCE(SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade END), 0) AS entradas,
           COALESCE(SUM(CASE WHEN m.tipo = 'saida' THEN m.quantidade END), 0) AS saidas
    ${JOIN_MOV}
    WHERE m.data >= ? AND m.data < ? AND ${FILTRO_ARMAZEM}`),
  porProduto: db.prepare(`
    SELECT m.produto_id AS produtoId,
           SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE 0 END) AS entradas,
           SUM(CASE WHEN m.tipo = 'saida' THEN m.quantidade ELSE 0 END) AS saidas
    ${JOIN_MOV}
    WHERE m.data >= ? AND m.produto_id IS NOT NULL AND ${FILTRO_ARMAZEM}
    GROUP BY m.produto_id`),
};

router.get("/relatorios", (req, res) => {
  const dias = [7, 30, 90].includes(Number(req.query.dias)) ? Number(req.query.dias) : 30;
  const armazem = texto(req.query.armazem, 120);

  const agora = new Date();
  const inicio = new Date(agora);
  inicio.setUTCHours(0, 0, 0, 0);
  inicio.setUTCDate(inicio.getUTCDate() - (dias - 1)); // inclui o dia de hoje
  const inicioAnterior = new Date(inicio.getTime() - dias * 86400000);
  const amanha = new Date(agora.getTime() + 86400000).toISOString();

  const iIso = inicio.toISOString();
  res.json({
    dias,
    inicio: iIso.slice(0, 10),
    serie: rel.serie.all(iIso, armazem, armazem),
    totais: rel.totais.get(iIso, amanha, armazem, armazem),
    totaisAnterior: rel.totais.get(inicioAnterior.toISOString(), iIso, armazem, armazem),
    porProduto: rel.porProduto.all(iIso, armazem, armazem).map((r) => ({ ...r, produtoId: String(r.produtoId) })),
  });
});

export default router;
