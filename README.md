# Gestão Financeira do Grupo

Controle financeiro da Rota 05, Rota Grill, Arena, Food e QG. É feito em HTML, CSS e JavaScript puro, fica hospedado no GitHub Pages e guarda os dados no Supabase.

## Como funciona

- Com `js/config.js` vazio, o sistema funciona só no navegador (modo local, sem login).
- Com a URL e a chave do Supabase preenchidas em `js/config.js`, ele pede login e salva tudo na nuvem.
- Só acessa os dados quem estiver na tabela `membros`. As regras de segurança (RLS) estão em `supabase/schema.sql`.

## Configurar o Supabase (uma vez)

1. Crie um projeto em https://supabase.com (plano gratuito).
2. Em **SQL Editor → New query**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**.
4. Em **Authentication → Users → Add user → Create new user**, informe e-mail e senha e marque **Auto Confirm User**.
5. No SQL Editor, libere o acesso desse usuário:
   ```sql
   insert into public.membros (user_id, nome)
   select id, 'Dono' from auth.users where email = 'seu-email@exemplo.com';
   ```
6. Em **Project Settings → API** (ou **Data API / API Keys**), copie a **Project URL** e a chave **anon public** ou **publishable**, e coloque as duas em `js/config.js`.

Para dar acesso a outra pessoa (sócio, gerente), repita os passos 4 e 5 com o e-mail dela.

> A chave `anon`/`publishable` pode ficar no código público. Nunca coloque a chave `service_role`/`secret` no site.

## Plano gratuito do Supabase

Um projeto gratuito é **pausado depois de cerca de 7 dias sem uso**. Para reativar, entre no painel do Supabase e clique em "Restore". Com uso diário, isso não acontece.
