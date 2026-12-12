// Conexão com o Supabase.
// Deixe vazio para usar só no navegador (modo local, sem login).
// A chave aqui é a "anon"/"publishable" (pública por natureza): quem protege os dados
// são as regras de segurança (RLS) criadas pelo arquivo supabase/schema.sql.
window.CONFIG_NUVEM = {
  url: '',   // ex.: 'https://abcdefghijk.supabase.co'
  chave: '', // ex.: 'sb_publishable_...' ou a chave 'anon public'
};
