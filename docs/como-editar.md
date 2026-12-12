# Como editar

- Textos, projetos e a maior parte das imagens da página: `src/components/portfolio/Content.astro` e `Cases.astro`.
- Cabeçalho e apresentação inicial: `src/components/portfolio/Intro.astro`.
- Títulos, nomes de arquivos e grupos de todos os vídeos: `src/data/videos.json`. As galerias usam `src/components/portfolio/VideoGallery.astro`; o componente `MoreVideos.astro` organiza os grupos adicionais.
- Cores, tamanhos e adaptação a celulares: `src/styles/portfolio.css`.
- Interações da página, como a abertura de projetos: `src/scripts/portfolio.js`.
- As imagens dentro dos projetos podem ser ampliadas. Quando existe uma versão maior, o endereço aparece no atributo `data-full` do componente do projeto.
- Título e descrição para buscadores: `src/consts.ts`.

Depois de alterar uma mídia, siga [Mídias, formatos e R2](midias.md). Depois de alterar o site, siga [Publicação e recuperação](publicacao.md). Peça ao agente para fazer essas etapas caso prefira não usar o terminal.

Também há uma cópia visualmente editável no OpenDesign; veja [como usar e sincronizar essa cópia](opendesign.md).
