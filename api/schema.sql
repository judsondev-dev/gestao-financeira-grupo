-- Estrutura do banco D1 (Cloudflare) da Gestão Financeira do Grupo

CREATE TABLE IF NOT EXISTS usuarios (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  login      TEXT NOT NULL UNIQUE,
  nome       TEXT,
  senha_hash TEXT NOT NULL,
  salt       TEXT NOT NULL,
  iteracoes  INTEGER NOT NULL DEFAULT 100000,
  ativo      INTEGER NOT NULL DEFAULT 1,
  criado_em  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  criado_em  INTEGER NOT NULL,
  expira_em  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tentativas (
  login TEXT NOT NULL,
  em    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS tentativas_login ON tentativas (login, em);

-- Cada empresa, categoria, lançamento, funcionário, conta fixa e caixa é uma linha
CREATE TABLE IF NOT EXISTS registros (
  colecao        TEXT NOT NULL,
  id             TEXT NOT NULL,
  dados          TEXT NOT NULL,
  atualizado_em  INTEGER NOT NULL,
  atualizado_por INTEGER,
  PRIMARY KEY (colecao, id)
);
