'use strict';
/* =====================================================================
   Sincronização com o Supabase.
   - Sem js/config.js preenchido, o sistema funciona só no navegador (modo local).
   - Com config, exige login e guarda cada registro numa linha da tabela "registros".
   - Envia só o que mudou (diferença contra o último estado sincronizado).
   ===================================================================== */
const CFG_NUVEM = window.CONFIG_NUVEM || {};

const Nuvem = {
  ativo: !!(CFG_NUVEM.url && CFG_NUVEM.chave),
  cli: null,
  user: null,
  snap: new Map(),
  timer: null,
  retry: null,
  enviando: false,
  denovo: false,
  ultimaBaixa: 0,
  COLS: ['empresas', 'categorias', 'lancamentos', 'funcionarios', 'fixas', 'caixas'],

  /* ---------- Início ---------- */
  async iniciar() {
    $('#fLogin').addEventListener('submit', ev => this.entrar(ev));
    if (!window.supabase?.createClient) {
      this.tela('login');
      this.msgLogin('Não foi possível conectar. Verifique a internet e recarregue a página.');
      return;
    }
    this.cli = window.supabase.createClient(CFG_NUVEM.url, CFG_NUVEM.chave, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await this.cli.auth.getSession();
    this.user = data.session?.user || null;
    if (!this.user) { this.tela('login'); return; }
    await this.carregar();

    window.addEventListener('beforeunload', ev => {
      if (this.timer || this.enviando || this.retry) { this.enviar(); ev.preventDefault(); ev.returnValue = ''; }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - this.ultimaBaixa > 120000) this.atualizar(true);
    });
  },

  async entrar(ev) {
    ev.preventDefault();
    const fm = ev.target;
    const bt = fm.querySelector('button');
    bt.disabled = true; this.msgLogin('');
    try {
      const { data, error } = await this.cli.auth.signInWithPassword({ email: fm.email.value.trim(), password: fm.senha.value });
      if (error) throw error;
      this.user = data.user;
      fm.senha.value = '';
      await this.carregar();
    } catch (e) {
      this.msgLogin(/invalid login/i.test(e.message) ? 'E-mail ou senha incorretos.' : 'Erro ao entrar: ' + e.message);
    } finally { bt.disabled = false; }
  },

  async sair() {
    if (this.timer || this.retry) { clearTimeout(this.timer); this.timer = null; await this.enviar(); }
    await this.cli.auth.signOut();
    const ui = S.ui;
    S = novoEstado(); S.ui = ui;
    localStorage.setItem(KEY, JSON.stringify(S)); // remove os dados financeiros deste navegador
    location.reload();
  },

  /* ---------- Download ---------- */
  async baixarTudo() {
    const todas = [], P = 1000;
    for (let de = 0; ; de += P) {
      const { data, error } = await this.cli.from('registros').select('colecao,id,dados').order('colecao').order('id').range(de, de + P - 1);
      if (error) throw error;
      todas.push(...data);
      if (data.length < P) break;
    }
    return todas;
  },

  async carregar(silencioso = false) {
    if (!silencioso) this.tela('carregando');
    try {
      const { data: membro, error: em } = await this.cli.from('membros').select('user_id').eq('user_id', this.user.id).maybeSingle();
      if (em) throw em;
      if (!membro) {
        await this.cli.auth.signOut();
        this.user = null;
        this.tela('login');
        this.msgLogin('Este usuário ainda não tem acesso aos dados. Peça ao administrador para incluí-lo na tabela "membros" do Supabase.');
        return;
      }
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
        for (const r of linhas) {
          if (r.colecao === 'config') st.config = Object.assign(st.config, r.dados);
          else if (st[r.colecao]) st[r.colecao].push(r.dados);
        }
        st.ui = ui;
        S = st;
        this.snap = this.linhas(S);
      }
      localStorage.setItem(KEY, JSON.stringify(S));
      this.ultimaBaixa = Date.now();
      this.tela(null);
      this.rodape();
      if (!silencioso || !$('#modalBg').classList.contains('open')) render();
      this.status('ok');
      if (enviarDepois) this.enviar();
    } catch (e) {
      console.error(e);
      if (silencioso) { this.status('erro', 'Falha ao atualizar'); return; }
      this.tela('carregando', `⚠️ Não foi possível carregar os dados.<br><small class="muted">${esc(e.message || e)}</small><br><br><button class="btn primary" onclick="Nuvem.carregar()">Tentar de novo</button> <button class="btn" onclick="Nuvem.sair()">Sair</button>`);
    }
  },

  /** Baixa de novo da nuvem (só se não houver nada pendente de envio). */
  async atualizar(silencioso = false) {
    if (!this.user) return;
    if (this.timer || this.enviando || this.retry) { await this.enviar(); if (this.retry) return; }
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
      const ups = [], dels = {};
      for (const [k, v] of atual) {
        if (this.snap.get(k) === v) continue;
        const i = k.indexOf('|');
        ups.push({ colecao: k.slice(0, i), id: k.slice(i + 1), dados: JSON.parse(v) });
      }
      for (const k of this.snap.keys()) {
        if (atual.has(k)) continue;
        const i = k.indexOf('|');
        (dels[k.slice(0, i)] ||= []).push(k.slice(i + 1));
      }
      for (let i = 0; i < ups.length; i += 400) {
        const { error } = await this.cli.from('registros').upsert(ups.slice(i, i + 400));
        if (error) throw error;
      }
      for (const [c, ids] of Object.entries(dels)) {
        for (let i = 0; i < ids.length; i += 150) {
          const { error } = await this.cli.from('registros').delete().eq('colecao', c).in('id', ids.slice(i, i + 150));
          if (error) throw error;
        }
      }
      this.snap = atual;
      this.status('ok');
    } catch (e) {
      console.error('Falha ao salvar na nuvem', e);
      this.status('erro', 'Não salvo — tentando de novo');
      this.retry = setTimeout(() => { this.retry = null; this.enviar(); }, 15000);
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
    if (qual === 'login') setTimeout(() => $('#fLogin').email.focus(), 50);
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
    $('.side-foot').innerHTML = `Conectado como<br><b style="color:#e2e8f0">${esc(this.user.email)}</b><br><a data-act="sair">Sair</a> · <a data-act="goto" data-id="config">Backup</a>`;
  },
};
