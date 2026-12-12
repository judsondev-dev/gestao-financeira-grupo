// Cria ou redefine a senha de um usuário do sistema.
// Uso (dentro da pasta api):
//   node criar-usuario.mjs            -> banco na nuvem (Cloudflare)
//   node criar-usuario.mjs --local    -> banco de teste local
// Também serve para trocar a senha de quem já existe (é só usar o mesmo usuário).
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { writeFileSync, unlinkSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';

const local = process.argv.includes('--local');
const persist = process.argv.find(a => a.startsWith('--persist-to='));
const aqui = dirname(fileURLToPath(import.meta.url));

function perguntar(texto, oculto = false) {
  return new Promise(res => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (oculto) {
      rl._writeToOutput = s => { if (s.includes(texto)) rl.output.write(s); else if (!/[\r\n]/.test(s)) rl.output.write('*'); };
    }
    rl.question(texto, r => { rl.close(); if (oculto) process.stdout.write('\n'); res(r); });
  });
}

const login = (process.env.NOVO_USUARIO || await perguntar('Usuário (ex.: admin, judson, gerente.arena): ')).trim().toLowerCase();
if (!/^[a-z0-9._@-]{3,50}$/.test(login)) { console.error('Usuário inválido. Use de 3 a 50 caracteres: letras sem acento, números, ponto, hífen ou _.'); process.exit(1); }
const nome = (process.env.NOVO_NOME ?? await perguntar('Nome (opcional): ')).trim();
let senha = process.env.NOVA_SENHA;
if (!senha) {
  senha = await perguntar('Senha (mín. 8 caracteres): ', true);
  const conf = await perguntar('Repita a senha: ', true);
  if (senha !== conf) { console.error('As senhas não conferem.'); process.exit(1); }
}
if (senha.length < 8) { console.error('A senha precisa ter pelo menos 8 caracteres.'); process.exit(1); }

const salt = randomBytes(16).toString('base64');
const hash = pbkdf2Sync(senha, Buffer.from(salt, 'base64'), 100000, 32, 'sha256').toString('base64');
const q = s => `'${String(s).replace(/'/g, "''")}'`;
const sql = `INSERT INTO usuarios (login, nome, senha_hash, salt, iteracoes, ativo, criado_em)
VALUES (${q(login)}, ${q(nome)}, ${q(hash)}, ${q(salt)}, 100000, 1, ${Date.now()})
ON CONFLICT (login) DO UPDATE SET senha_hash = excluded.senha_hash, salt = excluded.salt, nome = excluded.nome, ativo = 1;
DELETE FROM sessoes WHERE usuario_id = (SELECT id FROM usuarios WHERE login = ${q(login)});`;

const dir = mkdtempSync(join(tmpdir(), 'gg-'));
const arq = join(dir, 'usuario.sql');
writeFileSync(arq, sql);
const args = ['-y', 'wrangler', 'd1', 'execute', 'gestao-grupo', local ? '--local' : '--remote', '-y', '--file', arq];
if (persist) args.push(persist);
const r = spawnSync('npx', args, { cwd: aqui, stdio: 'inherit', shell: process.platform === 'win32' });
unlinkSync(arq);
if (r.status === 0) console.log(`\n✅ Usuário ${login} pronto${local ? ' (banco local)' : ''}. Já pode entrar no sistema.`);
else { console.error('\n❌ Não deu certo. Veja a mensagem acima.'); process.exit(1); }
