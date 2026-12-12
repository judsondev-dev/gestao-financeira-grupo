-- Troca o login por e-mail por login por nome de usuário
ALTER TABLE usuarios RENAME COLUMN email TO login;
ALTER TABLE tentativas RENAME COLUMN email TO login;
DROP INDEX IF EXISTS tentativas_email;
CREATE INDEX IF NOT EXISTS tentativas_login ON tentativas (login, em);
