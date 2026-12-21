// Banco de dados SQLite (um arquivo em data/nexgestor.db), usando o módulo nativo do Node.
// Não precisa instalar nem configurar servidor de banco.
// import dinâmico: assim o aviso de versão do Node (verificarNode.js) aparece antes de qualquer erro
const { DatabaseSync } = await import("node:sqlite");
import { DB_FILE } from "./config.js";

export const db = new DatabaseSync(DB_FILE);

db.exec(`
  PRAGMA journal_mode = WAL;     -- leituras e escritas simultâneas mais rápidas
  PRAGMA foreign_keys = ON;      -- garante as chaves estrangeiras
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS usuarios (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    nome             TEXT    NOT NULL,
    email            TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    senha_hash       TEXT    NOT NULL,
    role             TEXT    NOT NULL DEFAULT 'operador' CHECK (role IN ('admin', 'operador')),
    token_version    INTEGER NOT NULL DEFAULT 0,  -- aumenta no logout/troca de senha e invalida tokens antigos
    reset_token_hash TEXT,                        -- só o hash do token de redefinição de senha
    reset_expira     TEXT,
    criado_em        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS armazens (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    nome             TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    localizacao      TEXT,
    tipo             TEXT,
    capacidade       REAL    CHECK (capacidade IS NULL OR capacidade >= 0),
    responsavel      TEXT,
    descricao        TEXT,
    data_inauguracao TEXT,
    criado_em        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS produtos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    nome         TEXT    NOT NULL,
    quantidade   INTEGER NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
    custo        REAL    NOT NULL DEFAULT 0 CHECK (custo >= 0),
    categoria    TEXT,
    descricao    TEXT,
    armazem_id   INTEGER REFERENCES armazens(id) ON DELETE SET NULL,
    data_chegada TEXT,
    criado_em    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS movimentacoes (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    produto_id   INTEGER REFERENCES produtos(id) ON DELETE SET NULL,
    produto_nome TEXT    NOT NULL,  -- nome no momento da movimentação (fica no histórico mesmo se o produto for excluído)
    tipo         TEXT    NOT NULL CHECK (tipo IN ('entrada', 'saida')),
    quantidade   INTEGER NOT NULL CHECK (quantidade > 0),
    usuario_id   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    data         TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  -- Auditoria: quem criou, editou ou removeu cada produto
  CREATE TABLE IF NOT EXISTS historico (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    produto_id  INTEGER,
    acao        TEXT NOT NULL,
    valor_antigo TEXT,
    valor_novo  TEXT,
    usuario_id  INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    data        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_produtos_armazem ON produtos(armazem_id);
  CREATE INDEX IF NOT EXISTS idx_mov_data ON movimentacoes(data);
`);

/** Executa uma função dentro de uma transação (tudo ou nada). */
export function transacao(fn) {
  db.exec("BEGIN");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/** Quantos registros há numa tabela (só nomes fixos do código). */
export const contar = (tabela) => db.prepare(`SELECT COUNT(*) AS n FROM ${tabela}`).get().n;
