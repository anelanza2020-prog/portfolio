# Mídias, formatos e R2

## Onde ficam

- `_raw/`: originais e backup do HTML antigo. Não é enviado ao Git.
- `media/`: arquivos organizados para a web. Não é enviado ao Git; o bucket R2 é o destino da publicação.
- `src/data/media-manifest.json`: lista de arquivos, tipos e hashes usados na sincronização.
- `src/data/public-media.json`: lista gerada das mídias referenciadas no site e autorizadas na rota pública.
- `scripts/optimize-media.mjs`: conversão e atualização da lista.
- `scripts/media-sync.mjs`: envio dos arquivos da lista para o bucket `portfolio-media`.

As imagens já prontas para web extraídas do portfólio antigo foram preservadas com seus pixels originais. Novas imagens processadas pelo script usam WebP sem perda; imagens animadas são mantidas animadas. A conversão pode não diminuir todos os arquivos, pois preservar os detalhes tem prioridade. Os originais permanecem em `_raw/`.

Vídeos H.264/AAC compatíveis podem ser reorganizados em MP4 sem recodificar. Quando um formato não for compatível, o script gera MP4/H.264 com qualidade alta, mas recodificação é uma operação com perda; conserve sempre o original. Parte dos vídeos foi convertida durante a migração anterior com uma configuração mais compressiva e pode ser refeita a partir de `_raw/` se a qualidade visual precisar melhorar.

## Adicionar uma mídia

1. Coloque cópias dos novos arquivos em `media-inbox/`; use subpastas e nomes descritivos. O script não apaga os originais.
2. Rode `npm run media:optimize`. Para vídeos é necessário ter FFmpeg e FFprobe instalados.
3. Atualize o componente correspondente para usar `/media/...`, confira o resultado localmente e rode `npm run media:sync` para enviar as mídias ao R2.
4. Rode `npm run check` e publique conforme `publicacao.md`.

O script também oferece `--from-raw` para reconstruir os arquivos da migração. Ele pode levar tempo para processar vídeos e substituir os arquivos gerados; os originais não são alterados. Confirme o resultado antes de sincronizar.

O site serve somente mídias referenciadas nos componentes, listadas automaticamente em `public-media.json` antes do build, com suporte a solicitações parciais para navegação em vídeos. Não inclua documentos privados na página.
