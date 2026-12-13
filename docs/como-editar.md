# Como editar

- A página inicial é montada em `src/pages/index.astro` a partir dos componentes de `src/components/portfolio-v2/`: apresentação, projetos, vídeos, ilustrações, currículo e ferramentas.
- Cada projeto tem uma página em `src/pages/projetos/` e conteúdo em `src/components/project-cases/`. Informações das páginas ficam em `src/data/project-pages.json`.
- O catálogo audiovisual fica em `src/data/videos.json`. Cada item informa o nome do arquivo (`slug`), o título, o grupo e, quando aplicável, se é destaque. A lista usa `VideoPlaylist.astro`.
- Cabeçalho, rodapé, título e descrição para buscadores ficam no layout `src/layouts/PortfolioLayout.astro` e nos componentes compartilhados.
- Cores, tipografia e adaptação a celulares ficam em `src/styles/portfolio.css`, `design-layout.css` e `projetos.css`. Ajustes de acessibilidade ficam em `site-accessibility.css`.
- A navegação, a lista de vídeos e a ampliação das imagens ficam em `src/scripts/portfolio.js`. A animação interativa do girassol fica em `src/scripts/girassol.js` e é carregada apenas quando necessária.
- As fontes usadas no design ficam em `src/assets/fonts/`, junto de suas licenças. Fontes de demonstração sem licença de publicação devem continuar fora da versão pública.

Após alterar uma mídia, siga [Mídias, formatos e R2](midias.md). Após alterar o site, siga [Publicação e recuperação](publicacao.md). Se preferir, peça ajuda ao agente para executar essas etapas.

Com o site local aberto (`npm run dev`), `npm run test:layout` verifica tamanhos de tela, fichas, navegação, animação e presença das mídias usando o Google Chrome.

Também há uma cópia visualmente editável do design; veja [como sincronizá-la](opendesign.md).
