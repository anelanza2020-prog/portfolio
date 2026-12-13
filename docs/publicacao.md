# Publicação e recuperação

## Como funciona

O site usa Astro e Cloudflare Workers. O Worker acessa o bucket R2 `portfolio-media` pela ligação `MEDIA_BUCKET`. A rota `/media/` entrega imagens, documentos e vídeos. O endereço configurado fica em `astro.config.mjs` e `src/consts.ts` e deve ser conferido se o domínio mudar.

Para publicar uma alteração, primeiro sincronize as mídias localmente com `npm run media:sync`, confira-as no R2 com `npm run media:verify` e execute `npm run check`. Com o GitHub autenticado, faça commit e push para `main`; o workflow de deploy publica o Worker e confere as mídias e os vídeos no site. Para publicação manual, execute `npm run deploy` com credenciais Cloudflare válidas e confira as URLs com `npm run media:verify-public`. Nunca publique antes de enviar as mídias: o workflow não possui a pasta `media/`.

## Acessos

O GitHub Actions precisa dos secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` nas configurações do repositório. Use um token restrito com as permissões necessárias para publicar o Worker; não use a chave global. A sincronização local do R2 também precisa de acesso ao bucket. Credenciais locais devem ficar fora do Git, em variáveis de ambiente ou em `.env.cloudflare`, que é ignorado.

A antiga chave global da Cloudflare foi compartilhada em uma conversa. Revogue-a no painel da Cloudflare e crie um token limitado; não copie essa chave para outro lugar.

## Se algo falhar

1. Rode `npm run check` e leia o primeiro erro. No PowerShell do Windows, use `npm.cmd` se necessário.
2. Se uma imagem ou vídeo não abrir, confira se ele existe em `media/`, está listado em `src/data/media-manifest.json` e foi enviado ao mesmo bucket configurado em `wrangler.json`.
3. Se o deploy falhar, confira as credenciais, as permissões do token, os secrets do GitHub e os logs do workflow ou do Cloudflare Workers. Não imprima tokens em logs.
4. Se o GitHub não estiver autenticado, conecte a conta com `gh auth login`; não peça senhas no chat.
5. Para recuperar um arquivo original, consulte `_raw/`. Para desfazer código publicado, use o histórico do Git e faça uma nova publicação, sem apagar o histórico.
