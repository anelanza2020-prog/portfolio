# Portfólio no OpenDesign

O projeto local **Portfólio — Ane Beatriz** tem a entrada `index.html` e pode ser aberto em **Arquivos de design** no OpenDesign. Ele foi criado pelo MCP a partir do site em Astro, sem executar o agente de geração do OpenDesign.

## Como editar

- Para a página completa e os cartões, abra `index.html`, selecione **Prévia → Editar**, faça a alteração e salve.
- Para o conteúdo de uma ficha, abra seu arquivo na pasta `projetos/`. Depois de salvar, recarregue a prévia de `index.html` e abra o cartão para ver a alteração.
- `portfolio.css` contém os estilos compartilhados. `projetos.css` apenas cria a moldura das fichas abertas separadamente.
- As imagens e os vídeos são carregados do domínio publicado do próprio portfólio, então a prévia precisa de internet.

O arquivo `LEIA-ME.md` dentro do OpenDesign também explica esses passos. Se uma ficha não carregar, a página principal usa seu conteúdo inicial como alternativa; essa versão não inclui edições posteriores e não substitui um backup.

A folha de estilos do OpenDesign tem regras adicionais no final para manter a prévia no modo escuro observado no Chrome da proprietária e para não ocultar cartões durante o carregamento. O site publicado continua seguindo a preferência de cores do navegador; não copie essas regras de prévia para o Astro.

## Relação com o site publicado

O projeto do OpenDesign e o código Astro são cópias separadas: **não há sincronização nem publicação automática entre eles**. Após editar no OpenDesign, compare os arquivos alterados, aplique as mudanças correspondentes aos componentes e dados de `src/`, confira as mídias, teste e publique normalmente. Alterações feitas no site também precisam ser aplicadas ao OpenDesign. Não substitua uma cópia pela outra sem antes comparar as mudanças.

O `portfolio.js` do OpenDesign contém adaptações para carregar as fichas editáveis. Não o copie diretamente para o site Astro. As fichas usam os identificadores `dtitle`, `dcat` e `dbody` para alimentar a prévia principal; preserve-os ao editar o código. Vídeos no site Astro vêm de `src/data/videos.json` e `VideoGallery.astro`, e não devem ser mantidos por duplicação de HTML gerado.

O projeto do OpenDesign fica nos dados locais do aplicativo e não está incluído no GitHub. Para guardá-lo ou transferi-lo, use o download do projeto em ZIP no OpenDesign e preserve os caminhos dos arquivos; as mídias referenciadas continuam no site e no R2.
