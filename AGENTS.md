# Orientações para trabalhar neste projeto

- Converse em português claro; a proprietária não é programadora. Explique mudanças, testes e o que estiver pendente.
- Preserve a identidade visual e o conteúdo do portfólio, além dos arquivos originais em `_raw/`. Não apague mídias nem substitua originais sem necessidade.
- Use Astro, mantenha o site responsivo e acessível e evite adicionar JavaScript ou dependências desnecessários.
- As mídias publicadas ficam em `media/` e no R2; caminhos e metadados ficam em `src/data/media-manifest.json`. Leia `docs/midias.md` antes de alterá-las.
- Nunca registre credenciais em arquivos versionados, logs ou mensagens. Prefira um token Cloudflare restrito; a antiga chave global foi exposta e deve ser revogada.
- Antes de publicar: atualize e sincronize as mídias, rode `npm run check`, verifique as páginas e as URLs de mídia. Não publique uma versão com mídias ausentes.
- A proprietária autorizou o versionamento e o deploy como parte do trabalho. Faça commits claros e publique quando as alterações estiverem prontas e os acessos estiverem disponíveis. Não use push forçado nem sobrescreva alterações alheias.
- O GitHub Actions em `.github/workflows/deploy.yml` publica após um push na `main`, desde que os secrets da Cloudflare estejam configurados. Nunca faça commit de arquivos `.env` nem de `media/` ou `_raw/`.
- Se houver falha de autenticação ou configuração externa, preserve o trabalho local, explique a causa e peça apenas o acesso necessário. Leia `docs/publicacao.md`.
