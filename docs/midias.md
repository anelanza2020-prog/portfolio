# Mídias, formatos e R2

## Onde ficam

- `_raw/`: originais e backup do HTML antigo. Não é enviado ao Git.
- `media/`: arquivos organizados para a web. Não é enviado ao Git; o bucket R2 é o destino da publicação.
- `src/data/media-manifest.json`: lista de arquivos, tipos e hashes usados na sincronização.
- `src/data/public-media.json`: lista gerada das mídias referenciadas no site e autorizadas na rota pública.
- `src/data/videos.json`: catálogo de vídeos, com nome de arquivo (`slug`), título, grupo, seção e indicações opcionais de destaque e de capa própria. Os vídeos usam o `slug` em `media/videos/`; por padrão, as capas usam o mesmo nome em `media/videos/posters/`.
- `src/data/video-results.json`: contexto e resultados mostrados junto aos vídeos que os possuem.
- `scripts/optimize-media.mjs`: conversão e atualização da lista.
- `scripts/render-project-pdfs.mjs`: renderiza as peças impressas selecionadas em prévias e versões ampliadas; os PDFs não são alterados.
- `scripts/media-sync.mjs`: envio dos arquivos da lista para o bucket `portfolio-media`.

As imagens já prontas para web extraídas do portfólio antigo foram preservadas com seus pixels originais. Novas imagens processadas pelo script usam WebP sem perda; imagens animadas são mantidas animadas. A conversão pode não diminuir todos os arquivos, pois preservar os detalhes tem prioridade. Os originais permanecem em `_raw/`.

Vídeos H.264/AAC compatíveis podem ser reorganizados em MP4 sem recodificar. Quando um formato não for compatível, o script gera MP4/H.264 com qualidade alta, mas recodificação é uma operação com perda; conserve sempre o original. Parte dos vídeos foi convertida durante a migração anterior com uma configuração mais compressiva e pode ser refeita a partir de `_raw/` se a qualidade visual precisar melhorar.

Os vídeos do JEC e do Joinville Vôlei de Férias foram reduzidos de 1080 para 720 pixels de largura e comprimidos para carregar melhor na web. Os originais estão nas pastas de backup em `_raw/`, e as versões publicadas mantêm áudio AAC e vídeo H.264 em MP4.

As três simulações da marca Projecta (outdoor, capacete e máquina) foram recebidas no OpenDesign e publicadas em WebP com compressão com perdas de alta qualidade, sem reduzir suas dimensões. Os PNGs originais estão em `_raw/design-2026-12-14-projecta/`.

As artes da galeria de projetos visuais e a imagem da persona da Projecta foram recebidas já em WebP; cópias dos arquivos recebidos estão em `_raw/design-2026-12-14-ajustes/`. A vinheta do projeto Fala, Sicredi! foi convertida de WAV para áudio AAC em M4A, com 5 segundos de duração; o WAV original e a capa SVG também foram preservados nessa pasta. O manifesto identifica o M4A como `audio/mp4`, e a rota pública aceita reprodução parcial quando solicitada pelo navegador.

As peças da live de educação financeira foram recebidas em WebP e preservadas em `_raw/design-2026-12-15-live/`. O vídeo curto de divulgação foi convertido do arquivo original em HEVC para MP4 com vídeo H.264 e áudio AAC, visando à reprodução nos navegadores; o original também está nessa pasta. A gravação completa da transmissão não foi identificada nos arquivos locais.

Na atualização de 28/12/2026, a captura da transmissão da live (`transmissao.png`) foi convertida para WebP de alta qualidade em `media/projects/live-emocoes/transmissao.webp`, o vídeo `night-run-2-edicao-inscricao.mp4` (H.264/AAC) foi reorganizado com `faststart` junto de sua capa em WebP, e as três cenas da entrega de prêmios da campanha de Poupança incorporadas no design foram extraídas e convertidas para WebP em `media/projects/poupanca/cena-entrega-01.webp` a `03.webp`. Todos os originais permanecem preservados em `_raw/design-2026-12-28-ajustes/`.

Na atualização de 29/12/2026, as oito páginas da apresentação de condomínios e a nova imagem do relatório foram copiadas do OpenDesign já em WebP. O segundo vídeo de divulgação da live foi convertido do MOV original para MP4 H.264/AAC, com largura de 720 pixels e carregamento progressivo; o MOV original, a capa do vídeo e as imagens recebidas estão preservados em `_raw/design-2026-12-29-ajustes/`.

As peças impressas selecionadas foram renderizadas dos PDFs originais para WebP: a prévia é menor e a ampliação tem até 2.000 pixels no lado maior. A codificação WebP é sem perda, embora o redimensionamento e a conversão do PDF para pixels limitem a resolução em relação ao original. Para reconstruí-las, rode `npm run media:render-pdf` e depois `npm run media:optimize`. Os documentos marcados para uso interno não são disponibilizados na página.

## Adicionar uma mídia

1. Coloque cópias dos novos arquivos em `media-inbox/`; use subpastas e nomes descritivos. O script não apaga os originais.
2. Rode `npm run media:optimize`. Para vídeos é necessário ter FFmpeg e FFprobe instalados. Arquivos M4A já preparados para a web são copiados sem nova conversão.
3. Atualize o componente correspondente para usar `/media/...`, confira o resultado localmente e rode `npm run media:sync` para enviar as mídias ao R2.
4. Rode `npm run check` e publique conforme `publicacao.md`.

O script também oferece `--from-raw` para reconstruir os arquivos da migração. Ele pode levar tempo para processar vídeos e substituir os arquivos gerados; os originais não são alterados. Confirme o resultado antes de sincronizar.

O site serve somente mídias referenciadas nos componentes e os vídeos do catálogo, listados automaticamente em `public-media.json` antes do build, com suporte a solicitações parciais para navegação em vídeos. Os vídeos têm botão de reprodução sobre a capa, controles nativos e `preload="none"`; não começam automaticamente. Se o JavaScript estiver desativado, os controles nativos continuam disponíveis. Antes de adicionar uma mídia ao catálogo, confirme que seu conteúdo e título correspondem e que está pronta para publicação. Não inclua documentos privados na página.

A publicação também testa a reprodução no Google Chrome, tanto na página quanto dentro de um projeto, usando um vídeo sintético curto em `tests/fixtures/`. Esse arquivo é apenas para testes e não substitui nenhuma mídia do R2.

Ao renomear um vídeo, renomeie também sua capa e ajuste o `slug` no catálogo e no script de migração quando o arquivo vier de `_raw/`. Rode a otimização para atualizar o manifesto e sincronize o R2 antes de publicar o código. As versões em maior resolução das artes são carregadas apenas quando a pessoa amplia uma imagem; os originais permanecem em `_raw/`.

Na atualização de 01/01/2027, a nova foto do totem da ExpoGestão foi convertida para WebP com 1.800 pixels de largura, preservando o crédito presente na imagem. O currículo atualizado foi publicado com um nome novo, sem substituir a versão anterior. As cópias recebidas estão em _raw/design-2027-01-01-ajustes/.
