# Gestão Financeira do Grupo

Controle financeiro da Rota 05, Rota Grill, Arena, Food e QG.

- **Site:** GitHub Pages, em HTML, CSS e JavaScript puro → https://judsondev-dev.github.io/gestao-financeira-grupo/
- **API e banco:** Cloudflare Worker + D1 (pasta `api/`) → https://gestao-grupo-api.grupo-rota.workers.dev

Com `js/config.js` vazio, o sistema funciona só no navegador (modo local, sem login).

## Usuários

Não há cadastro aberto: só entra quem for criado pelo script abaixo. Rode na pasta `api`:

```powershell
node criar-usuario.mjs
```

O script pede usuário (ex.: `admin`), nome e senha. A senha é guardada só como hash (PBKDF2). Para trocar a senha de alguém, rode o mesmo comando com o usuário da pessoa; isso também desconecta as sessões abertas dela.

Para bloquear alguém:

```powershell
npx wrangler d1 execute gestao-grupo --remote --command "UPDATE usuarios SET ativo = 0 WHERE login = 'usuario'"
```

## Atualizar a API

```powershell
cd api
npx wrangler deploy
```

O site atualiza sozinho a cada `git push` na branch `main`.

## Backup do banco

```powershell
cd api
npx wrangler d1 export gestao-grupo --remote --output backup.sql
```

Pelo próprio sistema também dá para exportar um backup: **Backup & Ajustes → Exportar backup**.
