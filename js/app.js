'use strict';
/* =====================================================================
   Gestão Financeira do Grupo — Rota 05 · Rota Grill · Arena · Food · QG
   Tudo em HTML/CSS/JS puro. Dados ficam no localStorage do navegador.
   ===================================================================== */

/* ---------- Utilidades ---------- */
const KEY = 'gestaoGrupo.v1';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const r2 = v => Math.round((Number(v) || 0) * 100) / 100;
const brl = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = v => (Number(v) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
const pct = v => (isFinite(v) ? (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : '—');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const mesAtual = () => hojeISO().slice(0, 7);
const fmtData = iso => (iso ? iso.split('-').reverse().join('/') : '');
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const nomeMes = ym => { const [y, m] = ym.split('-'); return `${MESES[m - 1]} ${y}`; };
const mesCurto = ym => { const [y, m] = ym.split('-'); return `${MESES[m - 1].slice(0, 3)}/${y.slice(2)}`; };
const diasNoMes = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
function addMes(ym, n) {
  let [y, m] = ym.split('-').map(Number);
  m += n;
  while (m > 12) { m -= 12; y++; }
  while (m < 1) { m += 12; y--; }
  return `${y}-${pad(m)}`;
}
const soma = (arr, f = x => x) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const kfmt = v => {
  const a = Math.abs(v);
  if (a >= 1e6) return (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'M';
  if (a >= 1000) return (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k';
  return Math.round(v).toString();
};

/* ---------- Cadastros padrão ---------- */
const DEFAULT_EMPRESAS = [
  { id: 'rota05', nome: 'Rota 05', segmento: 'Hamburgueria', cor: '#e63946', icone: '🍔', meta: 90000 },
  { id: 'grill', nome: 'Rota Grill', segmento: 'Churrasco / Grill', cor: '#f77f00', icone: '🥩', meta: 70000 },
  { id: 'arena', nome: 'Arena', segmento: 'Bar & Arena de Vôlei', cor: '#0d9488', icone: '🏐', meta: 55000 },
  { id: 'food', nome: 'Food', segmento: 'Food / Lanches', cor: '#7c3aed', icone: '🍟', meta: 40000 },
  { id: 'qg', nome: 'QG', segmento: 'Central administrativa do grupo', cor: '#475569', icone: '🏢', meta: 0 },
  { id: 'pessoal', nome: 'Pessoal', segmento: 'Finanças pessoais (fora do grupo)', cor: '#0891b2', icone: '🏠', meta: 0, tipo: 'pessoal' },
];

const GRUPOS = {
  receita: [
    { id: 'vendas', nome: 'Vendas', cor: '#16a34a' },
    { id: 'servicos', nome: 'Locação, aulas e eventos', cor: '#0d9488' },
    { id: 'outras_rec', nome: 'Outras receitas', cor: '#65a30d' },
    { id: 'pf_receitas', nome: 'Receitas pessoais', cor: '#0891b2', pf: true },
  ],
  despesa: [
    { id: 'deducoes', nome: 'Impostos e taxas s/ vendas', cor: '#64748b' },
    { id: 'cmv', nome: 'CMV / Insumos', cor: '#ef4444' },
    { id: 'pessoal', nome: 'Funcionários / Folha', cor: '#f59e0b' },
    { id: 'ocupacao', nome: 'Ocupação (aluguel, energia...)', cor: '#3b82f6' },
    { id: 'operacional', nome: 'Operacional', cor: '#8b5cf6' },
    { id: 'marketing', nome: 'Marketing', cor: '#ec4899' },
    { id: 'administrativo', nome: 'Administrativo', cor: '#14b8a6' },
    { id: 'financeiro', nome: 'Financeiro (empréstimos/juros)', cor: '#a16207' },
    { id: 'investimentos', nome: 'Investimentos', cor: '#0ea5e9' },
    { id: 'socios', nome: 'Sócios / Retiradas', cor: '#334155' },
    { id: 'pf_casa', nome: 'Casa & moradia', cor: '#3b82f6', pf: true },
    { id: 'pf_alimentacao', nome: 'Alimentação & mercado', cor: '#ef4444', pf: true },
    { id: 'pf_transporte', nome: 'Transporte & carro', cor: '#f59e0b', pf: true },
    { id: 'pf_saude', nome: 'Saúde', cor: '#10b981', pf: true },
    { id: 'pf_educacao', nome: 'Educação & filhos', cor: '#8b5cf6', pf: true },
    { id: 'pf_lazer', nome: 'Lazer & viagens', cor: '#ec4899', pf: true },
    { id: 'pf_financeiro', nome: 'Cartões, dívidas & investimentos', cor: '#a16207', pf: true },
    { id: 'pf_outros', nome: 'Outros gastos pessoais', cor: '#64748b', pf: true },
  ],
};
const TODOS_GRUPOS = [...GRUPOS.receita, ...GRUPOS.despesa];
const grupoInfo = id => TODOS_GRUPOS.find(g => g.id === id) || { id, nome: id, cor: '#999' };

const DEFAULT_CATS = [
  // Receitas
  ['c_salao', 'receita', 'vendas', 'Vendas no salão / balcão'],
  ['c_delivery', 'receita', 'vendas', 'Delivery próprio'],
  ['c_ifood', 'receita', 'vendas', 'iFood / Apps de delivery'],
  ['c_bebidas_rec', 'receita', 'vendas', 'Bar / Bebidas'],
  ['c_quadra', 'receita', 'servicos', 'Aluguel de quadra'],
  ['c_aulas', 'receita', 'servicos', 'Aulas / Escolinha de vôlei'],
  ['c_eventos', 'receita', 'servicos', 'Eventos, torneios e festas'],
  ['c_dayuse', 'receita', 'servicos', 'Entrada / Day use'],
  ['c_rec_outras', 'receita', 'outras_rec', 'Outras receitas'],
  ['c_rendimentos', 'receita', 'outras_rec', 'Rendimentos / Cashback'],
  // Deduções
  ['c_das', 'despesa', 'deducoes', 'Impostos (DAS / Simples)'],
  ['c_taxa_cartao', 'despesa', 'deducoes', 'Taxa de maquininha'],
  ['c_comissao_app', 'despesa', 'deducoes', 'Comissão iFood / Apps'],
  // CMV
  ['c_carnes', 'despesa', 'cmv', 'Carnes e proteínas'],
  ['c_paes', 'despesa', 'cmv', 'Pães'],
  ['c_horti', 'despesa', 'cmv', 'Hortifruti'],
  ['c_frios', 'despesa', 'cmv', 'Frios e laticínios'],
  ['c_bebidas', 'despesa', 'cmv', 'Bebidas (revenda)'],
  ['c_mercearia', 'despesa', 'cmv', 'Mercearia / Insumos gerais'],
  ['c_embalagens', 'despesa', 'cmv', 'Embalagens e descartáveis'],
  ['c_gas', 'despesa', 'cmv', 'Gás / Carvão / Lenha'],
  // Pessoal
  ['c_salarios', 'despesa', 'pessoal', 'Salários'],
  ['c_freela', 'despesa', 'pessoal', 'Freelancers / Diárias'],
  ['c_vales', 'despesa', 'pessoal', 'Vales / Adiantamentos'],
  ['c_encargos', 'despesa', 'pessoal', 'Encargos (INSS / FGTS)'],
  ['c_beneficios', 'despesa', 'pessoal', 'Vale-transporte / Alimentação'],
  ['c_rescisao', 'despesa', 'pessoal', 'Férias / 13º / Rescisões'],
  ['c_comissoes', 'despesa', 'pessoal', 'Comissões / Gorjetas'],
  // Ocupação
  ['c_aluguel', 'despesa', 'ocupacao', 'Aluguel'],
  ['c_energia', 'despesa', 'ocupacao', 'Energia'],
  ['c_agua', 'despesa', 'ocupacao', 'Água'],
  ['c_internet', 'despesa', 'ocupacao', 'Internet / Telefone'],
  ['c_iptu', 'despesa', 'ocupacao', 'IPTU / Condomínio'],
  // Operacional
  ['c_manutencao', 'despesa', 'operacional', 'Manutenção e reparos'],
  ['c_limpeza', 'despesa', 'operacional', 'Limpeza e higiene'],
  ['c_mat_quadra', 'despesa', 'operacional', 'Material esportivo (bolas, redes)'],
  ['c_uniformes', 'despesa', 'operacional', 'Uniformes / EPIs'],
  ['c_transporte', 'despesa', 'operacional', 'Combustível / Motoboy / Fretes'],
  ['c_dedetizacao', 'despesa', 'operacional', 'Dedetização / Vigilância sanitária'],
  // Marketing
  ['c_ads', 'despesa', 'marketing', 'Anúncios / Tráfego pago'],
  ['c_influencer', 'despesa', 'marketing', 'Influenciadores / Parcerias'],
  ['c_grafica', 'despesa', 'marketing', 'Material gráfico / Brindes'],
  ['c_atracoes', 'despesa', 'marketing', 'Atrações / Música ao vivo'],
  // Administrativo
  ['c_contabilidade', 'despesa', 'administrativo', 'Contabilidade'],
  ['c_sistema', 'despesa', 'administrativo', 'Sistemas / Software'],
  ['c_bancarias', 'despesa', 'administrativo', 'Tarifas bancárias'],
  ['c_alvaras', 'despesa', 'administrativo', 'Alvarás e licenças'],
  ['c_juridico', 'despesa', 'administrativo', 'Jurídico / Consultorias'],
  // Financeiro
  ['c_emprestimo', 'despesa', 'financeiro', 'Parcela de empréstimo / financiamento'],
  ['c_juros', 'despesa', 'financeiro', 'Juros e multas'],
  // Investimentos
  ['c_equipamentos', 'despesa', 'investimentos', 'Equipamentos'],
  ['c_reforma', 'despesa', 'investimentos', 'Reformas / Obras'],
  ['c_moveis', 'despesa', 'investimentos', 'Móveis e utensílios'],
  // Sócios
  ['c_prolabore', 'despesa', 'socios', 'Pró-labore / Retirada dos sócios'],
  ['c_distribuicao', 'despesa', 'socios', 'Distribuição de lucros'],
  // ===== Pessoal (fora do grupo) =====
  ['p_prolabore', 'receita', 'pf_receitas', 'Pró-labore / Retirada das empresas'],
  ['p_salario', 'receita', 'pf_receitas', 'Salário / Outros rendimentos'],
  ['p_alugueis_rec', 'receita', 'pf_receitas', 'Aluguéis recebidos'],
  ['p_rend_invest', 'receita', 'pf_receitas', 'Rendimentos de investimentos'],
  ['p_rec_outras', 'receita', 'pf_receitas', 'Outras receitas pessoais'],
  ['p_aluguel_casa', 'despesa', 'pf_casa', 'Aluguel / Financiamento da casa'],
  ['p_condominio', 'despesa', 'pf_casa', 'Condomínio'],
  ['p_energia_casa', 'despesa', 'pf_casa', 'Energia (casa)'],
  ['p_agua_casa', 'despesa', 'pf_casa', 'Água (casa)'],
  ['p_internet_casa', 'despesa', 'pf_casa', 'Internet / TV / Celular'],
  ['p_diarista', 'despesa', 'pf_casa', 'Diarista / Empregada'],
  ['p_manut_casa', 'despesa', 'pf_casa', 'Manutenção da casa'],
  ['p_mercado', 'despesa', 'pf_alimentacao', 'Supermercado'],
  ['p_feira', 'despesa', 'pf_alimentacao', 'Feira / Açougue / Padaria'],
  ['p_restaurantes', 'despesa', 'pf_alimentacao', 'Restaurantes / Delivery'],
  ['p_combustivel', 'despesa', 'pf_transporte', 'Combustível'],
  ['p_carro_parcela', 'despesa', 'pf_transporte', 'Parcela do carro'],
  ['p_ipva', 'despesa', 'pf_transporte', 'IPVA / Seguro / Licenciamento'],
  ['p_manut_carro', 'despesa', 'pf_transporte', 'Manutenção do carro'],
  ['p_uber', 'despesa', 'pf_transporte', 'Uber / Táxi'],
  ['p_plano_saude', 'despesa', 'pf_saude', 'Plano de saúde'],
  ['p_farmacia', 'despesa', 'pf_saude', 'Farmácia'],
  ['p_consultas', 'despesa', 'pf_saude', 'Consultas / Exames'],
  ['p_academia', 'despesa', 'pf_saude', 'Academia / Esportes'],
  ['p_escola', 'despesa', 'pf_educacao', 'Escola / Faculdade'],
  ['p_cursos', 'despesa', 'pf_educacao', 'Cursos'],
  ['p_filhos', 'despesa', 'pf_educacao', 'Filhos (mesada, material, roupas)'],
  ['p_lazer', 'despesa', 'pf_lazer', 'Passeios / Lazer'],
  ['p_viagens', 'despesa', 'pf_lazer', 'Viagens'],
  ['p_assinaturas', 'despesa', 'pf_lazer', 'Assinaturas (streaming, apps)'],
  ['p_presentes', 'despesa', 'pf_lazer', 'Presentes'],
  ['p_cartao', 'despesa', 'pf_financeiro', 'Fatura do cartão (sem detalhar)'],
  ['p_emprestimo', 'despesa', 'pf_financeiro', 'Empréstimos / Financiamentos'],
  ['p_investimentos', 'despesa', 'pf_financeiro', 'Investimentos / Poupança'],
  ['p_impostos', 'despesa', 'pf_financeiro', 'Impostos pessoais (IR, IPTU)'],
  ['p_roupas', 'despesa', 'pf_outros', 'Roupas / Compras pessoais'],
  ['p_doacoes', 'despesa', 'pf_outros', 'Doações / Dízimo'],
  ['p_outros', 'despesa', 'pf_outros', 'Outros gastos pessoais'],
];

const FORMAS = ['PIX', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito', 'iFood / App', 'Boleto', 'Transferência'];
const FORMAS_CAIXA = [
  { k: 'dinheiro', n: 'Dinheiro', forma: 'Dinheiro' },
  { k: 'pix', n: 'PIX', forma: 'PIX' },
  { k: 'debito', n: 'Débito', forma: 'Cartão de débito' },
  { k: 'credito', n: 'Crédito', forma: 'Cartão de crédito' },
  { k: 'app', n: 'iFood / Apps', forma: 'iFood / App' },
  { k: 'outros', n: 'Outros', forma: 'Transferência' },
];
const VINCULOS = ['CLT', 'Freelancer / Diarista', 'PJ', 'Estagiário', 'Sócio'];

const VIEWS = {
  dashboard: { t: 'Painel geral', i: '📊' },
  lancamentos: { t: 'Lançamentos', i: '📒' },
  contas: { t: 'Contas a pagar / receber', i: '📅' },
  caixa: { t: 'Fechamento de caixa', i: '💵' },
  dre: { t: 'DRE & Relatórios', i: '📈' },
  funcionarios: { t: 'Funcionários', i: '👥' },
  fixas: { t: 'Contas fixas (recorrentes)', i: '🔁' },
  categorias: { t: 'Categorias', i: '🏷️' },
  empresas: { t: 'Empresas', i: '🏪' },
  config: { t: 'Backup & Ajustes', i: '⚙️' },
};

/* ---------- Estado ---------- */
let S;
function novoEstado() {
  return {
    versao: 1,
    empresas: structuredClone(DEFAULT_EMPRESAS),
    categorias: DEFAULT_CATS.map(([id, tipo, grupo, nome]) => ({ id, tipo, grupo, nome })),
    lancamentos: [],
    funcionarios: [],
    fixas: [],
    caixas: [],
    config: { taxas: { debito: 1.6, credito: 3.5, pix: 0, ifood: 23 }, alertaCmv: 38, alertaPessoal: 30, versaoDados: 2 },
    ui: {},
  };
}
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; }
  if (!S || !Array.isArray(S.lancamentos)) S = novoEstado();
  for (const k of ['empresas', 'categorias', 'lancamentos', 'funcionarios', 'fixas', 'caixas']) if (!Array.isArray(S[k])) S[k] = [];
  const versao = S.config?.versaoDados;
  S.config = Object.assign(novoEstado().config, S.config || {});
  S.config.versaoDados = versao || 1;
  migrar(S);
  S.ui = Object.assign({ view: 'dashboard', empresa: 'todas', mes: mesAtual() }, S.ui || {});
  if (!VIEWS[S.ui.view]) S.ui.view = 'dashboard';
}
/** Atualiza dados antigos para a estrutura nova. Retorna true se mudou algo. */
function migrar(st) {
  if ((st.config.versaoDados || 1) >= 2) return false;
  // v2: centro de custo "Pessoal" (fora do grupo) e categorias pessoais
  if (!st.empresas.some(e => e.tipo === 'pessoal')) st.empresas.push(structuredClone(DEFAULT_EMPRESAS.find(e => e.id === 'pessoal')));
  for (const [id, tipo, grupo, nome] of DEFAULT_CATS) {
    if (grupo.startsWith('pf_') && !st.categorias.some(c => c.id === id)) st.categorias.push({ id, tipo, grupo, nome });
  }
  st.config.versaoDados = 2;
  return true;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { if (!Nuvem.user) alert('Não foi possível salvar (armazenamento cheio?). Exporte um backup.'); }
  if (Nuvem.user) Nuvem.agendar();
}

const emp = id => S.empresas.find(e => e.id === id);
const ehPessoal = id => emp(id)?.tipo === 'pessoal';
const escopoDe = empresaId => (ehPessoal(empresaId) ? 'pessoal' : 'empresa');
const negocios = () => S.empresas.filter(e => e.tipo !== 'pessoal');
/** "todas" = só as empresas do grupo (o Pessoal fica de fora). */
const noFiltro = (empresaId, f = S.ui.empresa) => (f === 'todas' ? !ehPessoal(empresaId) : empresaId === f);
const cat = id => S.categorias.find(c => c.id === id);
const func = id => S.funcionarios.find(f => f.id === id);
const grupoDe = l => (cat(l.categoriaId)?.grupo) || (l.tipo === 'receita' ? 'outras_rec' : 'operacional');

function mkLanc(o) {
  return Object.assign({
    id: uid(), tipo: 'despesa', empresaId: '', categoriaId: '', descricao: '', valor: 0,
    data: hojeISO(), status: 'pago', forma: 'PIX', fornecedor: '', funcionarioId: '', obs: '',
  }, o, { valor: r2(o.valor) });
}

/** Lançamentos do filtro global (mês + empresa). mes '*' = todos; 'AAAA' = ano. */
function lancs({ mes = S.ui.mes, empresa = S.ui.empresa } = {}) {
  return S.lancamentos.filter(l =>
    (mes === '*' || l.data.startsWith(mes)) && noFiltro(l.empresaId, empresa));
}

function resumo(list) {
  const r = { receita: 0, despesa: 0, g: {}, cats: {} };
  TODOS_GRUPOS.forEach(g => (r.g[g.id] = 0));
  for (const l of list) {
    const g = grupoDe(l);
    if (l.tipo === 'receita') r.receita += l.valor; else r.despesa += l.valor;
    r.g[g] = (r.g[g] || 0) + l.valor;
    r.cats[l.categoriaId] = (r.cats[l.categoriaId] || 0) + l.valor;
  }
  r.resultado = r.receita - r.despesa;
  r.margem = r.receita ? r.resultado / r.receita : NaN;
  r.cmvPct = r.receita ? r.g.cmv / r.receita : NaN;
  r.pessoalPct = r.receita ? r.g.pessoal / r.receita : NaN;
  return r;
}

function dreLinhas(r) {
  const g = r.g;
  const rl = r.receita - g.deducoes;
  const lb = rl - g.cmv;
  const opex = g.pessoal + g.ocupacao + g.operacional + g.marketing + g.administrativo;
  const op = lb - opex;
  const antes = op - g.financeiro - g.investimentos;
  const fim = antes - g.socios;
  return [
    { n: 'Receita bruta', v: r.receita, t: 'sub', grupos: ['vendas', 'servicos', 'outras_rec'] },
    { n: '(−) Impostos e taxas s/ vendas', v: -g.deducoes, grupos: ['deducoes'] },
    { n: '= Receita líquida', v: rl, t: 'sub' },
    { n: '(−) CMV / Insumos', v: -g.cmv, grupos: ['cmv'] },
    { n: '= Lucro bruto', v: lb, t: 'sub' },
    { n: '(−) Funcionários / Folha', v: -g.pessoal, grupos: ['pessoal'] },
    { n: '(−) Ocupação', v: -g.ocupacao, grupos: ['ocupacao'] },
    { n: '(−) Operacional', v: -g.operacional, grupos: ['operacional'] },
    { n: '(−) Marketing', v: -g.marketing, grupos: ['marketing'] },
    { n: '(−) Administrativo', v: -g.administrativo, grupos: ['administrativo'] },
    { n: '= Resultado operacional', v: op, t: 'sub' },
    { n: '(−) Financeiro', v: -g.financeiro, grupos: ['financeiro'] },
    { n: '(−) Investimentos', v: -g.investimentos, grupos: ['investimentos'] },
    { n: '= Resultado antes das retiradas', v: antes, t: 'sub' },
    { n: '(−) Sócios / Retiradas', v: -g.socios, grupos: ['socios'] },
    { n: '= Resultado final (caixa)', v: fim, t: 'total' },
  ];
}

/* ---------- Pequenos componentes ---------- */
function chipEmp(id) {
  const e = emp(id);
  if (!e) return '<span class="chip" style="background:#eee">—</span>';
  return `<span class="chip" style="background:${e.cor}1f;color:${e.cor}"><i style="background:${e.cor}"></i>${esc(e.nome)}</span>`;
}
function badgeStatus(l) {
  if (l.status === 'pago') return `<span class="badge pago">${l.tipo === 'receita' ? 'Recebido' : 'Pago'}</span>`;
  if (l.data < hojeISO()) return '<span class="badge vencido">Vencido</span>';
  return '<span class="badge pendente">Pendente</span>';
}
const valorSinal = l => `<span class="${l.tipo === 'receita' ? 'pos' : 'neg'}">${l.tipo === 'receita' ? '+' : '−'} ${brl(l.valor)}</span>`;
const optsEmpresas = (sel, todas = false, soNegocios = false) =>
  (todas ? `<option value="todas">Todas as empresas (grupo)</option>` : '') +
  (soNegocios ? negocios() : S.empresas).map(e => `<option value="${e.id}" ${e.id === sel ? 'selected' : ''}>${esc(e.icone || '')} ${esc(e.nome)}</option>`).join('');
function optsCategorias(tipo, sel, escopo = 'empresa') {
  return GRUPOS[tipo].filter(g => !!g.pf === (escopo === 'pessoal')).map(g => {
    const cs = S.categorias.filter(c => c.tipo === tipo && c.grupo === g.id);
    if (!cs.length) return '';
    return `<optgroup label="${esc(g.nome)}">${cs.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</optgroup>`;
  }).join('');
}
const optsLista = (arr, sel) => arr.map(v => `<option ${v === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
const empFiltro = () => (S.ui.empresa === 'todas' ? null : emp(S.ui.empresa));
const deltaHtml = (atual, ant, inverso = false) => {
  if (!ant) return '';
  const d = (atual - ant) / Math.abs(ant);
  const bom = inverso ? d <= 0 : d >= 0;
  return `<span class="delta ${bom ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${pct(Math.abs(d))}</span> vs mês ant.`;
};

/* ---------- Gráficos (SVG puro) ---------- */
function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
function barChart(series) {
  const W = 640, H = 250, pl = 46, pr = 10, pt = 12, pb = 30;
  const ch = H - pt - pb;
  const max = niceMax(Math.max(1, ...series.flatMap(s => [s.receita, s.despesa])));
  const cw = (W - pl - pr) / series.length;
  const bw = Math.min(24, cw / 3.2);
  let g = '';
  for (let i = 0; i <= 4; i++) {
    const y = pt + ch * (1 - i / 4);
    g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="#eef0f3"/>`;
    g += `<text x="${pl - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#9ca3af">${kfmt(max * i / 4)}</text>`;
  }
  const pts = [];
  series.forEach((s, i) => {
    const cx = pl + cw * i + cw / 2;
    const hR = ch * s.receita / max, hD = ch * s.despesa / max;
    g += `<rect x="${cx - bw - 2}" y="${pt + ch - hR}" width="${bw}" height="${hR}" rx="4" fill="#16a34a"><title>${s.label} · Receita ${brl(s.receita)}</title></rect>`;
    g += `<rect x="${cx + 2}" y="${pt + ch - hD}" width="${bw}" height="${hD}" rx="4" fill="#ef4444"><title>${s.label} · Despesa ${brl(s.despesa)}</title></rect>`;
    g += `<text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="11" fill="${s.atual ? '#111827' : '#6b7280'}" font-weight="${s.atual ? 700 : 400}">${s.label}</text>`;
    const res = s.receita - s.despesa;
    const yr = pt + ch - ch * Math.max(0, Math.min(res, max)) / max;
    pts.push([cx, yr, res]);
  });
  g += `<polyline points="${pts.map(p => p.slice(0, 2).join(',')).join(' ')}" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linejoin="round"/>`;
  pts.forEach(([x, y, res]) => (g += `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="${res >= 0 ? '#f59e0b' : '#dc2626'}" stroke-width="2.5"><title>Resultado ${brl(res)}</title></circle>`));
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg>
    <div class="chart-legend"><span><i style="background:#16a34a"></i>Receitas</span><span><i style="background:#ef4444"></i>Despesas</span><span><i style="background:#f59e0b"></i>Resultado (abaixo de zero fica na base, em vermelho)</span></div></div>`;
}
function donut(items, centro = 'Total') {
  const tot = soma(items, i => i.valor);
  if (!tot) return '<div class="empty">Sem dados no período.</div>';
  const R = 58, C = 2 * Math.PI * R;
  let acc = 0, arcs = '';
  for (const it of items) {
    const len = C * it.valor / tot;
    arcs += `<circle r="${R}" cx="80" cy="80" fill="none" stroke="${it.cor}" stroke-width="22" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-acc}" transform="rotate(-90 80 80)"><title>${esc(it.label)}: ${brl(it.valor)} (${pct(it.valor / tot)})</title></circle>`;
    acc += len;
  }
  return `<div class="donut-wrap"><svg viewBox="0 0 160 160">${arcs}
      <text x="80" y="76" text-anchor="middle" font-size="11" fill="#6b7280">${centro}</text>
      <text x="80" y="94" text-anchor="middle" font-size="15" font-weight="700" fill="#111827">${kfmt(tot)}</text></svg>
    <ul class="legend">${items.map(i => `<li><i style="background:${i.cor}"></i><span>${esc(i.label)}</span><span>${pct(i.valor / tot)}</span></li>`).join('')}</ul></div>`;
}

/* ---------- Telas ---------- */
const VIEW = {};
const AFTER = {};

/* ===== Painel ===== */
VIEW.dashboard = () => {
  if (!S.lancamentos.length) {
    return `<div class="card welcome">
      <h2>Bem-vindo ao controle financeiro do grupo 👋</h2>
      <p>Aqui você controla receitas, despesas, funcionários, contas fixas e fechamento de caixa da <b>Rota 05</b>, <b>Rota Grill</b>, <b>Arena</b>, <b>Food</b> e do <b>QG</b> — separado por empresa ou consolidado.</p>
      <div class="btn-row" style="justify-content:center">
        <button class="btn primary" data-act="exemplo">Carregar dados de exemplo</button>
        <button class="btn" data-act="novoLanc">Começar do zero</button>
        <button class="btn" data-act="goto" data-id="caixa">Fazer um fechamento de caixa</button>
      </div>
      <p style="margin-top:18px;font-size:12px">Os dados de exemplo podem ser apagados depois em <b>Backup &amp; Ajustes</b>.</p>
    </div>`;
  }
  const mes = S.ui.mes, e = S.ui.empresa, hoje = hojeISO();
  const pf = ehPessoal(e);
  const r = resumo(lancs());
  const rAnt = resumo(lancs({ mes: addMes(mes, -1) }));
  const doFiltro = l => noFiltro(l.empresaId, e);
  const pend = S.lancamentos.filter(l => l.status === 'pendente' && doFiltro(l));
  const aPagar = pend.filter(l => l.tipo === 'despesa');
  const vencidas = aPagar.filter(l => l.data < hoje);
  const aReceber = pend.filter(l => l.tipo === 'receita');

  // Meta
  const ef = empFiltro();
  const meta = ef ? Number(ef.meta) || 0 : soma(negocios(), x => x.meta);
  let metaHtml = '';
  if (meta > 0) {
    const p = r.receita / meta;
    let proj = '';
    if (mes === mesAtual()) {
      const dia = new Date().getDate(), dim = diasNoMes(mes);
      const pr = r.receita / dia * dim;
      proj = `Projeção do mês no ritmo atual: <b>${brl(pr)}</b> (${pct(pr / meta)} da meta)`;
    }
    metaHtml = `<div class="card" style="margin-bottom:16px">
      <h3>🎯 Meta de faturamento ${ef ? '— ' + esc(ef.nome) : '— grupo'} <small>${brl(r.receita)} de ${brl(meta)}</small></h3>
      <div class="progress"><div style="width:${Math.min(100, p * 100)}%"></div></div>
      <div class="muted" style="margin-top:8px;font-size:12px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px"><span>${pct(p)} atingido · faltam ${brl(Math.max(0, meta - r.receita))}</span><span>${proj}</span></div>
    </div>`;
  }

  // Série 6 meses
  const serie = [];
  for (let i = 5; i >= 0; i--) {
    const m = addMes(mes, -i);
    const rr = resumo(lancs({ mes: m }));
    serie.push({ label: mesCurto(m), receita: rr.receita, despesa: rr.despesa, atual: i === 0 });
  }
  const donutItems = GRUPOS.despesa.filter(g => r.g[g.id] > 0).map(g => ({ label: g.nome, valor: r.g[g.id], cor: g.cor }));

  // Comparativo das empresas
  const comp = negocios().map(x => ({ e: x, r: resumo(lancs({ empresa: x.id })) }));
  const maxRec = Math.max(1, ...comp.map(c => c.r.receita));
  const compRows = comp.map(({ e: x, r: rr }) => `
    <tr class="click" data-act="filtrarEmp" data-id="${x.id}" title="Ver só ${esc(x.nome)}">
      <td>${chipEmp(x.id)}<div class="hbar" style="width:120px"><div style="width:${rr.receita / maxRec * 100}%;background:${x.cor}"></div></div></td>
      <td class="num">${brl(rr.receita)}</td>
      <td class="num">${brl(rr.despesa)}</td>
      <td class="num ${rr.resultado >= 0 ? 'pos' : 'neg'}"><b>${brl(rr.resultado)}</b></td>
      <td class="num">${pct(rr.margem)}</td>
      <td class="num">${pct(rr.cmvPct)}</td>
      <td class="num">${pct(rr.pessoalPct)}</td>
      <td class="num">${x.meta ? pct(rr.receita / x.meta) : '—'}</td>
    </tr>`).join('');
  const tot = resumo(lancs({ empresa: 'todas' }));

  // Top categorias de despesa
  const topCats = Object.entries(r.cats)
    .filter(([id]) => cat(id)?.tipo === 'despesa')
    .sort((a, b) => b[1] - a[1]).slice(0, 7);
  const maxCat = topCats[0]?.[1] || 1;

  // Alertas
  const alertas = [];
  if (vencidas.length) alertas.push(['bad', '⏰', `<b>${vencidas.length} conta(s) vencida(s)</b> somando ${brl(soma(vencidas, l => l.valor))}. <a data-act="goto" data-id="contas"><u>Ver contas</u></a>`]);
  const em7 = addDias(hoje, 7);
  const prox = aPagar.filter(l => l.data >= hoje && l.data <= em7);
  if (prox.length) alertas.push(['warn', '📅', `${prox.length} conta(s) vencem nos próximos 7 dias: ${brl(soma(prox, l => l.valor))}.`]);
  for (const { e: x, r: rr } of comp) {
    if (!rr.receita) continue;
    if (rr.cmvPct * 100 > S.config.alertaCmv) alertas.push(['warn', '🥩', `<b>${esc(x.nome)}</b>: CMV em ${pct(rr.cmvPct)} do faturamento (alerta acima de ${S.config.alertaCmv}%).`]);
    if (rr.pessoalPct * 100 > S.config.alertaPessoal) alertas.push(['warn', '👥', `<b>${esc(x.nome)}</b>: folha em ${pct(rr.pessoalPct)} do faturamento (alerta acima de ${S.config.alertaPessoal}%).`]);
    if (rr.resultado < 0) alertas.push(['bad', '📉', `<b>${esc(x.nome)}</b> está com resultado negativo no mês: ${brl(rr.resultado)}.`]);
  }
  if (!alertas.length) alertas.push(['ok', '✅', 'Tudo em ordem por aqui. Nenhum alerta no período.']);

  const proxList = aPagar.slice().sort((a, b) => a.data.localeCompare(b.data)).slice(0, 7);

  return `
  <div class="grid kpis">
    <div class="card kpi" style="--k:#16a34a"><div class="label">${pf ? 'Receitas' : 'Faturamento'}</div><div class="value">${brl(r.receita)}</div><div class="sub">${deltaHtml(r.receita, rAnt.receita)}</div></div>
    <div class="card kpi" style="--k:#ef4444"><div class="label">Despesas</div><div class="value">${brl(r.despesa)}</div><div class="sub">${deltaHtml(r.despesa, rAnt.despesa, true)}</div></div>
    <div class="card kpi" style="--k:${r.resultado >= 0 ? '#f59e0b' : '#dc2626'}"><div class="label">${pf ? 'Saldo do mês' : 'Resultado'}</div><div class="value ${r.resultado >= 0 ? '' : 'neg'}">${brl(r.resultado)}</div><div class="sub">Margem ${pct(r.margem)}</div></div>
    ${pf
      ? `<div class="card kpi" style="--k:#8b5cf6"><div class="label">Gastos / receitas</div><div class="value">${pct(r.receita ? r.despesa / r.receita : NaN)}</div><div class="sub">quanto da renda foi gasto</div></div>`
      : `<div class="card kpi" style="--k:#8b5cf6"><div class="label">CMV · Folha</div><div class="value">${pct(r.cmvPct)} · ${pct(r.pessoalPct)}</div><div class="sub">do faturamento</div></div>`}
    <div class="card kpi" style="--k:#dc2626"><div class="label">A pagar (aberto)</div><div class="value">${brl(soma(aPagar, l => l.valor))}</div><div class="sub">${vencidas.length ? `<span class="neg">${vencidas.length} vencida(s)</span>` : 'nenhuma vencida'}</div></div>
    <div class="card kpi" style="--k:#0d9488"><div class="label">A receber (aberto)</div><div class="value">${brl(soma(aReceber, l => l.valor))}</div><div class="sub">${aReceber.length} lançamento(s)</div></div>
  </div>
  ${metaHtml}
  <div class="grid cols-2">
    <div class="card"><h3>Evolução — últimos 6 meses <small>${ef ? esc(ef.nome) : 'Grupo consolidado'}</small></h3>${barChart(serie)}</div>
    <div class="card"><h3>Para onde vai o dinheiro <small>${nomeMes(mes)}</small></h3>${donut(donutItems, 'Despesas')}</div>
  </div>
  <div class="grid cols-2">
    <div class="card"><h3>Comparativo das empresas <small>${nomeMes(mes)} · clique para filtrar</small></h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Empresa</th><th class="num">Faturamento</th><th class="num">Despesas</th><th class="num">Resultado</th><th class="num">Margem</th><th class="num">CMV</th><th class="num">Folha</th><th class="num">Meta</th></tr></thead>
        <tbody>${compRows}</tbody>
        <tfoot><tr><td>Grupo</td><td class="num">${brl(tot.receita)}</td><td class="num">${brl(tot.despesa)}</td><td class="num ${tot.resultado >= 0 ? 'pos' : 'neg'}">${brl(tot.resultado)}</td><td class="num">${pct(tot.margem)}</td><td class="num">${pct(tot.cmvPct)}</td><td class="num">${pct(tot.pessoalPct)}</td><td></td></tr></tfoot>
      </table></div>
    </div>
    <div class="card"><h3>Alertas</h3>${alertas.map(([t, i, m]) => `<div class="alert ${t}"><span>${i}</span><div>${m}</div></div>`).join('')}</div>
  </div>
  <div class="grid cols-2e">
    <div class="card"><h3>Maiores despesas por categoria <small>${nomeMes(mes)}</small></h3>
      ${topCats.length ? topCats.map(([id, v]) => {
        const c = cat(id); const gi = grupoInfo(c?.grupo);
        return `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:13px"><span>${esc(c?.nome || 'Sem categoria')} <small class="muted">· ${esc(gi.nome)}</small></span><b>${brl(v)}</b></div><div class="hbar"><div style="width:${v / maxCat * 100}%;background:${gi.cor}"></div></div></div>`;
      }).join('') : '<div class="empty">Sem despesas no período.</div>'}
    </div>
    <div class="card"><h3>Próximos pagamentos <a class="btn sm" data-act="goto" data-id="contas">Ver todos</a></h3>
      ${proxList.length ? `<div class="table-wrap"><table><tbody>${proxList.map(l => `
        <tr><td>${fmtData(l.data)}<br>${badgeStatus(l)}</td><td class="wrap">${esc(l.descricao)}<br>${chipEmp(l.empresaId)}</td><td class="num"><b>${brl(l.valor)}</b></td>
        <td class="acts"><button class="btn sm ok" data-act="pagar" data-id="${l.id}">✓ Pagar</button></td></tr>`).join('')}</tbody></table></div>`
        : '<div class="empty">Nenhuma conta em aberto 🎉</div>'}
    </div>
  </div>`;
};
function addDias(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

/* ===== Lançamentos ===== */
VIEW.lancamentos = () => {
  const f = (S.ui.fl ||= { busca: '', tipo: '', grupo: '', status: '', periodo: 'mes' });
  return `<div class="card">
    <div class="filters-bar">
      <input id="flBusca" placeholder="🔎 Buscar descrição, fornecedor, categoria..." value="${esc(f.busca)}" style="flex:1;min-width:220px">
      <select id="flTipo"><option value="">Receitas e despesas</option><option value="receita">Só receitas</option><option value="despesa">Só despesas</option></select>
      <select id="flGrupo"><option value="">Todos os grupos</option>
        <optgroup label="Receitas">${GRUPOS.receita.map(g => `<option value="${g.id}">${g.nome}</option>`).join('')}</optgroup>
        <optgroup label="Despesas">${GRUPOS.despesa.map(g => `<option value="${g.id}">${g.nome}</option>`).join('')}</optgroup></select>
      <select id="flStatus"><option value="">Qualquer status</option><option value="pago">Pago / recebido</option><option value="pendente">Pendente</option><option value="vencido">Vencido</option></select>
      <select id="flPeriodo"><option value="mes">Mês selecionado</option><option value="todos">Todos os períodos</option></select>
      <button class="btn" data-act="exportCSV">⬇ Exportar CSV</button>
    </div>
    <div id="tabLanc"></div>
  </div>`;
};
AFTER.lancamentos = () => {
  const f = S.ui.fl;
  const map = { flBusca: 'busca', flTipo: 'tipo', flGrupo: 'grupo', flStatus: 'status', flPeriodo: 'periodo' };
  for (const [id, k] of Object.entries(map)) {
    const el = $('#' + id);
    el.value = f[k];
    el.addEventListener('input', () => { f[k] = el.value; save(); renderTabLanc(); });
  }
  renderTabLanc();
};
function filtrarLanc() {
  const f = S.ui.fl || {};
  const hoje = hojeISO();
  const q = (f.busca || '').toLowerCase().trim();
  return lancs({ mes: f.periodo === 'todos' ? '*' : S.ui.mes })
    .filter(l => !f.tipo || l.tipo === f.tipo)
    .filter(l => !f.grupo || grupoDe(l) === f.grupo)
    .filter(l => !f.status || (f.status === 'vencido' ? l.status === 'pendente' && l.data < hoje : l.status === f.status))
    .filter(l => !q || [l.descricao, l.fornecedor, l.obs, l.forma, cat(l.categoriaId)?.nome, emp(l.empresaId)?.nome, func(l.funcionarioId)?.nome]
      .some(s => (s || '').toLowerCase().includes(q)))
    .sort((a, b) => b.data.localeCompare(a.data) || (a.tipo === b.tipo ? 0 : a.tipo === 'receita' ? -1 : 1));
}
function renderTabLanc() {
  const L = filtrarLanc();
  const rec = soma(L.filter(l => l.tipo === 'receita'), l => l.valor);
  const des = soma(L.filter(l => l.tipo === 'despesa'), l => l.valor);
  const LIM = 400;
  const rows = L.slice(0, LIM).map(l => {
    const fu = func(l.funcionarioId);
    const extra = [l.fornecedor, fu ? '👤 ' + fu.nome : '', l.rateioId ? '⚖️ rateio' : '', l.caixaId ? '💵 caixa' : '', l.fixaId ? '🔁 fixa' : ''].filter(Boolean).map(esc).join(' · ');
    return `<tr>
      <td>${fmtData(l.data)}</td>
      <td>${chipEmp(l.empresaId)}</td>
      <td class="wrap"><div>${esc(l.descricao) || '<span class="muted">(sem descrição)</span>'}</div>${extra ? `<small class="muted">${extra}</small>` : ''}</td>
      <td>${esc(cat(l.categoriaId)?.nome || '—')}<br><small class="muted">${esc(grupoInfo(grupoDe(l)).nome)}</small></td>
      <td>${esc(l.forma)}</td>
      <td>${badgeStatus(l)}</td>
      <td class="num"><b>${valorSinal(l)}</b></td>
      <td class="acts">
        ${l.status === 'pendente' ? `<button class="btn sm ok" data-act="pagar" data-id="${l.id}" title="Marcar como pago">✓</button>` : ''}
        <button class="btn sm" data-act="editLanc" data-id="${l.id}" title="Editar">✏️</button>
        <button class="btn sm danger" data-act="delLanc" data-id="${l.id}" title="Excluir">🗑</button>
      </td></tr>`;
  }).join('');
  $('#tabLanc').innerHTML = L.length ? `
    <div class="grid kpis" style="margin-bottom:12px">
      <div class="card kpi" style="--k:#16a34a;padding:12px"><div class="label">Receitas</div><div class="value pos" style="font-size:18px">${brl(rec)}</div></div>
      <div class="card kpi" style="--k:#ef4444;padding:12px"><div class="label">Despesas</div><div class="value neg" style="font-size:18px">${brl(des)}</div></div>
      <div class="card kpi" style="padding:12px"><div class="label">Saldo</div><div class="value ${rec - des >= 0 ? 'pos' : 'neg'}" style="font-size:18px">${brl(rec - des)}</div></div>
      <div class="card kpi" style="--k:#94a3b8;padding:12px"><div class="label">Lançamentos</div><div class="value" style="font-size:18px">${L.length}</div></div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Data</th><th>Empresa</th><th>Descrição</th><th>Categoria</th><th>Forma</th><th>Status</th><th class="num">Valor</th><th></th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    ${L.length > LIM ? `<p class="muted" style="text-align:center">Mostrando ${LIM} de ${L.length}. Use os filtros para refinar.</p>` : ''}`
    : `<div class="empty">Nenhum lançamento encontrado.<br><br><button class="btn primary" data-act="novoLanc">+ Novo lançamento</button></div>`;
}

/* ===== Contas a pagar / receber ===== */
VIEW.contas = () => {
  const tab = S.ui.contasTab || 'despesa';
  const hoje = hojeISO(), em7 = addDias(hoje, 7);
  const e = S.ui.empresa;
  const pend = S.lancamentos.filter(l => l.status === 'pendente' && l.tipo === tab && noFiltro(l.empresaId, e))
    .sort((a, b) => a.data.localeCompare(b.data));
  const blocos = [
    ['⏰ Vencidas', pend.filter(l => l.data < hoje), 'bad'],
    ['📅 Hoje e próximos 7 dias', pend.filter(l => l.data >= hoje && l.data <= em7), 'warn'],
    ['🗓️ Mais adiante', pend.filter(l => l.data > em7), ''],
  ];
  const verbo = tab === 'despesa' ? 'Pagar' : 'Receber';
  const pagosMes = lancs().filter(l => l.status === 'pago' && l.tipo === tab);
  return `
  <div class="tabs">
    <button class="${tab === 'despesa' ? 'on' : ''}" data-act="contasTab" data-id="despesa">A pagar</button>
    <button class="${tab === 'receita' ? 'on' : ''}" data-act="contasTab" data-id="receita">A receber</button>
  </div>
  <div class="grid kpis">
    ${blocos.map(([t, l, c]) => `<div class="card kpi" style="--k:${c === 'bad' ? '#dc2626' : c === 'warn' ? '#f59e0b' : '#94a3b8'}"><div class="label">${t}</div><div class="value">${brl(soma(l, x => x.valor))}</div><div class="sub">${l.length} conta(s)</div></div>`).join('')}
    <div class="card kpi" style="--k:#16a34a"><div class="label">${tab === 'despesa' ? 'Pago' : 'Recebido'} em ${nomeMes(S.ui.mes)}</div><div class="value">${brl(soma(pagosMes, x => x.valor))}</div><div class="sub">${pagosMes.length} lançamento(s)</div></div>
  </div>
  ${blocos.map(([t, l]) => `
    <div class="card" style="margin-bottom:16px"><h3>${t} <small>${l.length} · ${brl(soma(l, x => x.valor))}</small></h3>
    ${l.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Vencimento</th><th>Empresa</th><th>Descrição</th><th>Categoria</th><th class="num">Valor</th><th></th></tr></thead>
      <tbody>${l.map(x => `<tr>
        <td>${fmtData(x.data)} ${badgeStatus(x)}</td><td>${chipEmp(x.empresaId)}</td>
        <td class="wrap">${esc(x.descricao)}${x.fornecedor ? `<br><small class="muted">${esc(x.fornecedor)}</small>` : ''}</td>
        <td>${esc(cat(x.categoriaId)?.nome || '—')}</td><td class="num"><b>${brl(x.valor)}</b></td>
        <td class="acts"><button class="btn sm ok" data-act="pagar" data-id="${x.id}">✓ ${verbo}</button>
          <button class="btn sm" data-act="editLanc" data-id="${x.id}">✏️</button>
          <button class="btn sm danger" data-act="delLanc" data-id="${x.id}">🗑</button></td></tr>`).join('')}</tbody>
    </table></div>` : '<div class="empty">Nada aqui.</div>'}</div>`).join('')}`;
};

/* ===== Fechamento de caixa ===== */
VIEW.caixa = () => {
  const e = S.ui.empresa;
  const empSel = e !== 'todas' && !ehPessoal(e) ? e : (negocios().find(x => x.id !== 'qg') || negocios()[0])?.id;
  const defCat = empSel === 'arena' ? 'c_bebidas_rec' : 'c_salao';
  const cxs = S.caixas.filter(c => c.data.startsWith(S.ui.mes) && noFiltro(c.empresaId, e))
    .sort((a, b) => b.data.localeCompare(a.data) || a.empresaId.localeCompare(b.empresaId));
  const totMes = soma(cxs, c => c.total);
  const dias = new Set(cxs.map(c => c.data)).size;
  const porDia = {};
  cxs.forEach(c => (porDia[c.data] = (porDia[c.data] || 0) + c.total));
  const melhor = Object.entries(porDia).sort((a, b) => b[1] - a[1])[0];
  const pedidos = soma(cxs, c => c.pedidos);
  const porForma = FORMAS_CAIXA.map(f => ({ label: f.n, valor: soma(cxs, c => c.valores[f.k]), cor: { dinheiro: '#16a34a', pix: '#0d9488', debito: '#3b82f6', credito: '#8b5cf6', app: '#ef4444', outros: '#94a3b8' }[f.k] })).filter(x => x.valor > 0);
  return `
  <div class="grid cols-2">
    <div class="card"><h3>💵 Novo fechamento de caixa</h3>
      <form id="fCaixa">
        <div class="form-grid g3">
          <label class="f">Empresa<select name="empresaId">${optsEmpresas(empSel, false, true)}</select></label>
          <label class="f">Data<input type="date" name="data" value="${S.ui.mes === mesAtual() ? hojeISO() : S.ui.mes + '-01'}" required></label>
          <label class="f">Categoria das vendas<select name="categoriaId">${optsCategorias('receita', defCat)}</select></label>
          ${FORMAS_CAIXA.map(f => `<label class="f">${f.n} (R$)<input type="number" step="0.01" min="0" name="v_${f.k}" placeholder="0,00"></label>`).join('')}
          <label class="f">Nº de pedidos / comandas<input type="number" min="0" name="pedidos" placeholder="opcional"></label>
          <label class="f full">Observação<input name="obs" placeholder="Ex.: dia de jogo, chuva, evento..."></label>
          <label class="chk full"><input type="checkbox" name="taxas" checked> Lançar automaticamente as taxas de cartão (débito ${S.config.taxas.debito}% · crédito ${S.config.taxas.credito}%) e comissão de app (${S.config.taxas.ifood}%)</label>
        </div>
        <div class="foot" style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;flex-wrap:wrap;gap:10px">
          <div>Total do caixa: <b id="cxTotal" style="font-size:20px">R$ 0,00</b> <span id="cxTicket" class="muted"></span></div>
          <button class="btn primary" type="submit">Salvar fechamento</button>
        </div>
        <p class="muted" style="font-size:12px;margin:10px 0 0">Cada forma de pagamento vira um lançamento de receita (iFood/Apps vai para a categoria “iFood / Apps de delivery”).</p>
      </form>
    </div>
    <div class="card"><h3>Resumo de ${nomeMes(S.ui.mes)}</h3>
      <div class="stat-row"><span>Total em caixa</span><b>${brl(totMes)}</b></div>
      <div class="stat-row"><span>Dias com fechamento</span><b>${dias}</b></div>
      <div class="stat-row"><span>Média por dia</span><b>${brl(dias ? totMes / dias : 0)}</b></div>
      <div class="stat-row"><span>Melhor dia</span><b>${melhor ? `${fmtData(melhor[0])} · ${brl(melhor[1])}` : '—'}</b></div>
      <div class="stat-row"><span>Ticket médio</span><b>${pedidos ? brl(totMes / pedidos) : '—'}</b></div>
      <div style="margin-top:14px">${donut(porForma, 'Formas')}</div>
    </div>
  </div>
  <div class="card"><h3>Histórico de fechamentos <small>${nomeMes(S.ui.mes)}</small></h3>
    ${cxs.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Data</th><th>Empresa</th>${FORMAS_CAIXA.map(f => `<th class="num">${f.n}</th>`).join('')}<th class="num">Total</th><th class="num">Pedidos</th><th class="num">Ticket</th><th></th></tr></thead>
      <tbody>${cxs.map(c => `<tr><td>${fmtData(c.data)}</td><td>${chipEmp(c.empresaId)}</td>
        ${FORMAS_CAIXA.map(f => `<td class="num">${c.valores[f.k] ? brl(c.valores[f.k]) : '<span class="muted">—</span>'}</td>`).join('')}
        <td class="num"><b>${brl(c.total)}</b></td><td class="num">${c.pedidos || '—'}</td><td class="num">${c.pedidos ? brl(c.total / c.pedidos) : '—'}</td>
        <td class="acts"><button class="btn sm danger" data-act="delCaixa" data-id="${c.id}" title="Excluir fechamento e seus lançamentos">🗑</button></td></tr>`).join('')}</tbody>
    </table></div>` : '<div class="empty">Nenhum fechamento neste mês.</div>'}
  </div>`;
};
AFTER.caixa = () => {
  const fm = $('#fCaixa');
  const atualiza = () => {
    const t = soma(FORMAS_CAIXA, f => fm['v_' + f.k].value);
    $('#cxTotal').textContent = brl(t);
    const p = Number(fm.pedidos.value);
    $('#cxTicket').textContent = p ? `· ticket médio ${brl(t / p)}` : '';
  };
  fm.addEventListener('input', atualiza);
  fm.empresaId.addEventListener('change', () => { fm.categoriaId.value = fm.empresaId.value === 'arena' ? 'c_bebidas_rec' : 'c_salao'; });
  fm.addEventListener('submit', ev => {
    ev.preventDefault();
    const valores = {};
    FORMAS_CAIXA.forEach(f => (valores[f.k] = r2(fm['v_' + f.k].value)));
    if (!soma(Object.values(valores))) return toast('Informe ao menos um valor.');
    const dados = { empresaId: fm.empresaId.value, data: fm.data.value, valores, pedidos: fm.pedidos.value, categoriaId: fm.categoriaId.value, obs: fm.obs.value };
    if (S.caixas.some(c => c.empresaId === dados.empresaId && c.data === dados.data) &&
      !confirm(`Já existe um fechamento de ${emp(dados.empresaId).nome} em ${fmtData(dados.data)}. Lançar outro mesmo assim?`)) return;
    const cx = registrarCaixa(S, dados, fm.taxas.checked);
    save(); render();
    toast(`Caixa de ${emp(cx.empresaId).nome} salvo: ${brl(cx.total)}`);
  });
};
function registrarCaixa(st, { empresaId, data, valores, pedidos, categoriaId, obs }, comTaxas) {
  const cx = { id: uid(), empresaId, data, valores, pedidos: Number(pedidos) || 0, obs: obs || '', total: 0 };
  const catApp = st.categorias.some(c => c.id === 'c_ifood') ? 'c_ifood' : categoriaId;
  for (const f of FORMAS_CAIXA) {
    const v = Number(valores[f.k]) || 0;
    if (v <= 0) continue;
    cx.total += v;
    st.lancamentos.push(mkLanc({
      tipo: 'receita', empresaId, categoriaId: f.k === 'app' ? catApp : categoriaId,
      descricao: `Caixa ${fmtData(data)} – ${f.n}`, valor: v, data, status: 'pago', forma: f.forma, caixaId: cx.id, obs,
    }));
  }
  if (comTaxas) {
    const t = st.config.taxas;
    const tc = (valores.debito || 0) * t.debito / 100 + (valores.credito || 0) * t.credito / 100 + (valores.pix || 0) * t.pix / 100;
    if (tc > 0.009) st.lancamentos.push(mkLanc({ tipo: 'despesa', empresaId, categoriaId: 'c_taxa_cartao', descricao: `Taxas de cartão – caixa ${fmtData(data)}`, valor: tc, data, forma: 'Cartão de débito', caixaId: cx.id }));
    const ta = (valores.app || 0) * t.ifood / 100;
    if (ta > 0.009) st.lancamentos.push(mkLanc({ tipo: 'despesa', empresaId, categoriaId: 'c_comissao_app', descricao: `Comissão apps – caixa ${fmtData(data)}`, valor: ta, data, forma: 'iFood / App', caixaId: cx.id }));
  }
  cx.total = r2(cx.total);
  st.caixas.push(cx);
  return cx;
}

/* ===== DRE & Relatórios ===== */
VIEW.dre = () => {
  const per = S.ui.drePer || 'mes';
  const chave = per === 'ano' ? S.ui.mes.slice(0, 4) : S.ui.mes;
  const titulo = per === 'ano' ? `Acumulado de ${chave}` : nomeMes(S.ui.mes);
  const cols = [...negocios().map(e => ({ nome: e.nome, cor: e.cor, r: resumo(lancs({ mes: chave, empresa: e.id })) })),
    { nome: 'Consolidado', cor: '#111827', r: resumo(lancs({ mes: chave, empresa: 'todas' })), total: true }];
  const linhas = cols.map(c => dreLinhas(c.r));
  let body = '';
  linhas[0].forEach((ln, i) => {
    body += `<tr class="${ln.t || ''}"><td>${ln.n}</td>${cols.map((c, j) => {
      const v = linhas[j][i].v;
      const base = c.r.receita;
      return `<td class="num ${v < 0 ? 'neg' : ''}" ${c.total ? 'style="background:#fafafa"' : ''}>${brl(v)}${base && i > 0 ? `<span class="pct">${pct(Math.abs(v) / base)}</span>` : ''}</td>`;
    }).join('')}</tr>`;
    // Detalhe por categoria
    if (ln.grupos && S.ui.dreDet !== false) {
      const catIds = S.categorias.filter(c => ln.grupos.includes(c.grupo)).map(c => c.id)
        .filter(id => cols.some(c => c.r.cats[id]));
      for (const id of catIds) {
        body += `<tr class="cat"><td>${esc(cat(id).nome)}</td>${cols.map(c => `<td class="num">${c.r.cats[id] ? brl(c.r.cats[id]) : '—'}</td>`).join('')}</tr>`;
      }
    }
  });

  // Evolução mensal do ano (filtro de empresa)
  const ano = S.ui.mes.slice(0, 4);
  const mesesAno = Array.from({ length: 12 }, (_, i) => `${ano}-${pad(i + 1)}`);
  const evo = mesesAno.map(m => ({ m, r: resumo(lancs({ mes: m })) }));
  const totAno = resumo(lancs({ mes: ano }));
  const ef = empFiltro();

  return `
  <div class="btn-row" style="margin-bottom:14px;justify-content:space-between">
    <div class="tabs" style="margin:0">
      <button class="${per === 'mes' ? 'on' : ''}" data-act="drePer" data-id="mes">Mês</button>
      <button class="${per === 'ano' ? 'on' : ''}" data-act="drePer" data-id="ano">Ano (acumulado)</button>
    </div>
    <div class="btn-row">
      <label class="chk"><input type="checkbox" id="dreDet" ${S.ui.dreDet !== false ? 'checked' : ''}> Detalhar categorias</label>
      <button class="btn" onclick="window.print()">🖨 Imprimir</button>
    </div>
  </div>
  <div class="card" style="margin-bottom:16px"><h3>DRE gerencial por empresa <small>${titulo} · % sobre o faturamento de cada empresa</small></h3>
    <div class="table-wrap"><table class="dre">
      <thead><tr><th>Linha</th>${cols.map(c => `<th class="num" style="color:${c.cor}">${esc(c.nome)}</th>`).join('')}</tr></thead>
      <tbody>${body}</tbody></table></div>
    <p class="muted" style="font-size:12px;margin:10px 0 0">Regime de competência: considera a data do lançamento (pago ou pendente). O QG normalmente só tem despesas — use o <b>rateio</b> ao lançar para dividir custos comuns entre as lojas.</p>
  </div>
  <div class="card"><h3>Evolução mês a mês — ${ano} <small>${ef ? esc(ef.nome) : 'Grupo consolidado'}</small></h3>
    <div class="table-wrap"><table>
      <thead><tr><th>Mês</th><th class="num">Faturamento</th><th class="num">CMV</th><th class="num">Pessoal</th><th class="num">Despesas totais</th><th class="num">Resultado</th><th class="num">Margem</th></tr></thead>
      <tbody>${evo.map(({ m, r }) => `<tr ${m === S.ui.mes ? 'style="background:#fff7e6"' : ''}><td>${MESES[+m.slice(5) - 1]}</td>
        <td class="num">${brl(r.receita)}</td><td class="num">${brl(r.g.cmv)} <small class="muted">${pct(r.cmvPct)}</small></td>
        <td class="num">${brl(r.g.pessoal)} <small class="muted">${pct(r.pessoalPct)}</small></td>
        <td class="num">${brl(r.despesa)}</td><td class="num ${r.resultado >= 0 ? 'pos' : 'neg'}"><b>${brl(r.resultado)}</b></td><td class="num">${pct(r.margem)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total ${ano}</td><td class="num">${brl(totAno.receita)}</td><td class="num">${brl(totAno.g.cmv)}</td><td class="num">${brl(totAno.g.pessoal)}</td><td class="num">${brl(totAno.despesa)}</td><td class="num ${totAno.resultado >= 0 ? 'pos' : 'neg'}">${brl(totAno.resultado)}</td><td class="num">${pct(totAno.margem)}</td></tr></tfoot>
    </table></div>
  </div>`;
};
AFTER.dre = () => {
  $('#dreDet').addEventListener('change', ev => { S.ui.dreDet = ev.target.checked; save(); render(); });
};

/* ===== Funcionários ===== */
VIEW.funcionarios = () => {
  const e = S.ui.empresa;
  const verInat = S.ui.verInativos;
  const lista = S.funcionarios.filter(f => noFiltro(f.empresaId, e) && (verInat || f.ativo))
    .sort((a, b) => a.empresaId.localeCompare(b.empresaId) || a.nome.localeCompare(b.nome));
  const pagoMes = id => soma(S.lancamentos.filter(l => l.data.startsWith(S.ui.mes) && l.funcionarioId === id && l.tipo === 'despesa'), l => l.valor);
  const empsVis = S.empresas.filter(x => noFiltro(x.id, e));
  const cards = empsVis.map(x => {
    const fs = S.funcionarios.filter(f => f.empresaId === x.id && f.ativo);
    const folhaFixa = soma(fs, f => f.salario);
    const pessoalMes = resumo(lancs({ empresa: x.id })).g.pessoal;
    return `<div class="card emp-card" style="--c:${x.cor}"><div class="head"><div class="ico">${x.icone || '🏪'}</div><div><strong>${esc(x.nome)}</strong><small class="muted">${fs.length} ativo(s)</small></div></div>
      <div class="stat-row"><span>Folha fixa (salários)</span><b>${brl(folhaFixa)}</b></div>
      <div class="stat-row"><span>Gasto com pessoal no mês</span><b>${brl(pessoalMes)}</b></div></div>`;
  }).join('');
  return `
  <div class="emp-cards" style="margin-bottom:16px">${cards}</div>
  <div class="card"><h3>Equipe <span class="btn-row"><label class="chk"><input type="checkbox" id="verInat" ${verInat ? 'checked' : ''}> Mostrar inativos</label><button class="btn primary sm" data-act="novoFunc">+ Funcionário</button></span></h3>
    ${lista.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Nome</th><th>Empresa</th><th>Cargo</th><th>Vínculo</th><th class="num">Salário</th><th class="num">Diária</th><th class="num">Pago em ${MESES[+S.ui.mes.slice(5) - 1].slice(0, 3)}</th><th></th></tr></thead>
      <tbody>${lista.map(f => `<tr ${f.ativo ? '' : 'style="opacity:.55"'}>
        <td><b>${esc(f.nome)}</b>${f.ativo ? '' : ' <span class="badge vencido">inativo</span>'}${f.pix ? `<br><small class="muted">PIX: ${esc(f.pix)}</small>` : ''}</td>
        <td>${chipEmp(f.empresaId)}</td><td>${esc(f.cargo)}</td><td>${esc(f.vinculo)}</td>
        <td class="num">${f.salario ? brl(f.salario) : '—'}</td><td class="num">${f.diaria ? brl(f.diaria) : '—'}</td>
        <td class="num"><b>${brl(pagoMes(f.id))}</b></td>
        <td class="acts">
          <button class="btn sm ok" data-act="pagarFunc" data-id="${f.id}">💸 Pagar</button>
          <button class="btn sm" data-act="valeFunc" data-id="${f.id}">Vale</button>
          <button class="btn sm" data-act="extratoFunc" data-id="${f.id}" title="Extrato">📄</button>
          <button class="btn sm" data-act="editFunc" data-id="${f.id}" title="Editar">✏️</button>
        </td></tr>`).join('')}</tbody></table></div>`
      : '<div class="empty">Nenhum funcionário cadastrado.<br><br><button class="btn primary" data-act="novoFunc">+ Cadastrar funcionário</button></div>'}
  </div>`;
};
AFTER.funcionarios = () => {
  $('#verInat').addEventListener('change', ev => { S.ui.verInativos = ev.target.checked; save(); render(); });
};
function abrirFuncionario(id) {
  const f = id ? func(id) : { nome: '', empresaId: S.ui.empresa !== 'todas' ? S.ui.empresa : S.empresas[0].id, cargo: '', vinculo: 'CLT', salario: '', diaria: '', pix: '', telefone: '', admissao: hojeISO(), ativo: true, obs: '' };
  openModal(`<h2>${id ? 'Editar' : 'Novo'} funcionário <button class="x" data-act="fechar">×</button></h2>
    <form id="fFunc"><div class="form-grid">
      <label class="f full">Nome<input name="nome" value="${esc(f.nome)}" required></label>
      <label class="f">Empresa<select name="empresaId">${optsEmpresas(f.empresaId)}</select></label>
      <label class="f">Cargo / função<input name="cargo" value="${esc(f.cargo)}" placeholder="Chapeiro, garçom, bartender..."></label>
      <label class="f">Vínculo<select name="vinculo">${optsLista(VINCULOS, f.vinculo)}</select></label>
      <label class="f">Admissão<input type="date" name="admissao" value="${esc(f.admissao)}"></label>
      <label class="f">Salário mensal (R$)<input type="number" step="0.01" min="0" name="salario" value="${f.salario || ''}"></label>
      <label class="f">Valor da diária (R$)<input type="number" step="0.01" min="0" name="diaria" value="${f.diaria || ''}"></label>
      <label class="f">Chave PIX<input name="pix" value="${esc(f.pix)}"></label>
      <label class="f">Telefone<input name="telefone" value="${esc(f.telefone)}"></label>
      <label class="f full">Observações<textarea name="obs">${esc(f.obs)}</textarea></label>
      <label class="chk full"><input type="checkbox" name="ativo" ${f.ativo ? 'checked' : ''}> Ativo</label>
    </div>
    <div class="foot">${id ? `<button type="button" class="btn danger" data-act="delFunc" data-id="${id}" style="margin-right:auto">Excluir</button>` : ''}
      <button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">Salvar</button></div></form>`);
  $('#fFunc').addEventListener('submit', ev => {
    ev.preventDefault();
    const fm = ev.target;
    const dados = {
      nome: fm.nome.value.trim(), empresaId: fm.empresaId.value, cargo: fm.cargo.value.trim(), vinculo: fm.vinculo.value,
      admissao: fm.admissao.value, salario: r2(fm.salario.value), diaria: r2(fm.diaria.value), pix: fm.pix.value.trim(),
      telefone: fm.telefone.value.trim(), obs: fm.obs.value, ativo: fm.ativo.checked,
    };
    if (id) Object.assign(func(id), dados); else S.funcionarios.push({ id: uid(), ...dados });
    save(); closeModal(); render(); toast('Funcionário salvo');
  });
}
function extratoFuncionario(id) {
  const f = func(id);
  const L = S.lancamentos.filter(l => l.funcionarioId === id).sort((a, b) => b.data.localeCompare(a.data));
  const porMes = {};
  L.forEach(l => (porMes[l.data.slice(0, 7)] = (porMes[l.data.slice(0, 7)] || 0) + l.valor));
  openModal(`<h2>📄 Extrato — ${esc(f.nome)} <button class="x" data-act="fechar">×</button></h2>
    <p class="muted" style="margin-top:-8px">${esc(f.cargo)} · ${esc(f.vinculo)} · ${esc(emp(f.empresaId)?.nome || '')}</p>
    <div class="btn-row" style="margin-bottom:12px">${Object.entries(porMes).slice(0, 6).map(([m, v]) => `<span class="badge info">${mesCurto(m)}: ${brl(v)}</span>`).join('')}</div>
    ${L.length ? `<div class="table-wrap"><table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Status</th><th class="num">Valor</th></tr></thead>
      <tbody>${L.map(l => `<tr><td>${fmtData(l.data)}</td><td class="wrap">${esc(l.descricao)}</td><td>${esc(cat(l.categoriaId)?.nome || '—')}</td><td>${badgeStatus(l)}</td><td class="num">${brl(l.valor)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="4">Total pago</td><td class="num">${brl(soma(L, l => l.valor))}</td></tr></tfoot></table></div>`
      : '<div class="empty">Nenhum pagamento vinculado a este funcionário.</div>'}
    <div class="foot"><button class="btn" data-act="fechar">Fechar</button></div>`, true);
}

/* ===== Contas fixas ===== */
VIEW.fixas = () => {
  const e = S.ui.empresa;
  const lista = S.fixas.filter(f => noFiltro(f.empresaId, e)).sort((a, b) => a.empresaId.localeCompare(b.empresaId) || a.dia - b.dia);
  const geradas = f => S.lancamentos.find(l => l.fixaId === f.id && l.data.startsWith(S.ui.mes));
  const totD = soma(lista.filter(f => f.ativo && f.tipo === 'despesa'), f => f.valor);
  const totR = soma(lista.filter(f => f.ativo && f.tipo === 'receita'), f => f.valor);
  const faltam = lista.filter(f => f.ativo && !geradas(f)).length;
  return `
  <div class="alert info"><span>💡</span><div>Cadastre aqui o que se repete todo mês (aluguel, internet, contabilidade, sistema, mensalistas da quadra...). Depois clique em <b>Gerar lançamentos de ${nomeMes(S.ui.mes)}</b> e elas entram como <b>pendentes</b> em Contas a pagar/receber.</div></div>
  <div class="grid kpis">
    <div class="card kpi" style="--k:#ef4444"><div class="label">Despesas fixas / mês</div><div class="value">${brl(totD)}</div></div>
    <div class="card kpi" style="--k:#16a34a"><div class="label">Receitas fixas / mês</div><div class="value">${brl(totR)}</div></div>
    <div class="card kpi" style="--k:#f59e0b"><div class="label">Faltam gerar em ${MESES[+S.ui.mes.slice(5) - 1]}</div><div class="value">${faltam}</div></div>
  </div>
  <div class="card"><h3>Contas fixas <span class="btn-row">
      <button class="btn sm" data-act="gerarFixas" ${faltam ? '' : 'disabled'}>⚡ Gerar lançamentos de ${nomeMes(S.ui.mes)}</button>
      <button class="btn primary sm" data-act="novaFixa">+ Conta fixa</button></span></h3>
    ${lista.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Dia</th><th>Empresa</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th class="num">Valor</th><th>Neste mês</th><th></th></tr></thead>
      <tbody>${lista.map(f => { const g = geradas(f); return `<tr ${f.ativo ? '' : 'style="opacity:.5"'}>
        <td>Dia ${f.dia}</td><td>${chipEmp(f.empresaId)}</td><td class="wrap">${esc(f.descricao)}${f.ativo ? '' : ' <span class="badge vencido">pausada</span>'}</td>
        <td>${esc(cat(f.categoriaId)?.nome || '—')}</td><td>${f.tipo === 'receita' ? '<span class="pos">Receita</span>' : '<span class="neg">Despesa</span>'}</td>
        <td class="num"><b>${brl(f.valor)}</b></td><td>${g ? badgeStatus(g) : '<span class="muted">não gerada</span>'}</td>
        <td class="acts"><button class="btn sm" data-act="editFixa" data-id="${f.id}">✏️</button><button class="btn sm danger" data-act="delFixa" data-id="${f.id}">🗑</button></td></tr>`; }).join('')}</tbody></table></div>`
      : '<div class="empty">Nenhuma conta fixa cadastrada.</div>'}
  </div>`;
};
function gerarFixas(st, mes, empresa = 'todas') {
  let n = 0;
  const dim = diasNoMes(mes);
  for (const f of st.fixas) {
    if (!f.ativo || (empresa !== 'todas' && f.empresaId !== empresa)) continue;
    if (st.lancamentos.some(l => l.fixaId === f.id && l.data.startsWith(mes))) continue;
    st.lancamentos.push(mkLanc({
      tipo: f.tipo, empresaId: f.empresaId, categoriaId: f.categoriaId, descricao: f.descricao, valor: f.valor,
      data: `${mes}-${pad(Math.min(f.dia, dim))}`, status: 'pendente', forma: f.forma || 'Boleto', fornecedor: f.fornecedor || '', fixaId: f.id,
    }));
    n++;
  }
  return n;
}
function abrirFixa(id) {
  const f = id ? S.fixas.find(x => x.id === id) : { tipo: 'despesa', empresaId: S.ui.empresa !== 'todas' ? S.ui.empresa : S.empresas[0].id, categoriaId: 'c_aluguel', descricao: '', valor: '', dia: 10, forma: 'Boleto', fornecedor: '', ativo: true };
  openModal(`<h2>${id ? 'Editar' : 'Nova'} conta fixa <button class="x" data-act="fechar">×</button></h2>
    <form id="fFixa"><div class="form-grid">
      <label class="f">Tipo<select name="tipo"><option value="despesa" ${f.tipo === 'despesa' ? 'selected' : ''}>Despesa</option><option value="receita" ${f.tipo === 'receita' ? 'selected' : ''}>Receita</option></select></label>
      <label class="f">Empresa<select name="empresaId">${optsEmpresas(f.empresaId)}</select></label>
      <label class="f full">Descrição<input name="descricao" value="${esc(f.descricao)}" required placeholder="Ex.: Aluguel do ponto"></label>
      <label class="f">Categoria<select name="categoriaId">${optsCategorias(f.tipo, f.categoriaId, escopoDe(f.empresaId))}</select></label>
      <label class="f">Valor (R$)<input type="number" step="0.01" min="0" name="valor" value="${f.valor}" required></label>
      <label class="f">Dia do vencimento<input type="number" min="1" max="31" name="dia" value="${f.dia}" required></label>
      <label class="f">Forma<select name="forma">${optsLista(FORMAS, f.forma)}</select></label>
      <label class="f full">Fornecedor / cliente<input name="fornecedor" value="${esc(f.fornecedor)}"></label>
      <label class="chk full"><input type="checkbox" name="ativo" ${f.ativo ? 'checked' : ''}> Ativa (desmarque para pausar)</label>
    </div><div class="foot"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">Salvar</button></div></form>`);
  const fm = $('#fFixa');
  const recats = () => (fm.categoriaId.innerHTML = optsCategorias(fm.tipo.value, fm.categoriaId.value, escopoDe(fm.empresaId.value)));
  fm.tipo.addEventListener('change', recats);
  fm.empresaId.addEventListener('change', recats);
  fm.addEventListener('submit', ev => {
    ev.preventDefault();
    const d = { tipo: fm.tipo.value, empresaId: fm.empresaId.value, descricao: fm.descricao.value.trim(), categoriaId: fm.categoriaId.value, valor: r2(fm.valor.value), dia: Math.min(31, Math.max(1, +fm.dia.value)), forma: fm.forma.value, fornecedor: fm.fornecedor.value.trim(), ativo: fm.ativo.checked };
    if (id) Object.assign(f, d); else S.fixas.push({ id: uid(), ...d });
    save(); closeModal(); render(); toast('Conta fixa salva');
  });
}

/* ===== Categorias ===== */
VIEW.categorias = () => {
  const uso = {};
  S.lancamentos.forEach(l => (uso[l.categoriaId] = (uso[l.categoriaId] || 0) + 1));
  const bloco = (tipo, pf = false) => GRUPOS[tipo].filter(g => !!g.pf === pf).map(g => {
    const cs = S.categorias.filter(c => c.tipo === tipo && c.grupo === g.id);
    return `<div class="section-title"><span style="width:10px;height:10px;border-radius:3px;background:${g.cor};display:inline-block"></span>${g.nome}</div>
      <div class="cat-list">${cs.map(c => `<div class="cat-item"><span>${esc(c.nome)}</span><small class="muted">${uso[c.id] || 0} lanç.</small>
        <button class="btn sm ghost" data-act="editCat" data-id="${c.id}">✏️</button><button class="btn sm ghost" data-act="delCat" data-id="${c.id}">🗑</button></div>`).join('') || '<small class="muted">Nenhuma categoria</small>'}</div>`;
  }).join('');
  return `
  <div class="alert info"><span>🏷️</span><div>As categorias ficam dentro de <b>grupos</b> fixos que montam a DRE (CMV, Pessoal, Ocupação...). Você pode criar, renomear e excluir categorias à vontade.</div></div>
  <div class="grid cols-2e">
    <div class="card"><h3><span class="pos">Receitas</span><button class="btn sm primary" data-act="novaCat" data-id="receita">+ Categoria</button></h3>${bloco('receita')}</div>
    <div class="card"><h3><span class="neg">Despesas</span><button class="btn sm primary" data-act="novaCat" data-id="despesa">+ Categoria</button></h3>${bloco('despesa')}</div>
  </div>
  <div class="card" style="border-top:4px solid #0891b2"><h3>🏠 Pessoal <small>fora dos números do grupo</small></h3>
    <div class="grid cols-2e" style="margin:0">
      <div><h3 style="font-size:14px;margin:0;display:flex;justify-content:space-between"><span class="pos">Receitas pessoais</span><button class="btn sm primary" data-act="novaCat" data-id="receita:pf">+ Categoria</button></h3>${bloco('receita', true)}</div>
      <div><h3 style="font-size:14px;margin:0;display:flex;justify-content:space-between"><span class="neg">Despesas pessoais</span><button class="btn sm primary" data-act="novaCat" data-id="despesa:pf">+ Categoria</button></h3>${bloco('despesa', true)}</div>
    </div>
  </div>`;
};
function abrirCategoria(id, tipoNovo = 'despesa') {
  const [tn, escopo] = tipoNovo.split(':');
  const c = id ? cat(id) : { tipo: tn, grupo: GRUPOS[tn].find(g => !!g.pf === (escopo === 'pf')).id, nome: '' };
  openModal(`<h2>${id ? 'Editar' : 'Nova'} categoria <button class="x" data-act="fechar">×</button></h2>
    <form id="fCat"><div class="form-grid">
      <label class="f">Tipo<select name="tipo" ${id ? 'disabled' : ''}><option value="receita" ${c.tipo === 'receita' ? 'selected' : ''}>Receita</option><option value="despesa" ${c.tipo === 'despesa' ? 'selected' : ''}>Despesa</option></select></label>
      <label class="f">Grupo (linha da DRE)<select name="grupo">${GRUPOS[c.tipo].map(g => `<option value="${g.id}" ${g.id === c.grupo ? 'selected' : ''}>${g.pf ? 'Pessoal › ' : ''}${g.nome}</option>`).join('')}</select></label>
      <label class="f full">Nome<input name="nome" value="${esc(c.nome)}" required></label>
    </div><div class="foot"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">Salvar</button></div></form>`);
  const fm = $('#fCat');
  fm.tipo.addEventListener('change', () => (fm.grupo.innerHTML = GRUPOS[fm.tipo.value].map(g => `<option value="${g.id}">${g.pf ? 'Pessoal › ' : ''}${g.nome}</option>`).join('')));
  fm.addEventListener('submit', ev => {
    ev.preventDefault();
    if (id) Object.assign(c, { grupo: fm.grupo.value, nome: fm.nome.value.trim() });
    else S.categorias.push({ id: 'c_' + uid(), tipo: fm.tipo.value, grupo: fm.grupo.value, nome: fm.nome.value.trim() });
    save(); closeModal(); render(); toast('Categoria salva');
  });
}

/* ===== Empresas ===== */
VIEW.empresas = () => `
  <div class="emp-cards">${S.empresas.map(x => {
    const r = resumo(lancs({ empresa: x.id }));
    const nf = S.funcionarios.filter(f => f.empresaId === x.id && f.ativo).length;
    return `<div class="card emp-card" style="--c:${x.cor}">
      <div class="head"><div class="ico">${x.icone || '🏪'}</div><div style="flex:1"><strong>${esc(x.nome)}</strong><small class="muted">${esc(x.segmento)}</small></div>
        <button class="btn sm ghost" data-act="editEmp" data-id="${x.id}">✏️</button></div>
      <div class="stat-row"><span>${x.tipo === 'pessoal' ? 'Receitas' : 'Faturamento'} (${MESES[+S.ui.mes.slice(5) - 1].slice(0, 3)})</span><b>${brl(r.receita)}</b></div>
      <div class="stat-row"><span>Despesas</span><b>${brl(r.despesa)}</b></div>
      <div class="stat-row"><span>Resultado</span><b class="${r.resultado >= 0 ? 'pos' : 'neg'}">${brl(r.resultado)}</b></div>
      <div class="stat-row"><span>Meta mensal</span><b>${x.meta ? brl(x.meta) : '—'}</b></div>
      <div class="stat-row"><span>Funcionários ativos</span><b>${nf}</b></div>
      <div class="btn-row" style="margin-top:10px"><button class="btn sm" data-act="filtrarEmp" data-id="${x.id}">Ver painel</button></div>
    </div>`;
  }).join('')}
  <div class="card" style="display:grid;place-items:center;min-height:200px;border-style:dashed"><button class="btn primary" data-act="novaEmp">+ Nova empresa</button></div>
  </div>`;
function abrirEmpresa(id) {
  const x = id ? emp(id) : { nome: '', segmento: '', cor: '#0ea5e9', icone: '🏪', meta: 0 };
  openModal(`<h2>${id ? 'Editar' : 'Nova'} empresa <button class="x" data-act="fechar">×</button></h2>
    <form id="fEmp"><div class="form-grid">
      <label class="f">Nome<input name="nome" value="${esc(x.nome)}" required></label>
      <label class="f">Segmento<input name="segmento" value="${esc(x.segmento)}"></label>
      <label class="f full">Tipo<select name="tipo"><option value="empresa">Empresa (entra nos números do grupo)</option><option value="pessoal" ${x.tipo === 'pessoal' ? 'selected' : ''}>Pessoal (fora dos números do grupo)</option></select></label>
      <label class="f">Ícone (emoji)<input name="icone" value="${esc(x.icone)}" maxlength="4"></label>
      <label class="f">Cor<input type="color" name="cor" value="${esc(x.cor)}" style="padding:2px"></label>
      <label class="f full">Meta de faturamento mensal (R$)<input type="number" step="0.01" min="0" name="meta" value="${x.meta || ''}"></label>
    </div><div class="foot">${id ? `<button type="button" class="btn danger" data-act="delEmp" data-id="${id}" style="margin-right:auto">Excluir</button>` : ''}
      <button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">Salvar</button></div></form>`);
  $('#fEmp').addEventListener('submit', ev => {
    ev.preventDefault();
    const fm = ev.target;
    const d = { tipo: fm.tipo.value, nome: fm.nome.value.trim(), segmento: fm.segmento.value.trim(), icone: fm.icone.value.trim(), cor: fm.cor.value, meta: r2(fm.meta.value) };
    if (id) Object.assign(x, d); else S.empresas.push({ id: 'e_' + uid(), ...d });
    save(); closeModal(); render(); toast('Empresa salva');
  });
}

/* ===== Configurações / Backup ===== */
VIEW.config = () => {
  const t = S.config.taxas;
  const kb = (new Blob([JSON.stringify(S)]).size / 1024).toFixed(0);
  return `
  <div class="grid cols-2e">
    <div class="card"><h3>💾 Backup dos dados</h3>
      <p class="muted" style="margin-top:0;line-height:1.5">${Nuvem.user
        ? `Os dados estão salvos <b>na nuvem (Cloudflare)</b> e aparecem em qualquer computador ou celular depois do login (${kb} KB). Mesmo assim, exporte um backup de vez em quando.`
        : `Os dados ficam salvos <b>neste navegador</b> (${kb} KB). Se limpar o histórico/cache ou trocar de computador, eles somem. Exporte um backup com frequência — por exemplo, salvando o arquivo nesta mesma pasta do Google Drive.`}</p>
      <div class="btn-row">
        <button class="btn primary" data-act="exportJSON">⬇ Exportar backup (.json)</button>
        <button class="btn" data-act="importJSON">⬆ Restaurar backup</button>
        <button class="btn" data-act="exportCSV">📄 Lançamentos em CSV (Excel)</button>
      </div>
      <p class="muted" style="font-size:12px">Último backup: ${S.config.ultimoBackup ? new Date(S.config.ultimoBackup).toLocaleString('pt-BR') : 'nunca'}</p>
    </div>
    <div class="card"><h3>⚙️ Taxas e alertas</h3>
      <form id="fCfg"><div class="form-grid">
        <label class="f">Taxa débito (%)<input type="number" step="0.01" name="debito" value="${t.debito}"></label>
        <label class="f">Taxa crédito (%)<input type="number" step="0.01" name="credito" value="${t.credito}"></label>
        <label class="f">Taxa PIX na maquininha (%)<input type="number" step="0.01" name="pix" value="${t.pix}"></label>
        <label class="f">Comissão iFood / apps (%)<input type="number" step="0.01" name="ifood" value="${t.ifood}"></label>
        <label class="f">Alerta de CMV acima de (%)<input type="number" step="0.1" name="alertaCmv" value="${S.config.alertaCmv}"></label>
        <label class="f">Alerta de folha acima de (%)<input type="number" step="0.1" name="alertaPessoal" value="${S.config.alertaPessoal}"></label>
      </div><div class="foot"><button class="btn primary">Salvar ajustes</button></div></form>
    </div>
  </div>
  <div class="card" style="border-color:#fecaca"><h3 class="neg">Zona de cuidado</h3>
    <div class="btn-row">
      <button class="btn" data-act="exemplo">Recarregar dados de exemplo</button>
      <button class="btn danger" data-act="resetar">Apagar todos os dados</button>
    </div>
    <p class="muted" style="font-size:12px">As duas opções substituem tudo o que está salvo. Exporte um backup antes.</p>
  </div>`;
};
AFTER.config = () => {
  $('#fCfg').addEventListener('submit', ev => {
    ev.preventDefault();
    const fm = ev.target;
    S.config.taxas = { debito: +fm.debito.value || 0, credito: +fm.credito.value || 0, pix: +fm.pix.value || 0, ifood: +fm.ifood.value || 0 };
    S.config.alertaCmv = +fm.alertaCmv.value || 0;
    S.config.alertaPessoal = +fm.alertaPessoal.value || 0;
    save(); toast('Ajustes salvos');
  });
};

/* ---------- Modal de lançamento ---------- */
function abrirLancamento(pre = {}, id = null) {
  const defData = S.ui.mes === mesAtual() ? hojeISO() : S.ui.mes + '-01';
  const l = id ? S.lancamentos.find(x => x.id === id) : Object.assign({
    tipo: 'despesa', empresaId: S.ui.empresa !== 'todas' ? S.ui.empresa : S.empresas[0]?.id, categoriaId: '', descricao: '', valor: '',
    data: defData, status: 'pago', forma: 'PIX', fornecedor: '', funcionarioId: '', obs: '',
  }, pre);
  if (!l) return;
  const fornecedores = [...new Set(S.lancamentos.map(x => x.fornecedor).filter(Boolean))].sort().slice(0, 300);
  const empsRateio = negocios().filter(x => x.id !== 'qg');
  openModal(`<h2>${id ? 'Editar lançamento' : 'Novo lançamento'} <button class="x" data-act="fechar">×</button></h2>
    <form id="fLanc">
      <div class="seg" style="margin-bottom:14px">
        <button type="button" data-v="receita" class="${l.tipo === 'receita' ? 'on' : ''}">↑ Receita</button>
        <button type="button" data-v="despesa" class="${l.tipo === 'despesa' ? 'on' : ''}">↓ Despesa</button>
      </div>
      <div class="form-grid">
        <label class="f">Empresa / Pessoal<select name="empresaId">${optsEmpresas(l.empresaId)}</select></label>
        <label class="f">Categoria<select name="categoriaId" required>${optsCategorias(l.tipo, l.categoriaId, escopoDe(l.empresaId))}</select></label>
        <label class="f full">Descrição<input name="descricao" value="${esc(l.descricao)}" placeholder="Ex.: Compra de carne – semana 2" required></label>
        <label class="f">Valor (R$)<input type="number" step="0.01" min="0.01" name="valor" value="${l.valor}" required></label>
        <label class="f">Data / vencimento<input type="date" name="data" value="${esc(l.data)}" required></label>
        <label class="f">Status<select name="status"><option value="pago" ${l.status === 'pago' ? 'selected' : ''}>Pago / recebido</option><option value="pendente" ${l.status === 'pendente' ? 'selected' : ''}>Pendente (a pagar / a receber)</option></select></label>
        <label class="f">Forma de pagamento<select name="forma">${optsLista(FORMAS, l.forma)}</select></label>
        <label class="f">Fornecedor / cliente<input name="fornecedor" list="dlForn" value="${esc(l.fornecedor)}" placeholder="opcional"><datalist id="dlForn">${fornecedores.map(f => `<option value="${esc(f)}">`).join('')}</datalist></label>
        <label class="f" id="wrapFunc">Funcionário<select name="funcionarioId"><option value="">— nenhum —</option>${S.funcionarios.filter(f => f.ativo || f.id === l.funcionarioId).map(f => `<option value="${f.id}" ${f.id === l.funcionarioId ? 'selected' : ''}>${esc(f.nome)} (${esc(emp(f.empresaId)?.nome || '')})</option>`).join('')}</select></label>
        <label class="f full">Observações<textarea name="obs" rows="2">${esc(l.obs)}</textarea></label>
        ${!id ? `<div class="full rateio-box" id="wrapRateio">
          <label class="chk"><input type="checkbox" name="ratear"> <b>⚖️ Ratear entre empresas</b> <small class="muted">(divide o valor em partes iguais — ideal para custos do QG)</small></label>
          <div class="emps" id="rateioEmps" hidden>${empsRateio.map(x => `<label class="chk"><input type="checkbox" name="rt" value="${x.id}" checked> ${esc(x.icone || '')} ${esc(x.nome)}</label>`).join('')}
            <div style="width:100%" class="muted" id="rateioPrev"></div></div>
        </div>` : ''}
      </div>
      <div class="foot">${id ? `<button type="button" class="btn danger" data-act="delLanc" data-id="${id}" style="margin-right:auto">Excluir</button>` : ''}
        <button type="button" class="btn" data-act="fechar">Cancelar</button>
        ${!id ? '<button type="submit" class="btn" name="maisUm" value="1">Salvar e lançar outro</button>' : ''}
        <button type="submit" class="btn primary">Salvar</button></div>
    </form>`);

  const fm = $('#fLanc');
  let tipo = l.tipo;
  const atualizaFunc = () => {
    const g = cat(fm.categoriaId.value)?.grupo;
    $('#wrapFunc').style.display = (g === 'pessoal' || fm.funcionarioId.value) ? '' : 'none';
  };
  const atualizaRateio = () => {
    const box = $('#wrapRateio');
    if (!box) return;
    box.style.display = tipo === 'despesa' ? '' : 'none';
    const on = fm.ratear.checked && tipo === 'despesa';
    $('#rateioEmps').hidden = !on;
    fm.empresaId.disabled = on;
    const sel = $$('input[name=rt]:checked', fm).length;
    $('#rateioPrev').textContent = on && sel ? `${sel} empresa(s) · ${brl((+fm.valor.value || 0) / sel)} para cada` : '';
  };
  $$('.seg button', fm).forEach(b => b.addEventListener('click', () => {
    tipo = b.dataset.v;
    $$('.seg button', fm).forEach(x => x.classList.toggle('on', x === b));
    fm.categoriaId.innerHTML = optsCategorias(tipo, '', escopoDe(fm.empresaId.value));
    atualizaFunc(); atualizaRateio();
  }));
  fm.empresaId.addEventListener('change', () => {
    fm.categoriaId.innerHTML = optsCategorias(tipo, fm.categoriaId.value, escopoDe(fm.empresaId.value));
    atualizaFunc();
  });
  fm.categoriaId.addEventListener('change', atualizaFunc);
  fm.addEventListener('input', atualizaRateio);
  atualizaFunc(); atualizaRateio();
  setTimeout(() => (id || pre.valor ? fm.descricao : fm.valor).focus(), 50);

  fm.addEventListener('submit', ev => {
    ev.preventDefault();
    const maisUm = ev.submitter?.name === 'maisUm';
    const base = {
      tipo, categoriaId: fm.categoriaId.value, descricao: fm.descricao.value.trim(), valor: r2(fm.valor.value),
      data: fm.data.value, status: fm.status.value, forma: fm.forma.value, fornecedor: fm.fornecedor.value.trim(),
      funcionarioId: fm.funcionarioId.value, obs: fm.obs.value,
    };
    if (base.valor <= 0) return toast('Informe um valor maior que zero');
    if (id) {
      Object.assign(l, base, { empresaId: fm.empresaId.value });
      if (l.status === 'pago' && !l.pagoEm) l.pagoEm = hojeISO();
    } else if (fm.ratear?.checked && tipo === 'despesa') {
      const ids = $$('input[name=rt]:checked', fm).map(i => i.value);
      if (!ids.length) return toast('Selecione ao menos uma empresa para o rateio');
      const parte = Math.floor(base.valor / ids.length * 100) / 100;
      const rateioId = uid();
      ids.forEach((eid, i) => {
        const v = i === ids.length - 1 ? r2(base.valor - parte * (ids.length - 1)) : parte;
        S.lancamentos.push(mkLanc({ ...base, empresaId: eid, valor: v, descricao: `${base.descricao} (rateio ${i + 1}/${ids.length})`, rateioId }));
      });
    } else {
      S.lancamentos.push(mkLanc({ ...base, empresaId: fm.empresaId.value }));
    }
    save(); render();
    toast(id ? 'Lançamento atualizado' : 'Lançamento salvo');
    if (maisUm) abrirLancamento({ tipo, empresaId: fm.empresaId.value, categoriaId: base.categoriaId, data: base.data, status: base.status, forma: base.forma });
    else closeModal();
  });
}

/* ---------- Ações (cliques) ---------- */
const ACT = {
  goto: id => { S.ui.view = id; save(); render(); window.scrollTo(0, 0); },
  fechar: () => closeModal(),
  novoLanc: () => abrirLancamento(),
  editLanc: id => abrirLancamento({}, id),
  delLanc: id => {
    const l = S.lancamentos.find(x => x.id === id);
    if (!l || !confirm(`Excluir o lançamento "${l.descricao}" de ${brl(l.valor)}?`)) return;
    S.lancamentos = S.lancamentos.filter(x => x.id !== id);
    save(); closeModal(); render(); toast('Lançamento excluído');
  },
  pagar: id => {
    const l = S.lancamentos.find(x => x.id === id);
    if (!l) return;
    l.status = 'pago'; l.pagoEm = hojeISO();
    save(); render(); toast(`${l.tipo === 'receita' ? 'Recebido' : 'Pago'}: ${l.descricao}`);
  },
  filtrarEmp: id => { S.ui.empresa = id; S.ui.view = 'dashboard'; save(); render(); window.scrollTo(0, 0); },
  contasTab: id => { S.ui.contasTab = id; save(); render(); },
  drePer: id => { S.ui.drePer = id; save(); render(); },
  delCaixa: id => {
    const c = S.caixas.find(x => x.id === id);
    if (!c || !confirm(`Excluir o fechamento de ${emp(c.empresaId)?.nome} em ${fmtData(c.data)} (${brl(c.total)}) e todos os lançamentos gerados por ele?`)) return;
    S.caixas = S.caixas.filter(x => x.id !== id);
    S.lancamentos = S.lancamentos.filter(l => l.caixaId !== id);
    save(); render(); toast('Fechamento excluído');
  },
  novoFunc: () => abrirFuncionario(),
  editFunc: id => abrirFuncionario(id),
  delFunc: id => {
    const f = func(id);
    const n = S.lancamentos.filter(l => l.funcionarioId === id).length;
    if (!confirm(n ? `${f.nome} tem ${n} pagamento(s) registrado(s). Os lançamentos serão mantidos, só o cadastro sai. Confirmar? (Dica: você pode só desmarcar "Ativo")` : `Excluir ${f.nome}?`)) return;
    S.funcionarios = S.funcionarios.filter(x => x.id !== id);
    S.lancamentos.forEach(l => { if (l.funcionarioId === id) { l.obs = (l.obs ? l.obs + ' · ' : '') + 'Func.: ' + f.nome; l.funcionarioId = ''; } });
    save(); closeModal(); render(); toast('Funcionário excluído');
  },
  pagarFunc: id => {
    const f = func(id);
    const clt = f.salario > 0;
    abrirLancamento({
      tipo: 'despesa', empresaId: f.empresaId, categoriaId: clt ? 'c_salarios' : 'c_freela', funcionarioId: f.id,
      valor: clt ? f.salario : (f.diaria || ''), descricao: `${clt ? 'Salário' : 'Diária'} – ${f.nome}`, forma: 'PIX', status: 'pago', fornecedor: '',
    });
  },
  valeFunc: id => {
    const f = func(id);
    abrirLancamento({ tipo: 'despesa', empresaId: f.empresaId, categoriaId: 'c_vales', funcionarioId: f.id, descricao: `Vale – ${f.nome}`, forma: 'PIX', status: 'pago' });
  },
  extratoFunc: id => extratoFuncionario(id),
  novaFixa: () => abrirFixa(),
  editFixa: id => abrirFixa(id),
  delFixa: id => {
    const f = S.fixas.find(x => x.id === id);
    if (!confirm(`Excluir a conta fixa "${f.descricao}"? Lançamentos já gerados continuam.`)) return;
    S.fixas = S.fixas.filter(x => x.id !== id);
    save(); render(); toast('Conta fixa excluída');
  },
  gerarFixas: () => {
    const n = gerarFixas(S, S.ui.mes, S.ui.empresa);
    save(); render(); toast(n ? `${n} lançamento(s) pendente(s) criados em ${nomeMes(S.ui.mes)}` : 'Nada para gerar');
  },
  novaCat: tipo => abrirCategoria(null, tipo),
  editCat: id => abrirCategoria(id),
  delCat: id => {
    const n = S.lancamentos.filter(l => l.categoriaId === id).length + S.fixas.filter(f => f.categoriaId === id).length;
    if (n) return alert(`Esta categoria está em uso em ${n} lançamento(s)/conta(s) fixa(s). Renomeie ou mude esses lançamentos antes de excluir.`);
    if (!confirm(`Excluir a categoria "${cat(id).nome}"?`)) return;
    S.categorias = S.categorias.filter(c => c.id !== id);
    save(); render(); toast('Categoria excluída');
  },
  novaEmp: () => abrirEmpresa(),
  editEmp: id => abrirEmpresa(id),
  delEmp: id => {
    const n = S.lancamentos.filter(l => l.empresaId === id).length;
    if (n) return alert(`Esta empresa tem ${n} lançamento(s). Não é possível excluir.`);
    if (!confirm(`Excluir a empresa "${emp(id).nome}"?`)) return;
    S.empresas = S.empresas.filter(e => e.id !== id);
    if (S.ui.empresa === id) S.ui.empresa = 'todas';
    save(); closeModal(); render(); toast('Empresa excluída');
  },
  exportJSON: () => {
    S.config.ultimoBackup = new Date().toISOString();
    save();
    baixar(`backup-financeiro-grupo-${hojeISO()}.json`, JSON.stringify(S, null, 1), 'application/json');
    if (S.ui.view === 'config') render();
  },
  importJSON: () => $('#fileImport').click(),
  exportCSV: () => {
    const L = S.ui.view === 'lancamentos' ? filtrarLanc() : S.lancamentos.slice().sort((a, b) => a.data.localeCompare(b.data));
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const linhas = [['Data', 'Empresa', 'Tipo', 'Grupo', 'Categoria', 'Descrição', 'Fornecedor/Cliente', 'Funcionário', 'Forma', 'Status', 'Valor'].map(q).join(';')];
    for (const l of L) linhas.push([fmtData(l.data), emp(l.empresaId)?.nome, l.tipo, grupoInfo(grupoDe(l)).nome, cat(l.categoriaId)?.nome, l.descricao, l.fornecedor, func(l.funcionarioId)?.nome, l.forma, l.status, (l.tipo === 'despesa' ? -l.valor : l.valor).toFixed(2).replace('.', ',')].map(q).join(';'));
    baixar(`lancamentos-${hojeISO()}.csv`, '﻿' + linhas.join('\r\n'), 'text/csv;charset=utf-8');
  },
  exemplo: () => {
    if (S.lancamentos.length && !confirm('Isso vai SUBSTITUIR todos os dados atuais por dados de exemplo. Continuar?')) return;
    S = gerarExemplo();
    save(); render(); toast('Dados de exemplo carregados — navegue pelos meses anteriores também!');
  },
  resetar: () => {
    if (!confirm('Apagar TODOS os dados (lançamentos, funcionários, caixas, fixas)? Isso não pode ser desfeito.')) return;
    if (prompt('Digite APAGAR para confirmar') !== 'APAGAR') return;
    const ui = S.ui;
    S = novoEstado(); S.ui = { ...ui, view: 'dashboard', empresa: 'todas' };
    save(); render(); toast('Dados apagados');
  },
};

function baixar(nome, conteudo, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- Modal / toast ---------- */
function openModal(html, wide = false) {
  const m = $('#modal');
  m.className = 'modal' + (wide ? ' wide' : '');
  m.innerHTML = html;
  $('#modalBg').classList.add('open');
}
function closeModal() { $('#modalBg').classList.remove('open'); $('#modal').innerHTML = ''; }
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- Render principal ---------- */
function renderNav() {
  let h = '';
  const grupos = [['Visão', ['dashboard', 'dre']], ['Movimento', ['lancamentos', 'contas', 'caixa']], ['Cadastros', ['funcionarios', 'fixas', 'categorias', 'empresas', 'config']]];
  for (const [t, vs] of grupos) {
    h += `<div class="sep">${t}</div>`;
    h += vs.map(v => `<a data-act="goto" data-id="${v}" class="${S.ui.view === v ? 'active' : ''}"><span class="ico">${VIEWS[v].i}</span>${VIEWS[v].t.split(' (')[0]}</a>`).join('');
  }
  const item = e => `<a data-act="setEmp" data-id="${e.id}" class="${S.ui.empresa === e.id ? 'active' : ''}"><span class="dot" style="background:${e.cor}"></span>${esc(e.nome)}</a>`;
  const neg = negocios(), pes = S.empresas.filter(e => e.tipo === 'pessoal');
  h += `<div class="sep">Empresas</div><a data-act="setEmp" data-id="todas" class="${S.ui.empresa === 'todas' ? 'active' : ''}"><span class="dot" style="background:conic-gradient(${neg.map((e, i, a) => `${e.cor} ${i / a.length * 100}% ${(i + 1) / a.length * 100}%`).join(',')})"></span>Todas (grupo)</a>`;
  h += neg.map(item).join('');
  if (pes.length) h += `<div class="sep">Pessoal</div>` + pes.map(item).join('');
  $('#nav').innerHTML = h;
}
ACT.setEmp = id => { S.ui.empresa = id; save(); render(); };
ACT.sair = () => { if (confirm('Sair do sistema neste navegador?')) Nuvem.sair(); };
ACT.sincronizar = () => (Nuvem.retry ? Nuvem.enviar() : Nuvem.atualizar());

function render() {
  if (S.ui.empresa !== 'todas' && !emp(S.ui.empresa)) S.ui.empresa = 'todas';
  const v = S.ui.view;
  $('#viewTitle').textContent = VIEWS[v].t;
  document.title = `${VIEWS[v].t} · Gestão do Grupo`;
  $('#fEmpresa').innerHTML = optsEmpresas(S.ui.empresa, true);
  $('#fEmpresa').value = S.ui.empresa;
  $('#fMes').value = S.ui.mes;
  renderNav();
  $('#view').innerHTML = VIEW[v]();
  AFTER[v]?.();
  $('#sidebar').classList.remove('open');
  $('#overlay').classList.remove('show');
}

/* ---------- Dados de exemplo ---------- */
function gerarExemplo() {
  let seed = 42;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = (a, b) => a + rnd() * (b - a);
  const st = novoEstado();
  st.ui = { ...S.ui, view: 'dashboard', empresa: 'todas', mes: addMes(mesAtual(), -1) };
  const hoje = hojeISO();
  const meses = [-4, -3, -2, -1, 0].map(n => addMes(mesAtual(), n));
  const status = d => (d <= hoje ? 'pago' : 'pendente');
  const add = o => st.lancamentos.push(mkLanc({ ...o, status: o.status || status(o.data) }));

  const F = (nome, empresaId, cargo, vinculo, salario, diaria) => ({ id: uid(), nome, empresaId, cargo, vinculo, salario, diaria, pix: '', telefone: '', admissao: '2025-03-01', ativo: true, obs: '' });
  st.funcionarios = [
    F('Carlos Mendes', 'rota05', 'Chapeiro', 'CLT', 2300, 0), F('Ana Souza', 'rota05', 'Atendente de caixa', 'CLT', 1700, 0),
    F('Bruno Lima', 'rota05', 'Auxiliar de cozinha', 'CLT', 1650, 0), F('Diego Costa', 'rota05', 'Motoboy', 'Freelancer / Diarista', 0, 90),
    F('Marcos Silva', 'grill', 'Churrasqueiro', 'CLT', 2700, 0), F('Patrícia Rocha', 'grill', 'Garçonete', 'CLT', 1650, 0),
    F('João Pedro', 'grill', 'Garçom (fim de semana)', 'Freelancer / Diarista', 0, 110),
    F('Rafael Nunes', 'arena', 'Gerente do bar', 'CLT', 2500, 0), F('Juliana Alves', 'arena', 'Bartender', 'CLT', 1800, 0),
    F('Lucas Ferreira', 'arena', 'Professor de vôlei', 'Freelancer / Diarista', 0, 130),
    F('Fernanda Dias', 'food', 'Cozinheira', 'CLT', 1950, 0), F('Thiago Ramos', 'food', 'Atendente', 'CLT', 1600, 0),
    F('Camila Torres', 'qg', 'Financeiro / Administrativo', 'CLT', 3200, 0),
  ];

  const FX = (empresaId, categoriaId, descricao, valor, dia, tipo = 'despesa', forma = 'Boleto', fornecedor = '') => ({ id: uid(), empresaId, categoriaId, descricao, valor, dia, tipo, forma, fornecedor, ativo: true });
  st.fixas = [
    FX('rota05', 'c_aluguel', 'Aluguel do ponto', 4500, 5), FX('grill', 'c_aluguel', 'Aluguel do ponto', 5200, 5),
    FX('arena', 'c_aluguel', 'Aluguel do terreno da arena', 6500, 10), FX('food', 'c_aluguel', 'Aluguel do ponto', 2800, 5),
    FX('qg', 'c_aluguel', 'Aluguel da sala do QG', 1400, 10),
    FX('rota05', 'c_internet', 'Internet fibra', 160, 15), FX('grill', 'c_internet', 'Internet fibra', 160, 15),
    FX('arena', 'c_internet', 'Internet + Wi-Fi clientes', 220, 15), FX('food', 'c_internet', 'Internet', 120, 15), FX('qg', 'c_internet', 'Internet + telefonia', 250, 15),
    FX('qg', 'c_contabilidade', 'Escritório de contabilidade (grupo)', 1800, 10, 'despesa', 'PIX', 'Contabilidade Parceira'),
    FX('qg', 'c_sistema', 'Sistema PDV / gestão (todas as lojas)', 480, 20, 'despesa', 'Cartão de crédito'),
    FX('grill', 'c_emprestimo', 'Parcela empréstimo da reforma', 2300, 28),
    FX('arena', 'c_quadra', 'Mensalistas da quadra (grupos fixos)', 4800, 5, 'receita', 'PIX'),
    FX('arena', 'c_dedetizacao', 'Dedetização mensal', 180, 25), FX('rota05', 'c_dedetizacao', 'Dedetização mensal', 150, 25),
    FX('pessoal', 'p_condominio', 'Condomínio', 650, 10), FX('pessoal', 'p_escola', 'Escola das crianças', 1850, 10),
    FX('pessoal', 'p_plano_saude', 'Plano de saúde da família', 1100, 15), FX('pessoal', 'p_internet_casa', 'Internet + celulares', 260, 15),
    FX('pessoal', 'p_carro_parcela', 'Parcela do carro', 1900, 20), FX('pessoal', 'p_academia', 'Academia', 180, 5),
    FX('pessoal', 'p_assinaturas', 'Streaming e apps', 95, 8, 'despesa', 'Cartão de crédito'),
  ];

  const perfis = {
    rota05: { min: 2300, max: 4300, app: 0.32, fecha: [1], ticket: 48, cat: 'c_salao', cmv: 0.33, mix: { c_carnes: .36, c_paes: .15, c_horti: .1, c_frios: .13, c_bebidas: .1, c_embalagens: .09, c_mercearia: .07 } },
    grill: { min: 1900, max: 3700, app: 0.10, fecha: [1], ticket: 78, cat: 'c_salao', cmv: 0.40, mix: { c_carnes: .58, c_horti: .08, c_bebidas: .16, c_gas: .08, c_mercearia: .1 } },
    arena: { min: 700, max: 1900, app: 0, fecha: [1, 2], ticket: 38, cat: 'c_bebidas_rec', cmv: 0.37, mix: { c_bebidas: .72, c_mercearia: .16, c_embalagens: .12 } },
    food: { min: 950, max: 2100, app: 0.42, fecha: [0], ticket: 32, cat: 'c_salao', cmv: 0.36, mix: { c_carnes: .3, c_paes: .15, c_frios: .15, c_horti: .1, c_embalagens: .12, c_mercearia: .1, c_bebidas: .08 } },
  };
  const fornecedores = { c_carnes: 'Frigorífico Boi Bom', c_paes: 'Padaria Pão Nosso', c_horti: 'Ceasa – Box 12', c_frios: 'Distribuidora Laticínios MA', c_bebidas: 'Distribuidora Gelada', c_mercearia: 'Atacadão', c_embalagens: 'Embalagens SLZ', c_gas: 'Carvão & Gás Norte' };
  const vendasMes = {};

  meses.forEach((mes, mi) => {
    const dim = diasNoMes(mes);
    const [y, m] = mes.split('-').map(Number);
    const totTx = {};
    // Caixa diário
    for (let d = 1; d <= dim; d++) {
      const data = `${mes}-${pad(d)}`;
      if (data > hoje) break;
      const wd = new Date(y, m - 1, d).getDay();
      const mult = wd === 5 || wd === 6 ? 1.45 : wd === 0 ? 1.2 : 0.85;
      for (const [eid, p] of Object.entries(perfis)) {
        if (p.fecha.includes(wd)) continue;
        const total = R(p.min, p.max) * mult * (1 + mi * 0.03);
        const app = total * p.app, loja = total - app;
        const valores = { dinheiro: r2(loja * R(.06, .12)), pix: r2(loja * R(.3, .4)), debito: r2(loja * R(.2, .27)), app: r2(app), outros: 0 };
        valores.credito = r2(loja - valores.dinheiro - valores.pix - valores.debito);
        registrarCaixa(st, { empresaId: eid, data, valores, pedidos: Math.round(total / p.ticket), categoriaId: p.cat }, false);
        vendasMes[eid + mes] = (vendasMes[eid + mes] || 0) + total;
        const tx = totTx[eid] ||= { cartao: 0, app: 0 };
        tx.cartao += valores.debito * 0.016 + valores.credito * 0.035;
        tx.app += valores.app * 0.23;
      }
    }
    const ultimoDia = mes === mesAtual() ? hoje : `${mes}-${pad(dim)}`;
    for (const [eid, p] of Object.entries(perfis)) {
      const vendas = vendasMes[eid + mes] || 0;
      if (!vendas) continue;
      const tx = totTx[eid];
      add({ tipo: 'despesa', empresaId: eid, categoriaId: 'c_taxa_cartao', descricao: 'Taxas da maquininha do mês', valor: tx.cartao, data: ultimoDia, forma: 'Cartão de débito', fornecedor: 'Adquirente' });
      if (tx.app) add({ tipo: 'despesa', empresaId: eid, categoriaId: 'c_comissao_app', descricao: 'Comissões iFood do mês', valor: tx.app, data: ultimoDia, forma: 'iFood / App', fornecedor: 'iFood' });
      // DAS sobre faturamento do mês anterior
      const base = vendasMes[eid + addMes(mes, -1)] || vendas;
      add({ tipo: 'despesa', empresaId: eid, categoriaId: 'c_das', descricao: `DAS Simples Nacional – ref. ${mesCurto(addMes(mes, -1))}`, valor: base * 0.065, data: `${mes}-20`, forma: 'Boleto' });
      // Compras de insumos semanais
      const datasCompra = [2, 9, 16, 23, 30].filter(d => d <= dim).map(d => `${mes}-${pad(d)}`).filter(d => d <= hoje);
      const cmvTotal = vendas * p.cmv * R(0.94, 1.08);
      datasCompra.forEach((dc, i) => {
        for (const [cid, share] of Object.entries(p.mix)) {
          add({ tipo: 'despesa', empresaId: eid, categoriaId: cid, descricao: `Compra semanal – ${DEFAULT_CATS.find(c => c[0] === cid)[3]}`, valor: cmvTotal * share / datasCompra.length * R(.85, 1.15), data: dc, forma: i % 2 ? 'Boleto' : 'PIX', fornecedor: fornecedores[cid] });
        }
      });
      // Energia e água
      const energia = { rota05: [1900, 2400], grill: [2100, 2700], arena: [2900, 3800], food: [900, 1300] }[eid];
      add({ tipo: 'despesa', empresaId: eid, categoriaId: 'c_energia', descricao: 'Conta de energia', valor: R(...energia), data: `${mes}-12`, forma: 'Boleto', fornecedor: 'Equatorial' });
      add({ tipo: 'despesa', empresaId: eid, categoriaId: 'c_agua', descricao: 'Conta de água', valor: R(180, 520), data: `${mes}-18`, forma: 'Boleto', fornecedor: 'CAEMA' });
      add({ tipo: 'despesa', empresaId: eid, categoriaId: 'c_limpeza', descricao: 'Produtos de limpeza', valor: R(180, 420), data: `${mes}-08`, forma: 'PIX', fornecedor: 'Atacadão' });
      add({ tipo: 'despesa', empresaId: eid, categoriaId: 'c_manutencao', descricao: ['Conserto da chapa', 'Manutenção do freezer', 'Troca de lâmpadas e tomadas', 'Reparo hidráulico', 'Manutenção do ar-condicionado'][Math.floor(R(0, 5))], valor: R(150, 900), data: `${mes}-15`, forma: 'PIX' });
    }
    // Arena: receitas extras
    add({ tipo: 'receita', empresaId: 'arena', categoriaId: 'c_aulas', descricao: 'Mensalidades escolinha de vôlei', valor: R(2800, 3600), data: `${mes}-10`, forma: 'PIX' });
    [7, 14, 21, 28].forEach(d => add({ tipo: 'receita', empresaId: 'arena', categoriaId: 'c_quadra', descricao: 'Locações avulsas da quadra (semana)', valor: R(600, 1300), data: `${mes}-${pad(d)}`, forma: 'PIX' }));
    if (mi % 2 === 1) add({ tipo: 'receita', empresaId: 'arena', categoriaId: 'c_eventos', descricao: 'Torneio de vôlei – inscrições', valor: R(2500, 3800), data: `${mes}-22`, forma: 'PIX' });
    [6, 13, 20, 27].forEach(d => add({ tipo: 'despesa', empresaId: 'arena', categoriaId: 'c_atracoes', descricao: 'Música ao vivo (sábado)', valor: 450, data: `${mes}-${pad(d)}`, forma: 'PIX', fornecedor: 'Banda / DJ' }));
    // Marketing
    add({ tipo: 'despesa', empresaId: 'rota05', categoriaId: 'c_ads', descricao: 'Tráfego pago Instagram', valor: 900, data: `${mes}-01`, forma: 'Cartão de crédito', fornecedor: 'Meta Ads' });
    add({ tipo: 'despesa', empresaId: 'food', categoriaId: 'c_ads', descricao: 'Tráfego pago Instagram', valor: 600, data: `${mes}-01`, forma: 'Cartão de crédito', fornecedor: 'Meta Ads' });
    if (mi % 2 === 0) add({ tipo: 'despesa', empresaId: 'grill', categoriaId: 'c_influencer', descricao: 'Parceria com influenciador local', valor: 700, data: `${mes}-14`, forma: 'PIX' });
    // Pessoal
    for (const f of st.funcionarios) {
      if (f.salario) {
        add({ tipo: 'despesa', empresaId: f.empresaId, categoriaId: 'c_salarios', descricao: `Salário – ${f.nome}`, valor: f.salario, data: `${mes}-05`, forma: 'PIX', funcionarioId: f.id });
      } else if (f.diaria) {
        [7, 14, 21, 28].forEach(d => add({ tipo: 'despesa', empresaId: f.empresaId, categoriaId: 'c_freela', descricao: `Diárias da semana – ${f.nome}`, valor: f.diaria * Math.round(R(3, 5)), data: `${mes}-${pad(d)}`, forma: 'PIX', funcionarioId: f.id }));
      }
    }
    for (const e of st.empresas) {
      const sal = soma(st.funcionarios.filter(f => f.empresaId === e.id), f => f.salario);
      if (sal) add({ tipo: 'despesa', empresaId: e.id, categoriaId: 'c_encargos', descricao: 'INSS / FGTS da folha', valor: sal * 0.11, data: `${mes}-20`, forma: 'Boleto' });
    }
    const vale = st.funcionarios[Math.floor(R(0, st.funcionarios.length))];
    if (vale.salario) add({ tipo: 'despesa', empresaId: vale.empresaId, categoriaId: 'c_vales', descricao: `Vale – ${vale.nome}`, valor: 200, data: `${mes}-17`, forma: 'PIX', funcionarioId: vale.id });
    // Pessoal (fora do grupo): recebe a retirada do QG
    add({ tipo: 'receita', empresaId: 'pessoal', categoriaId: 'p_prolabore', descricao: 'Retirada das empresas', valor: 10000, data: `${mes}-10`, forma: 'Transferência' });
    [6, 20].forEach(d => add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_mercado', descricao: 'Supermercado', valor: R(650, 1100), data: `${mes}-${pad(d)}`, forma: 'Cartão de crédito', fornecedor: 'Supermercado' }));
    add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_feira', descricao: 'Feira e açougue', valor: R(250, 450), data: `${mes}-13`, forma: 'PIX' });
    add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_energia_casa', descricao: 'Energia da casa', valor: R(320, 520), data: `${mes}-12`, forma: 'Boleto', fornecedor: 'Equatorial' });
    add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_agua_casa', descricao: 'Água da casa', valor: R(90, 160), data: `${mes}-18`, forma: 'Boleto', fornecedor: 'CAEMA' });
    add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_combustivel', descricao: 'Combustível', valor: R(450, 800), data: `${mes}-09`, forma: 'Cartão de crédito' });
    add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_restaurantes', descricao: 'Restaurantes e delivery', valor: R(250, 650), data: `${mes}-16`, forma: 'Cartão de crédito' });
    add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_lazer', descricao: 'Passeio de fim de semana', valor: R(150, 700), data: `${mes}-22`, forma: 'PIX' });
    add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_farmacia', descricao: 'Farmácia', valor: R(80, 300), data: `${mes}-11`, forma: 'Cartão de débito' });
    add({ tipo: 'despesa', empresaId: 'pessoal', categoriaId: 'p_investimentos', descricao: 'Aplicação mensal', valor: 1000, data: `${mes}-11`, forma: 'Transferência' });
    // QG / sócios
    add({ tipo: 'despesa', empresaId: 'qg', categoriaId: 'c_prolabore', descricao: 'Retirada dos sócios', valor: 10000, data: `${mes}-10`, forma: 'Transferência' });
    add({ tipo: 'despesa', empresaId: 'qg', categoriaId: 'c_bancarias', descricao: 'Tarifas bancárias', valor: R(60, 140), data: `${mes}-02`, forma: 'Transferência', fornecedor: 'Banco' });
    if (mi === 2) {
      const rid = uid();
      ['rota05', 'grill', 'arena', 'food'].forEach((eid, i) => add({ tipo: 'despesa', empresaId: eid, categoriaId: 'c_grafica', descricao: `Campanha de fim de ano do grupo (rateio ${i + 1}/4)`, valor: 650, data: `${mes}-18`, forma: 'PIX', fornecedor: 'Gráfica Rápida', rateioId: rid }));
    }
    // Investimentos pontuais
    if (mi === 0) add({ tipo: 'despesa', empresaId: 'grill', categoriaId: 'c_reforma', descricao: 'Reforma da área da churrasqueira', valor: 6500, data: `${mes}-11`, forma: 'Transferência' });
    if (mi === 1) add({ tipo: 'despesa', empresaId: 'rota05', categoriaId: 'c_equipamentos', descricao: 'Freezer horizontal 500L', valor: 3400, data: `${mes}-09`, forma: 'Cartão de crédito' });
    if (mi === 2) add({ tipo: 'despesa', empresaId: 'arena', categoriaId: 'c_mat_quadra', descricao: 'Kit redes e bolas de vôlei', valor: 1150, data: `${mes}-06`, forma: 'PIX' });
    if (mi === 3) add({ tipo: 'despesa', empresaId: 'food', categoriaId: 'c_uniformes', descricao: 'Uniformes e aventais', valor: 540, data: `${mes}-04`, forma: 'PIX' });

    // Contas fixas
    const ini = st.lancamentos.length;
    gerarFixas(st, mes);
    st.lancamentos.slice(ini).forEach(l => { if (l.data <= hoje) l.status = 'pago'; });
  });

  // Deixa uma conta vencida para mostrar o alerta
  const venc = st.lancamentos.find(l => l.categoriaId === 'c_emprestimo' && l.data.startsWith(addMes(mesAtual(), -1)));
  if (venc) venc.status = 'pendente';
  const venc2 = st.lancamentos.find(l => l.categoriaId === 'c_agua' && l.empresaId === 'arena' && l.data.startsWith(addMes(mesAtual(), -1)));
  if (venc2) venc2.status = 'pendente';
  return st;
}

/* ---------- Inicialização ---------- */
function init() {
  load();
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const fn = ACT[b.dataset.act];
    if (fn) { ev.preventDefault(); fn(b.dataset.id, b, ev); }
  });
  $('#fEmpresa').addEventListener('change', ev => { S.ui.empresa = ev.target.value; save(); render(); });
  $('#fMes').addEventListener('change', ev => { if (ev.target.value) { S.ui.mes = ev.target.value; save(); render(); } });
  $('#mPrev').addEventListener('click', () => { S.ui.mes = addMes(S.ui.mes, -1); save(); render(); });
  $('#mNext').addEventListener('click', () => { S.ui.mes = addMes(S.ui.mes, 1); save(); render(); });
  $('#menuBtn').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#overlay').classList.add('show'); });
  $('#overlay').addEventListener('click', () => { $('#sidebar').classList.remove('open'); $('#overlay').classList.remove('show'); });
  $('#modalBg').addEventListener('mousedown', ev => { if (ev.target.id === 'modalBg') closeModal(); });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') closeModal();
    if (ev.key === 'n' && ev.altKey) { ev.preventDefault(); abrirLancamento(); }
  });
  $('#fileImport').addEventListener('change', ev => {
    const file = ev.target.files[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const d = JSON.parse(rd.result);
        if (!Array.isArray(d.lancamentos) || !Array.isArray(d.empresas)) throw new Error('formato');
        if (!confirm(`Restaurar backup com ${d.lancamentos.length} lançamento(s)? Os dados atuais serão substituídos.`)) return;
        const ui = S.ui;
        localStorage.setItem(KEY, JSON.stringify(d));
        load(); S.ui = ui; save(); render(); toast('Backup restaurado');
      } catch { alert('Arquivo inválido. Selecione um backup exportado por este sistema.'); }
      ev.target.value = '';
    };
    rd.readAsText(file);
  });
  if (Nuvem.ativo) Nuvem.iniciar();
  else render();
}
init();
