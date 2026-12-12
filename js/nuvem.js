'use strict';
/* =====================================================================
   Sincronização com a API própria (Cloudflare Worker + banco D1).
   - Sem js/config.js preenchido, o sistema funciona só no navegador (modo local).
   - Com config, exige login e guarda cada registro numa linha do banco.
   - Envia só o que mudou (diferença contra o último estado sincronizado).
   ===================================================================== */
const CFG_NUVEM = window.CONFIG_NUVEM || {};
const TOKEN_KEY = 'gestaoGrupo.token';

const Nuvem = {
  ativo: !!CFG_NUVEM.api,
  token: localStorage.getItem(TOKEN_KEY),
  user: null,
  snap: new Map(),
  timer: null,
  retry: null,
  enviando: false,
  denovo: false,
  ultimaBaixa: 0,
  COLS: ['empresas', 'categorias', 'lancamentos', 'funcionarios', 'fixas', 'caixas'],

  /* ---------- Comunicação ---------- */
  async req(caminho, { metodo = 'GET', corpo } = {}) {
    let r;
    try {
      r = await fetch(CFG_NUVEM.api.replace(/\/+$/, '') + caminho, {
        method: metodo,
        headers: { 'Content-Type': 'application/json', ...(this.token ? { Authorization: 'Bearer ' + this.token } : {}) },
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
    } catch {
      throw Object.assign(new Error('Sem conexão com o servidor. Verifique a internet.'), { rede: true });
    }
    let dados = null;
    try { dados = await r.json(); } catch { /* sem corpo */ }
    if (r.status === 401 && caminho !== '/login') this.expirou();
    if (!r.ok) throw Object.assign(new Error(dados?.erro || `Erro ${r.status}`), { status: r.status });
    return dados;
  },

  /* ---------- Início / login ---------- */
  async iniciar() {
    $('#fLogin').addEventListener('submit', ev => this.entrar(ev));
    window.addEventListener('beforeunload', ev => {
      if (this.timer || this.enviando || this.retry) { this.enviar(); ev.preventDefault(); ev.returnValue = ''; }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.user && Date.now() - this.ultimaBaixa > 120000) this.atualizar(true);
    });
    if (!this.token) { this.tela('login'); return; }
    this.tela('carregando');
    try {
      this.user = await this.req('/me');
      await this.carregar();
    } catch (e) {
      if (e.status === 401) return; // expirou() já mostrou o login
      this.tela('carregando', `⚠️ ${esc(e.message)}<br><br><button class="btn primary" onclick="location.reload()">Tentar de novo</button>`);
    }
  },

  async entrar(ev) {
    ev.preventDefault();
    const fm = ev.target;
    const bt = fm.querySelector('button');
    bt.disabled = true; this.msgLogin('');
    try {
      const r = await this.req('/login', { metodo: 'POST', corpo: { usuario: fm.usuario.value.trim(), senha: fm.senha.value } });
      fm.senha.value = '';
      this.token = r.token;
      localStorage.setItem(TOKEN_KEY, r.token);
      this.user = { usuario: r.usuario, nome: r.nome };
      if (this.snap.size) await this.enviar(); // sessão tinha expirado com alterações pendentes
      await this.carregar();
    } catch (e) {
      this.msgLogin(e.message);
    } finally { bt.disabled = false; }
  },

  expirou() {
    this.token = null;
    this.user = null;
    localStorage.removeItem(TOKEN_KEY);
    clearTimeout(this.timer); this.timer = null;
    clearTimeout(this.retry); this.retry = null;
    this.tela('login');
    this.msgLogin('Sua sessão expirou. Entre de novo para continuar.');
  },

  async sair() {
    if (this.timer || this.retry) { clearTimeout(this.timer); this.timer = null; await this.enviar(); }
    try { await this.req('/logout', { metodo: 'POST' }); } catch { /* ignora */ }
    localStorage.removeItem(TOKEN_KEY);
    const ui = S.ui;
    S = novoEstado(); S.ui = ui;
    localStorage.setItem(KEY, JSON.stringify(S)); // tira os dados financeiros deste navegador
    location.reload();
  },

  /* ---------- Download ---------- */
  async baixarTudo() {
    const todas = [], P = 2000;
    for (let de = 0; ; de += P) {
      const { linhas } = await this.req(`/registros?de=${de}&qtd=${P}`);
      todas.push(...linhas);
      if (linhas.length < P) break;
    }
    return todas;
  },

  async carregar(silencioso = false) {
    if (!silencioso) this.tela('carregando');
    try {
      const linhas = await this.baixarTudo();
      const ui = S.ui;
      let enviarDepois = false;
      if (!linhas.length) {
        const temLocal = S.lancamentos.length > 0;
        if (!(temLocal && confirm(`A nuvem ainda está vazia. Enviar os ${S.lancamentos.length} lançamento(s) que estão neste navegador para a nuvem?`))) {
          S = novoEstado(); S.ui = ui;
        }
        this.snap = new Map();
        enviarDepois = true;
      } else {
        const st = novoEstado();
        this.COLS.forEach(c => (st[c] = []));
        let versao = 1;
        for (const [c, , dados] of linhas) {
          const obj = JSON.parse(dados);
          if (c === 'config') { st.config = Object.assign(st.config, obj); versao = obj.versaoDados || 1; }
          else if (st[c]) st[c].push(obj);
        }
        st.config.versaoDados = versao;
        // Mantém a ordem original das empresas (o banco devolve em ordem alfabética de id)
        const ordem = e => { const i = DEFAULT_EMPRESAS.findIndex(d => d.id === e.id); return (e.tipo === 'pessoal' ? 2000 : 0) + (i < 0 ? 1000 : i); };
        st.empresas.sort((a, b) => ordem(a) - ordem(b) || a.nome.localeCompare(b.nome));
        st.ui = ui;
        S = st;
        this.snap = this.linhas(S);
        if (migrar(S)) enviarDepois = true; // envia o que a atualização acrescentou
      }
      localStorage.setItem(KEY, JSON.stringify(S));
      this.ultimaBaixa = Date.now();
      this.tela(null);
      this.rodape();
      render();
      this.status('ok');
      if (enviarDepois) this.enviar();
    } catch (e) {
      console.error(e);
      if (e.status === 401) return;
      if (silencioso) { this.status('erro', 'Falha ao atualizar'); return; }
      this.tela('carregando', `⚠️ Não foi possível carregar os dados.<br><small class="muted">${esc(e.message)}</small><br><br><button class="btn primary" onclick="Nuvem.carregar()">Tentar de novo</button> <button class="btn" onclick="Nuvem.sair()">Sair</button>`);
    }
  },

  /** Baixa de novo da nuvem (antes envia o que estiver pendente). */
  async atualizar(silencioso = false) {
    if (!this.user) return;
    if (this.timer || this.enviando || this.retry) { clearTimeout(this.timer); this.timer = null; await this.enviar(); if (this.retry) return; }
    if (silencioso && $('#modalBg').classList.contains('open')) return; // não atrapalha quem está editando
    this.status('salvando', 'Atualizando…');
    await this.carregar(true);
    if (!silencioso) toast('Dados atualizados');
  },

  /* ---------- Upload ---------- */
  linhas(st) {
    const m = new Map();
    for (const c of this.COLS) for (const item of st[c] || []) m.set(c + '|' + item.id, JSON.stringify(item));
    m.set('config|config', JSON.stringify(st.config));
    return m;
  },

  agendar() {
    if (!this.user) return;
    clearTimeout(this.timer);
    this.status('salvando', 'Alterações pendentes…');
    this.timer = setTimeout(() => { this.timer = null; this.enviar(); }, 700);
  },

  async enviar() {
    if (!this.user) return;
    if (this.enviando) { this.denovo = true; return; }
    clearTimeout(this.retry); this.retry = null;
    this.enviando = true;
    this.status('salvando', 'Salvando…');
    try {
      const atual = this.linhas(S);
      const ops = [];
      for (const [k, v] of atual) {
        if (this.snap.get(k) === v) continue;
        const i = k.indexOf('|');
        ops.push(['u', k.slice(0, i), k.slice(i + 1), v]);
      }
      for (const k of this.snap.keys()) {
        if (atual.has(k)) continue;
        const i = k.indexOf('|');
        ops.push(['d', k.slice(0, i), k.slice(i + 1)]);
      }
      for (let i = 0; i < ops.length; i += 400) {
        const lote = ops.slice(i, i + 400);
        await this.req('/sync', {
          metodo: 'POST',
          corpo: { ups: lote.filter(o => o[0] === 'u').map(o => o.slice(1)), dels: lote.filter(o => o[0] === 'd').map(o => o.slice(1)) },
        });
      }
      this.snap = atual;
      this.status('ok');
    } catch (e) {
      console.error('Falha ao salvar na nuvem', e);
      if (e.status !== 401) {
        this.status('erro', 'Não salvo — tentando de novo');
        this.retry = setTimeout(() => { this.retry = null; this.enviar(); }, 15000);
      }
    } finally {
      this.enviando = false;
      if (this.denovo) { this.denovo = false; this.agendar(); }
    }
  },

  /* ---------- Interface ---------- */
  tela(qual, html) {
    $('#login').hidden = qual !== 'login';
    $('#carregando').hidden = qual !== 'carregando';
    if (qual === 'carregando') $('#carregandoMsg').innerHTML = html || '⏳ Carregando dados da nuvem…';
    if (qual === 'login') setTimeout(() => $('#fLogin').usuario.focus(), 50);
  },
  msgLogin(t) { $('#loginErro').textContent = t; },
  status(tipo, txt) {
    const el = $('#sync');
    el.hidden = false;
    el.className = 'sync ' + tipo;
    el.textContent = { ok: '☁️ Salvo na nuvem', salvando: '⏳ ' + (txt || 'Salvando…'), erro: '⚠️ ' + (txt || 'Erro') }[tipo];
    el.title = tipo === 'erro' ? 'Clique para tentar de novo' : 'Clique para buscar as alterações mais recentes';
  },
  rodape() {
    $('.side-foot').innerHTML = `Conectado como<br><b style="color:#e2e8f0">${esc(this.user.nome || this.user.usuario)}</b><br><a data-act="sair">Sair</a> · <a data-act="goto" data-id="config">Backup</a>`;
  },
};
