/* =====================================================================
   API da Gestão Financeira do Grupo — Cloudflare Worker + D1
   Rotas:
     POST /login      {usuario, senha}    -> {token, usuario, nome}
     POST /logout
     GET  /me                              -> {usuario, nome}
     GET  /registros?de=0&qtd=2000         -> {linhas: [[colecao, id, dadosJson], ...]}
     POST /sync       {ups: [[c,id,json]], dels: [[c,id]]}
   ===================================================================== */

const ORIGENS = [
  'https://judsondev-dev.github.io',
  'http://localhost:8060',
  'http://127.0.0.1:8060',
];
const COLECOES = new Set(['empresas', 'categorias', 'lancamentos', 'funcionarios', 'fixas', 'caixas', 'config']);
const SESSAO_DIAS = 30;
const MAX_TENTATIVAS = 8;          // por usuário
const JANELA_TENTATIVAS = 15 * 60e3; // 15 minutos
const ITERACOES = 100000;

/* ---------- utilidades ---------- */
function cors(req) {
  const o = req.headers.get('Origin');
  const h = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (o && ORIGENS.includes(o)) h['Access-Control-Allow-Origin'] = o;
  return h;
}
const json = (req, obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(req) } });
const erro = (req, msg, status) => json(req, { erro: msg }, status);

const b64e = bytes => btoa(String.fromCharCode(...bytes));
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64url = bytes => b64e(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function sha256hex(txt) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function hashSenha(senha, saltB64, iter = ITERACOES) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64d(saltB64), iterations: iter }, key, 256);
  return b64e(new Uint8Array(bits));
}
function iguais(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function lerJson(req) {
  try { return await req.json(); } catch { return null; }
}

async function usuarioDaSessao(req, env) {
  const a = req.headers.get('Authorization') || '';
  const token = a.startsWith('Bearer ') ? a.slice(7).trim() : '';
  if (!token || token.length > 200) return null;
  const th = await sha256hex(token);
  const u = await env.DB.prepare(
    `SELECT u.id, u.login, u.nome, s.token_hash FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token_hash = ? AND s.expira_em > ? AND u.ativo = 1`
  ).bind(th, Date.now()).first();
  return u || null;
}

/* ---------- rotas ---------- */
async function login(req, env) {
  const b = await lerJson(req);
  const login = String(b?.usuario ?? b?.email ?? '').trim().toLowerCase();
  const senha = String(b?.senha || '');
  if (!login || !senha || login.length > 100 || senha.length > 200) return erro(req, 'Informe usuário e senha.', 400);

  const agora = Date.now();
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM tentativas WHERE login = ? AND em > ?')
    .bind(login, agora - JANELA_TENTATIVAS).first();
  if (n >= MAX_TENTATIVAS) return erro(req, 'Muitas tentativas. Aguarde 15 minutos e tente de novo.', 429);

  const u = await env.DB.prepare('SELECT * FROM usuarios WHERE login = ? AND ativo = 1').bind(login).first();
  // Calcula o hash mesmo se o usuário não existir (evita descobrir usuários pelo tempo de resposta)
  const h = await hashSenha(senha, u?.salt || 'AAAAAAAAAAAAAAAAAAAAAA==', u?.iteracoes || ITERACOES);
  if (!u || !iguais(h, u.senha_hash)) {
    await env.DB.prepare('INSERT INTO tentativas (login, em) VALUES (?, ?)').bind(login, agora).run();
    return erro(req, 'Usuário ou senha incorretos.', 401);
  }

  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessoes (token_hash, usuario_id, criado_em, expira_em) VALUES (?, ?, ?, ?)')
      .bind(await sha256hex(token), u.id, agora, agora + SESSAO_DIAS * 864e5),
    env.DB.prepare('DELETE FROM tentativas WHERE login = ? OR em < ?').bind(login, agora - JANELA_TENTATIVAS),
    env.DB.prepare('DELETE FROM sessoes WHERE expira_em < ?').bind(agora),
  ]);
  return json(req, { token, usuario: u.login, nome: u.nome || '' });
}

async function registros(req, env, url) {
  const de = Math.max(0, parseInt(url.searchParams.get('de') || '0', 10) || 0);
  const qtd = Math.min(5000, Math.max(1, parseInt(url.searchParams.get('qtd') || '2000', 10) || 2000));
  const { results } = await env.DB.prepare('SELECT colecao, id, dados FROM registros ORDER BY colecao, id LIMIT ? OFFSET ?')
    .bind(qtd, de).all();
  return json(req, { linhas: results.map(r => [r.colecao, r.id, r.dados]) });
}

async function sync(req, env, u) {
  const b = await lerJson(req);
  const ups = Array.isArray(b?.ups) ? b.ups : [];
  const dels = Array.isArray(b?.dels) ? b.dels : [];
  if (ups.length + dels.length > 1000) return erro(req, 'Lote grande demais.', 413);
  const agora = Date.now();
  const st = [];
  for (const x of ups) {
    if (!Array.isArray(x) || !COLECOES.has(x[0]) || typeof x[1] !== 'string' || typeof x[2] !== 'string') return erro(req, 'Registro inválido.', 400);
    if (x[1].length > 100 || x[2].length > 200000) return erro(req, 'Registro grande demais.', 413);
    try { JSON.parse(x[2]); } catch { return erro(req, 'JSON inválido.', 400); }
    st.push(env.DB.prepare(
      `INSERT INTO registros (colecao, id, dados, atualizado_em, atualizado_por) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (colecao, id) DO UPDATE SET dados = excluded.dados, atualizado_em = excluded.atualizado_em, atualizado_por = excluded.atualizado_por`
    ).bind(x[0], x[1], x[2], agora, u.id));
  }
  for (const x of dels) {
    if (!Array.isArray(x) || !COLECOES.has(x[0]) || typeof x[1] !== 'string') return erro(req, 'Exclusão inválida.', 400);
    st.push(env.DB.prepare('DELETE FROM registros WHERE colecao = ? AND id = ?').bind(x[0], x[1]));
  }
  if (st.length) await env.DB.batch(st);
  return json(req, { ok: true, gravados: ups.length, excluidos: dels.length });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const url = new URL(req.url);
    const rota = `${req.method} ${url.pathname.replace(/\/+$/, '') || '/'}`;
    try {
      if (rota === 'GET /') return json(req, { ok: true, servico: 'gestao-grupo-api' });
      if (rota === 'POST /login') return await login(req, env);

      const u = await usuarioDaSessao(req, env);
      if (!u) return erro(req, 'Sessão expirada. Entre de novo.', 401);

      if (rota === 'GET /me') return json(req, { usuario: u.login, nome: u.nome || '' });
      if (rota === 'POST /logout') {
        await env.DB.prepare('DELETE FROM sessoes WHERE token_hash = ?').bind(u.token_hash).run();
        return json(req, { ok: true });
      }
      if (rota === 'GET /registros') return await registros(req, env, url);
      if (rota === 'POST /sync') return await sync(req, env, u);
      return erro(req, 'Rota não encontrada.', 404);
    } catch (e) {
      console.error(e);
      return erro(req, 'Erro interno no servidor.', 500);
    }
  },
};
