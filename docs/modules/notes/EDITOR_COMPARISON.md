# Comparação prática: BlockNote e Tiptap (AN.7.2)

> **Registro histórico encerrado na AN.7.3.B:** os números e observações abaixo preservam a comparação das duas provas de conceito. O proprietário aprovou Tiptap como editor definitivo; BlockNote foi retirado do código e do lockfile. A configuração atual tem uma única demonstração em `/notes/prototype`, e AN.8 ainda não começou.

**Data do estudo original:** 13 de dezembro de 2026
**Escopo histórico:** provas de conceito locais com documentos sintéticos. A decisão AN.7.3.B encerrou a comparação e aprovou Tiptap; números e recomendações anteriores não descrevem o estado atual. Nenhuma nota real foi alterada e não houve persistência remota.

## Resumo

Foram mantidos os protótipos em rotas independentes: [BlockNote](../../../nexus-frontend/src/features/notes/pages/NotesPage.tsx), em `/notes/prototype`, e Tiptap, em `/notes/prototype-tiptap`. Ambas as entradas ficam disponíveis na tela de Anotações em desktop e mobile. Os editores compartilham o shell e o documento sintético; cada rota carrega o módulo do respectivo editor sob demanda.

No build isolado, o chunk executável do Tiptap foi 428.212 bytes (135.390 gzip estimados), contra 1.026.426 bytes (317.010 gzip estimados) do BlockNote. No ensaio de primeira abertura sob CPU 4×, RTT 100 ms e rede de 1,6 Mbps, a mediana até o editor ficar visível e utilizável foi 1.574 ms para Tiptap e 2.756 ms para BlockNote, com cinco sessões independentes por editor. O ambiente é Chromium local com APIs de autenticação simuladas; os resultados não são métricas de produção nem substituem dispositivos reais.

Os dois protótipos completaram os cenários comparativos direcionados e os estados axe incluídos passaram. A suíte Playwright serial completa mais recente, executada antes do refinamento final do fundo opaco da toolbar, teve 41/44 aprovados: o axe do BottomSheet excedeu 30 s, o axe do indicador de foco passou isoladamente após timeout na suíte, e o teste preexistente de concorrência do FocusRuntime observou uma conclusão em vez das duas esperadas. Após o ajuste visual, os três cenários dirigidos dos dois protótipos passaram; o estado completo do Playwright permanece com as falhas registradas e não é considerado integralmente aprovado. Tiptap mostrou menor custo de carregamento nesta configuração, mas exige mais interface e comportamento próprios. Recomenda-se manter Tiptap como candidato preferencial para a decisão seguinte e BlockNote como alternativa testável. A escolha final, a revisão visual do proprietário e a avaliação de manutenção/licenciamento continuam pendentes. Não iniciar a integração persistente AN.8 com base apenas nesta comparação.

## Versões, dependências e licença

| Biblioteca | Versão / licença verificada | Pacotes usados nesta prova | Observação |
| --- | --- | --- | --- |
| BlockNote | 0.57.1 / MPL-2.0 | Pacotes do protótipo existente | Preservado sem alteração. |
| Tiptap | 3.35.2 / MIT para pacotes utilizados | `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-list`, `@tiptap/extension-underline` | Todos os cinco pacotes diretos estão travados na mesma versão. A árvore instalada não mostrou cópias adicionais diretas de Tiptap/ProseMirror. |

React 19.3.1, TypeScript 6.0.3 e Vite 8.4.2 foram usados sem atualizações. As dependências comerciais do ecossistema Tiptap não foram adicionadas. O lockfile registra a árvore transitiva; o campo de licença declarado nos metadados consultados para os pacotes Tiptap usados é MIT. `npm install` concluiu com zero vulnerabilidades reportadas pela auditoria automática naquele momento; isso não representa auditoria independente ou garantia futura.

MIT requer conservar o aviso de copyright e o texto de licença na redistribuição. O BlockNote é MPL-2.0: se arquivos cobertos forem modificados e distribuídos, as obrigações de disponibilização da forma fonte desses arquivos modificados podem se aplicar. A análise aqui não é parecer jurídico; o inventário das dependências transitivas e a revisão jurídica para distribuição permanecem necessários. Nenhum recurso comercial foi usado.

Fontes oficiais: [Tiptap React](https://tiptap.dev/docs/editor/getting-started/install/react), [Tiptap task lists](https://tiptap.dev/docs/editor/extensions/nodes/task-list), [licença do Tiptap](https://github.com/ueberdosis/tiptap/blob/main/LICENSE.md), [licença do BlockNote](https://github.com/TypeCellOS/BlockNote/blob/main/LICENSE.txt), [licença MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/). Versões e metadados dos pacotes foram conferidos no lockfile instalado em 13/12/2026.

## Funcionalidades da prova

| Requisito | BlockNote | Tiptap |
| --- | --- | --- |
| Parágrafo, H1–H3, listas, checklist, citação, divisor, callout e código | Implementado no protótipo AN.7 | Implementado com StarterKit, `ListKit` e node customizado de callout |
| Negrito, itálico, sublinhado, tachado, código inline e link | Implementado | Implementado por toolbar customizada |
| Inserção por `/`, pesquisa sem acentos, seleção por teclado/toque | Menu existente customizado | Menu customizado; interface e comandos ficam no NEXUS |
| Undo/redo, movimentação e exclusão de bloco | Implementado | Controles próprios sobre comandos ProseMirror |
| Linguagem e cópia de código | Rótulo/cópia existentes | Linguagem e cópia contextual; sem syntax highlighting em ambos |
| Persistência, autosave e API | Fora da demonstração | Fora da demonstração |

Não houve destaque de sintaxe porque isso exigiria dependência/custo opcional e os dois ensaios deveriam manter as mesmas funcionalidades. Nenhum editor executa código, salva rascunhos, sincroniza ou chama API de notas. O menu e a toolbar Tiptap são implementação própria, não widgets prontos de uma extensão paga.

### Conversão de documento

O adaptador [`tiptapDocumentAdapter.ts`](../../../nexus-frontend/src/features/notes/editor/tiptapDocumentAdapter.ts) converte o formato versionado do NEXUS para ProseMirror JSON e de volta. IDs de bloco são guardados como atributo `nexusId`, a ordem e o conteúdo textual são preservados e propriedades/formatos desconhecidos são rejeitados em vez de descartados. Listas adjacentes são reunidas pelo modelo de lista do editor, mantendo os IDs individuais. Callout é um node customizado com tom permitido pelo contrato.

Oito testes unitários exercitam documento NEXUS ↔ Tiptap, documento vazio, quebras/indentação, passagem BlockNote → NEXUS → Tiptap, rejeição de formatos incompatíveis e round-trips de documentos sintéticos de 20, 100 e 500 blocos pelos adaptadores Tiptap e BlockNote. Esses documentos variam entre os tipos aprovados e respeitam o limite atual de 1.000 blocos/1 MiB. O E2E usa o mesmo documento de aproximadamente 42 blocos nos dois editores e exercita digitação, comando, inserção, rolagem, abertura, foco e serialização na experiência real.

Limite do ensaio: os documentos de 100 e 500 blocos foram verificados nos adaptadores, mas não em um ensaio interativo de navegador com digitação, seleção, undo/redo e rolagem de cada tamanho. Portanto não há dados de fluidez, Long Tasks ou memória para 100/500 blocos; o teste de serialização não substitui essa prova de carga funcional. A compatibilidade com qualquer conteúdo legado ou versão futura também não está demonstrada; fixtures adicionais são necessárias antes da produção.

## Método e bundles isolados

Foram produzidos builds de produção em diretórios temporários, a partir da mesma revisão e lockfile. A variável de build restringe cada build comparativo à rota do editor selecionado; sem ela, ambas as demonstrações continuam disponíveis. O lazy import evita baixar o editor oposto ao abrir uma PoC. A soma de todos os arquivos emitidos não equivale ao que uma navegação específica transfere.

| Build isolado | JavaScript emitido (bruto / gzip estimado) | Chunk do editor (bruto / gzip) | CSS emitido (bruto / gzip) | Maior chunk JS |
| --- | ---: | ---: | ---: | ---: |
| BlockNote | 4.982.360 / 1.592.627 bytes | 1.026.426 / 317.010 bytes | 134.543 / 23.657 bytes | 1.026.426 bytes |
| Tiptap | 1.210.837 / 377.235 bytes | 428.212 / 135.390 bytes | 67.866 / 12.820 bytes | 428.212 bytes (chunk lazy do editor) |

O build padrão com as duas rotas disponíveis emitiu 5.095.965 bytes JS (1.631.936 gzip estimados) e 141.240 bytes CSS (25.398 gzip estimados). Ele mantém chunk compartilhado base de 359.610 bytes, chunk BlockNote de 696.924 bytes e chunk Tiptap de 94.130 bytes. A redução aparente do chunk BlockNote no build combinado resulta de módulos ProseMirror compartilhados; a comparação justa de uma biblioteca é a tabela de builds isolados, não a diferença entre o build combined e o baseline.

Gzip foi estimado comprimindo cada arquivo emitido separadamente com gzip padrão; não são respostas HTTP nem o tamanho efetivamente transferido. O build BlockNote emite vários chunks de idiomas sob demanda e mantém o aviso do Vite para chunk acima de 500 kB. O custo exclusivo Tiptap inclui ProseMirror, extensão de listas e componentes da PoC. Build padrão contendo ambos não representa o custo definitivo de uma biblioteca.

## Benchmark Chromium de produção

O benchmark foi executado por [`an72-benchmark.mjs`](../../../nexus-frontend/scripts/an72-benchmark.mjs), contra os dois diretórios de build isolado e Chromium instalado. Foram cinco contextos independentes por editor e cenário; viewport 1366×768, usuário e respostas de autenticação sintéticos, sem conexão a bancos. O cenário limitado desabilita cache de rede e emula CPU 4×, RTT 100 ms e download de 1,6 Mbps. “Interativo” foi definido como editor visível após abrir a demonstração, acrescido de 100 ms de estabilização. Reabertura ocorre no mesmo contexto; módulos já carregados permanecem em cache.

| Editor / cenário | Abertura fria mediana (mín–máx) | JS transferido mediano | CSS transferido mediano | Requisições de recurso | Reabertura aquecida mediana (mín–máx) | Novas requisições aquecidas |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| BlockNote, sem limitação | 800 ms (697–1.764) | 314.059 B | 12.795 B | 2 (2–3) | 342 ms (298–427) | 0 |
| Tiptap, sem limitação | 653 ms (583–727) | 134.214 B | 2.068 B | 2 (2–3) | 180 ms (158–271) | 0 |
| BlockNote, CPU 4× / RTT 100 ms / 1,6 Mbps | 2.756 ms (2.532–2.877) | 323.924 B | 12.795 B | 3 | 376 ms (331–490) | 0 |
| Tiptap, CPU 4× / RTT 100 ms / 1,6 Mbps | 1.574 ms (1.387–1.896) | 144.095 B | 2.068 B | 3 | 341 ms (213–792) | 0 |

“Transferido” é `transferSize` observado por Resource Timing para JS/CSS carregados após o clique. Quantidade de requisições considera recursos do navegador, não chamadas de API. Foram usadas APIs simuladas. O ensaio mede abertura da demonstração e visibilidade do editor, não LCP/INP, latência de rede real, fluidez sustentada ou RAM total. Heap comparável e Long Tasks não foram medidos. O ensaio de cinco amostras repete as condições anteriores, mas não combina com o histórico de três sessões da AN.7.1.

## Acessibilidade e responsividade

O teste serial do Tiptap exercita comandos, checklist, código, modo de concentração, Pomodoro ativo e preservação exata de `nexus_notes`. axe foi executado na tela desktop e no BottomSheet mobile, sem violações nesses estados. Uma avaliação inicial detectou alvo pequeno do checkbox; o alvo foi ampliado para 44×44 CSS px e os estados axe passaram depois da correção. Isso não declara conformidade WCAG integral.

Capturas reais são geradas pelo Playwright com conteúdo sintético em `nexus-frontend/test-results/an72-*`. A prova não inclui teclado virtual/dispositivos físicos, leitor de tela real ou zoom físico. A avaliação visual e tecnológica final pertence ao proprietário.

### Revisão visual das capturas da AN.7.1/AN.7.2

As imagens abaixo foram produzidas pelo Chromium com o mesmo documento sintético do editor; o conteúdo local mostrado na lista era fixture de cada teste e não compõe o documento de comparação.

| Problema | Causa observada | Correção/decisão | Evidência | Teste de regressão | Status |
| --- | --- | --- | --- | --- | --- |
| Documento não aproveitava claramente a área do painel e a primeira comparação usava posições de rolagem distintas | Capturas anteriores eram feitas em fases diferentes dos fluxos e não isolavam o estado inicial | Captura viewport desktop/mobile no mesmo estado inicial e acrescentada imagem separada do último bloco no mobile; shell full bleed preservado | `test-results/an71-editor-desktop.png`, `an72-tiptap-desktop.png`, `an71-editor-mobile.png`, `an72-tiptap-mobile.png` | E2E abre ambas as rotas com o mesmo documento sintético e verifica a área sem overflow | Verificado nas capturas atuais |
| Toolbar Tiptap mobile deixava conteúdo aparecer através do fundo durante a rolagem | Fundo da barra sticky era composto com transparência | Fundo passou a usar a superfície sólida do tema; toolbar ainda ocupa duas linhas compactas no mobile | `test-results/an72-tiptap-mobile.png` e `an72-tiptap-mobile-last-block.png` | E2E mobile percorre o documento até o último parágrafo, mantém as ações acessíveis e verifica ausência de overflow | Fundo corrigido; densidade de duas linhas requer avaliação do proprietário |
| Rolagem até o conteúdo final e ferramentas no documento longo | Risco de hierarquia/altura do shell; não se deve inferir pelo build | Ambas as rotas percorrem o conteúdo longo no browser e a captura do Tiptap preserva a imagem do último bloco | `test-results/an71-editor-mobile.png`, `an72-tiptap-mobile-last-block.png` | Cenários seriais BlockNote/Tiptap alcançam o conteúdo final; os três testes direcionados passaram na execução final | Aprovado em emulação Chromium; teclado virtual/dispositivo físico não verificado |
| Destaque visual e fonte de foco durante a comparação | Indicador global pertence ao shell autenticado | Ambas as capturas mobile mostram o indicador do Pomodoro; a demonstração não cria motor de foco | Capturas mobile e teste E2E verificando indicador visível durante edição | Cenários E2E das duas bibliotecas verificam continuidade do foco | Aprovado nos cenários direcionados; teste concorrente amplo do FocusRuntime segue falhando como descrito |
| H1 BlockNote aparecia quase como parágrafo, enquanto Tiptap respeitava a tipografia | O primeiro heading do BlockNote não possui atributo `data-level="1"`; além disso `.bn-inline-content` impunha 16 px ao filho, sobrepondo o tamanho do bloco | Regra para heading sem `data-level`, herança do tamanho no texto inline e media query mobile após o CSS-base da biblioteca | `test-results/an71-editor-desktop.png` e `test-results/an72-tiptap-desktop.png`; verificação de estilo computado | E2E valida escala responsiva por largura e H1 mobile de 26 px em ambos | Corrigido e revalidado após o patch |
| Demonstrações tinham apresentação da lista que variava | Estado de `nexus_notes` é fixture do cenário local, embora o documento do editor fosse o mesmo | Comparação visual restringida ao editor com o mesmo documento; conteúdo local continua isolado e preservado | As duas capturas de desktop acima | Testes verificam conteúdo sintético e comparação/preservação local | Informado; não é conteúdo divergente do editor |
| Custo emitido parecia representar o custo de uma única biblioteca | Build combinado contém duas PoCs e compartilha módulos do Tiptap/ProseMirror | Builds isolados com flag temporária e builds de aplicação combinados são reportados em seções distintas | Builds em `%TEMP%/nexus-an72-blocknote` e `%TEMP%/nexus-an72-tiptap`; tabela de bundles | Bench isolado + teste Playwright das rotas lazy | Diferenciado |
| Toolbar tem mais controles próprios em Tiptap que BlockNote | Tiptap é headless e a PoC mantém formatação/comandos no código do NEXUS | Mantida por equivalência de escopo; esforço de manutenção registrado como desvantagem | `test-results/an72-tiptap-desktop.png`, `an72-tiptap-command-menu.png` | E2E de toolbar/comando e axe | Funciona na PoC; refinamento final depende do proprietário |

## Matriz de decisão provisória

Pesos: performance/carregamento 25%, funcionalidades 20%, UX 15%, manutenção 15%, acessibilidade 10%, personalização 10%, licença 5%. Escala 0–5. As notas de manutenção e UX ainda dependem de uso continuado e avaliação do proprietário.

| Critério | Peso | BlockNote | Evidência resumida | Tiptap | Evidência resumida |
| --- | ---: | ---: | --- | ---: | --- |
| Performance e carregamento | 25% | 2,5 | Maior chunk e recursos transferidos nesta configuração; lazy loading preservado. | 4,5 | Chunk menor e melhor mediana/transferência em quatro grupos de cinco amostras. |
| Funcionalidades | 20% | 4,5 | Blocos, menu e toolbar prontos, protótipo exercitado. | 4,0 | Escopo da PoC foi implementado; menu/ações são mantidos pelo NEXUS. |
| Experiência do usuário | 15% | 4,0 | Convenções block-first já disponíveis. | 3,5 | Funcional, mas toolbar/comandos exigem evolução pelo produto. |
| Manutenibilidade | 15% | 3,5 | Menos UI própria; acoplamento ao formato requer adaptador. | 3,5 | Headless e extensível, com maior superfície própria. |
| Acessibilidade | 10% | 3,5 | axe passou nos estados exercitados; validação assistiva real pendente. | 3,5 | axe passou; toolbar e comandos exigem testes/manutenção do produto. |
| Personalização visual | 10% | 3,5 | Tema customizado, estilos e portais ainda exigem cuidado. | 4,5 | Controle visual elevado; PoC usa tokens e componentes NEXUS. |
| Licenciamento | 5% | 3,5 | MPL-2.0; obrigações finais de distribuição a revisar. | 4,5 | Pacotes usados MIT; avisos e dependências transitivas ainda requerem inventário. |
| **Total ponderado** | **100%** | **3,53 / 5** |  | **4,00 / 5** |  |

Uma incompatibilidade crítica de segurança, integridade ou licença não poderia ser compensada por pontuação. Não foi encontrada uma no escopo da PoC, mas a auditoria não é completa.

## Recomendação e pendências

Recomendação provisória: **preferir Tiptap na próxima decisão de produto**, pelo menor custo isolado e abertura mais rápida medidos, mantendo BlockNote funcional como referência/alternativa. Isso não é uma afirmação de latência em produção. O proprietário precisa avaliar a experiência e aceitar a manutenção própria de toolbar, menu e extensões. Nenhum editor deve ser adotado definitivamente nem conectado à persistência até aprovação.

Pendências: aprovação tecnológica do proprietário; avaliação em dispositivo físico, leitor de tela e teclado virtual; fixtures mais amplas para documentos históricos; inventário final de licenças para a distribuição planejada; decisão da biblioteca antes da AN.8. As duas demonstrações são temporárias e não configuram seleção persistente pelo usuário.

## Atualização AN.7.3 — equivalência e nova comparação

**Data da execução:** 13 de dezembro de 2026. Os dois protótipos e seus adaptadores foram preservados. A prova continua sem integração remota ou persistência demonstrativa. Os pacotes de destaque de sintaxe não foram instalados: o metadado do pacote não estava em cache local e a consulta ao registro npm não respondeu no ambiente. Portanto, não há custo medido de syntax highlighting, e o recurso permanece fora dos dois protótipos para não comparar funcionalidades desiguais.

### Problemas observados e correções

| Problema | Causa comprovada | Correção | Evidência / regressão | Estado |
| --- | --- | --- | --- | --- |
| Tiptap sem marcadores e numeração | O DOM gerado era `<ul>` e `<ol>` sem `data-type`; as regras CSS selecionavam atributos inexistentes, e o reset do Tailwind retirava os marcadores. | Regras aplicadas aos elementos semânticos realmente gerados; os itens são `list-item`, com recuo e níveis aninhados. | Teste Playwright verifica `<ul>`, `<ol>`, contagem de itens, `list-style-type` calculado e continuidade/undo da lista. | Corrigido e direcionado aprovado. |
| Checklist desalinhado / estilo sem estado | A estrutura do plugin renderiza label + input ao lado de um contêiner de texto separado; as regras antigas não selecionavam esse HTML. | Grid de duas colunas, alvo de 44 px, checkbox alinhado ao topo, `accent-color` Emerald e conteúdo marcado tachado; label acessível localizada para pt-BR. | Playwright compara a posição do checkbox e texto, cor computada, marcação e undo/redo. | Corrigido e direcionado aprovado. |
| Seletor de linguagem e cópia não apareciam ao selecionar código | A toolbar lia o cursor durante renderização, mas não assinava atualizações de seleção do Tiptap. | `useEditorState` acompanha a seleção; idioma é alterável sem mudar texto, e a cópia fica habilitada somente em bloco de código. Ambos os editores recebem o seletor com fallback que preserva nomes de linguagem existentes. | E2E Tiptap seleciona código, troca TypeScript→Java e confirma o conteúdo; teste BlockNote cobre operação de cópia. | Corrigido; cobertura de todas as linguagens/propriedades aguarda avaliação continuada. |
| Blocos de código aparentemente vazios nas capturas anteriores | A documentação anterior não distinguia captura vazia de alteração experimental. O documento sintético atual contém código real; adaptadores também permitem conteúdo vazio. Não foi encontrada perda no round-trip exercitado. | Testes cruzados cobrem texto Java com tabulações/quebras de linha e bloco vazio com idioma explícito, nos dois sentidos BlockNote↔Tiptap. | `tiptapDocumentAdapter.test.ts`, incluindo os dois sentidos NEXUS→editor→NEXUS e conversões entre editores. | Sem perda nos casos testados; documentos manuais antigos não permitem concluir se foram editados durante a demonstração. |
| Callout do Tiptap destoava e não tinha indicador | O elemento personalizado não apresentava affordance visual correspondente ao BlockNote. | Fundo neutro, borda lateral por tom, espaçamento consistente e ícone informativo. | E2E verifica conteúdo e pseudo-elemento; screenshot desktop. | Corrigido. |
| Foco parecia borda permanente do editor | Regra `.ProseMirror:focus-visible` desenhava destaque no contorno do editor inteiro quando focado. | Contorno passou a existir somente em foco visível; usa cor misturada com o token primário e raio discreto. | Screenshot gerado na rota Tiptap e teste axe desktop. | Foco permanece visível; escala do contorno ainda merece avaliação do proprietário. |
| Listas sintéticas exercitavam apenas um item | Documento-base tinha apenas um item por lista, insuficiente para validar sequência e continuação. | Fixture agora contém dois itens em cada lista. | E2E verifica dois itens, marcador decimal, continuação por Enter, undo e redo. | Corrigido. |

### Build isolado e medições atualizadas

Os builds foram gerados da mesma revisão e lockfile, usando `VITE_NOTES_POC_EDITOR=blocknote` ou `tiptap`, em diretórios temporários novos fora do workspace. Não houve alterações de dependências. Os tamanhos gzip abaixo foram calculados por arquivo emitido, não representam transferência HTTP.

| Build isolado | JS emitido bruto / gzip estimado | Chunk exclusivo do editor bruto / gzip | CSS emitido bruto / gzip |
| --- | ---: | ---: | ---: |
| BlockNote | 4.983.476 / 1.592.925 bytes | 1.027.391 / 314.081 bytes | 135.231 / 23.773 bytes |
| Tiptap | 1.212.289 / 377.671 bytes | 429.513 / 134.359 bytes | 69.748 / 13.173 bytes |

Em relação à AN.7.2, o custo emitido cresceu 1.116 B JS e 688 B CSS no build isolado BlockNote; Tiptap cresceu 1.452 B JS e 1.882 B CSS. O chunk do editor subiu 965 B e 1.301 B, respectivamente. Isso é compatível com toolbar e controles de idioma compartilhados, mas a composição específica deve ser interpretada pelos arquivos emitidos; não atribuí crescimento ao syntax highlighting, que não foi adicionado.

No build combinado usado para a validação do produto, Vite emitiu um chunk comum de 348,38 kB (107,49 kB gzip estimados), além de 697,36 kB para BlockNote e 94,94 kB para Tiptap. A denominação do chunk comum segue o módulo de entrada usado pelo bundler e não representa somente a tabela `codeLanguageOptions`. As métricas comparativas de custo intrínseco acima vêm dos builds isolados; o benchmark de rota também mede o que o navegador requisita naquele artefato isolado.

O benchmark utilizou os dois builds isolados, Chromium local, documento sintético comum, viewport 1366×768, APIs de autenticação simuladas e cinco contextos independentes por editor/cenário. Interatividade significa editor visível após abrir a demonstração e 100 ms de estabilização. O cenário limitado desabilitou cache de rede e aplicou CPU 4×, RTT 100 ms e download 1,6 Mbps. A reabertura ocorreu no mesmo contexto, com módulo já carregado. Os valores são amostras locais e não métricas de produção.

| Editor / cenário | Abertura fria, mediana (mín–máx) | JS transferido mediano | CSS transferido mediano | Requisições | Reabertura, mediana (mín–máx) | Requisições novas na reabertura |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| BlockNote, sem limitação | 692,7 ms (659,8–834,5) | 314.381 B | 12.989 B | 2 (2–2) | 230,5 ms (211,6–253,6) | 0 |
| Tiptap, sem limitação | 610,6 ms (582,2–1.034,9) | 134.659 B (máx. 144.570) | 2.389 B | 2 (2–3) | 156,9 ms (149,1–170) | 0 |
| BlockNote, CPU 4× / RTT 100 ms / 1,6 Mbps | 2.725,3 ms (2.609,8–3.286,9) | 324.280 B | 12.989 B | 3 (3–3) | 389,3 ms (361,3–522,1) | 0 |
| Tiptap, CPU 4× / RTT 100 ms / 1,6 Mbps | 1.449,5 ms (1.396,4–1.577,4) | 144.570 B | 2.389 B | 3 (3–3) | 229 ms (189,2–503) | 0 |

O custo observado permanece menor no Tiptap: 3.771.187 B menos JS bruto total emitido no build isolado (o chunk específico do editor é 597.878 B menor). No cenário limitado, transferiu 179.710 B menos JavaScript e 10.600 B menos CSS; a mediana de abertura foi 1.275,8 ms menor. É uma comparação deste protótipo e deste servidor, não uma promessa de LCP, INP ou fluidez. O script não mede long tasks nem heap de forma comparável. Sem destaque de sintaxe, o custo adicional não foi estimado.

### Estado funcional, acessibilidade e validação

Os adaptadores mantêm os IDs e a ordem nos quatro sentidos cross-editor exercitados; verificam texto/código vazio e preenchido, idioma explícito, formatação inline, listas e documento. Os testes não tornam equivalentes todos os comandos de teclado, conteúdo colado com formatação, edição em 500 blocos no navegador, leitores de tela reais ou teclado virtual. O conjunto atual continua dependendo de UI personalizada em Tiptap; o BlockNote oferece mais affordances nativas, mas tem bundle significativamente maior.

O teste axe direcionado Tiptap em desktop passou após as correções e verificou lista, checklist e callout. Na execução integral serial abaixo, todos os oito cenários axe passaram, incluindo Bottom Sheets e indicador global de foco. Testes automatizados e captura de viewport não declaram conformidade integral WCAG nem validam dispositivo físico.

**Playwright serial AN.7.3:** 43/44 passaram em 9 min 36 s, sem retries; os oito testes axe passaram. O único cenário reprovado foi `serializa comandos concorrentes e transfere o runtime ao fechar a aba coordenadora`, no qual o histórico ficou em uma sessão em vez das duas esperadas após a segunda expiração, excedendo a espera já definida de 10 s. O cenário FocusRuntime passou em outra execução serial anterior deste refinamento; falhou em duas execuções integrais e não foi corrigido nesta etapa. O teste altera `localStorage` diretamente e espera a próxima sincronização periódica/transferência do Web Lock; a gravação feita pela própria aba não emite evento `storage` nessa mesma aba. A implementação tem tick de 1 s e nova tentativa de liderança a cada 5 s, mas as evidências não determinam se a causa é condição de corrida no runtime ou sincronização/precondição do teste. A limitação permanece aberta; não aumentamos timeout, não adicionamos retries e não alteramos o FocusRuntime. A execução direcionada Tiptap desktop passou em 24,4 s. Falhas anteriores de asserções dos novos testes de lista foram corrigidas com base no comportamento observado (undo agrupa a linha e a digitação); a suíte completa posterior incluiu as correções.

### Decisão provisória

Tiptap segue como candidato preferencial para aprovação do proprietário por menor chunk isolado e menor transferência/tempo mediano de abertura nas duas condições. O resultado não é suficiente para adoção definitiva: a suíte completa deve ser considerada integralmente aprovada somente se todos os testes passarem; syntax highlighting não foi comparado; teclado virtual/dispositivo físico e interação em 500 blocos no browser não foram comprovados; e a avaliação visual final ainda pertence ao proprietário. BlockNote permanece intacto como alternativa. AN.8 não foi iniciada.

## Refinamento visual comparativo pós-AN.7.3

**Data:** 14 de dezembro de 2026. O conteúdo das duas capturas veio da mesma fixture sintética, com viewports 1366×900 e 390×844, scroll no início e editor focado. Capturas reais do Chromium (não versionadas; diretório ignorado):

- Desktop: `nexus-frontend/test-results/an73-blocknote-desktop.png` e `nexus-frontend/test-results/an73-tiptap-desktop.png`.
- Mobile: `nexus-frontend/test-results/an73-blocknote-mobile.png` e `nexus-frontend/test-results/an73-tiptap-mobile.png`.

| Problema / causa | Correção | Evidência / regressão | Estado |
| --- | --- | --- | --- |
| Tiptap não oferecia placeholder contextual; o estilo antigo dependia do primeiro parágrafo e de atributo manual. | Usada a extensão oficial `Placeholder` de `@tiptap/extensions` 3.35.2, só no bloco atual e incluindo filhos. A decoração não é conteúdo serializado. | E2E verifica bloco vazio em documento preenchido, texto, remoção ao digitar, retorno ao apagar, abertura do comando `/` e estilo itálico/cor secundária. | Corrigido. |
| As medidas de título do BlockNote divergiam no mobile por CSS dirigido ao heading sem nível e elementos heading internos com tamanho próprio. | Seletores por nível e herança explícita; famílias Manrope/DM Sans, tamanhos, peso e line-height alinhados em CSS local dos editores. | O E2E compara estilos computados dos três níveis e parágrafo em desktop/mobile. H1/H2/H3: 32/26/21 px desktop e 26/22/18 px mobile; parágrafo 16 px. | Corrigido nos viewports avaliados. |
| Espaçamento de parágrafos, listas, checklist, citações, callouts, divisores e código era maior no Tiptap. | Regras locais foram compactadas usando o BlockNote como referência; sem reset ou alteração global. | Capturas lado a lado; Playwright percorre listas/checklist/callout/código e testes existentes cobrem serialização. | Alinhado visualmente; revisão em dispositivos físicos continua pendente. |
| Checklist e callout divergiam em alinhamento e preenchimento. | Layout do checklist mantém alvo de toque; callout usa ícone, borda lateral e padding compacto. | Oito testes axe passaram na execução serial; captura desktop e mobile usa os mesmos blocos. | Corrigido nos estados exercitados. |
| O indicador do Tiptap era uma linha verde longa nas bordas da área editável. | Indicador sutil inferior em foco visível, preservando navegação por teclado. | E2E acessa editor focado e axe não encontrou violação nos estados cobertos. | Corrigido; testes automatizados não substituem validação com teclado/leitor de tela real. |
| Capturas anteriores mostravam blocos de código vazios, sem provar perda de dados. | Fixture contém código preenchido; E2E também cria bloco vazio e digita nele, checa seletor de linguagem e cópia habilitada. | Teste verifica texto e quebras/indentação, além da suíte de adaptador. Os dados são temporários e não persistidos. | Não foi reproduzida perda; capturas antigas não permitem inferir se o texto foi removido durante uso manual. |

O pacote oficial `@tiptap/extensions` já existia no lockfile como dependência transitiva de Tiptap; foi declarado diretamente na versão 3.35.2 (MIT), sem alteração de versões transitivas. `npm ls @tiptap/extensions --depth=0` confirmou a resolução instalada. O placeholder exato em português é `Digite um texto ou pressione / para inserir um bloco...`; o menu `/` continuou operando e o placeholder não aparece no documento NEXUS exportado. Referência: [documentação oficial da extensão Placeholder](https://tiptap.dev/docs/editor/extensions/functionality/placeholder).

Em ambos os editores a largura máxima do documento é 860 px, centralizada dentro da página full bleed. As diferenças de organização de toolbar ainda são visíveis: no mobile, a toolbar Tiptap pode ocupar mais linhas que a compacta toolbar BlockNote. A equivalência visual agora cobre conteúdo, tipografia e espaços verificados; não significa identidade pixel a pixel entre bibliotecas.

**Validação desta revisão:** ESLint, typechecks (aplicação, Node/Vite e E2E), build de produção e Vitest passaram. Vitest: 193/193 em 40 arquivos; cobertura 88,58% linhas, 86,10% statements, 80,48% branches e 84,77% funções. Playwright serial: 46/46, inclusive oito testes axe; a transferência de liderança do FocusRuntime passou nesta execução. A instabilidade histórica sob execução completa/paralela permanece registrada: um passe não demonstra que a condição intermitente foi eliminada. O build combinado segue emitindo chunk BlockNote 697,36 kB, Tiptap 95,02 kB, chunk comum 348,38 kB e CSS dos editores 74,87/8,77 kB; Vite mantém aviso de chunk acima de 500 kB. A decisão de adoção permanece pendente do proprietário; não houve integração remota, persistência, alteração do contrato backend ou início da AN.8.

## Decisão do proprietário e consolidação — AN.7.3.B

Em 14/12/2026, o proprietário aprovou Tiptap como editor definitivo. A comparação tecnológica está encerrada; valores de builds duplos e conclusões anteriores à aprovação permanecem como registro histórico e foram supersedidos. BlockNote e seus componentes, adaptador, rota de demonstração e dependências exclusivas foram removidos. A demonstração ativa é `/notes/prototype`, sintética e sem persistência. A adoção não inicia AN.8.

### Bundle e benchmark atuais do Tiptap

O build combinado de produto (agora somente Tiptap) emitiu 1.372.284 B JS, 74.241 B CSS; gzip estimado local: 424.858 B e 13.836 B, respectivamente. O maior chunk é `NotesTiptapEditor` com 549.587 B (gzip calculado pelo build: 167,44 kB; cálculo local do arquivo: 165.372 B); o chunk principal tem 359.610 B. Vite mantém seu aviso de chunk acima de 500 kB.

Preview local do build de produção, Chromium 1366×768, documento sintético, cinco contextos/sessões frias por cenário, APIs simuladas. Interatividade foi definida como editor ProseMirror visível após abrir a demonstração; o marcador de syntax highlighting foi aferido separadamente. “Aquecido” significa segunda abertura no mesmo contexto SPA após o módulo estar carregado, não cache frio de disco.

| Cenário | TTI mediana (mín–máx) | JS transferido | CSS transferido | Requisições | Realce TS mediano (mín–máx) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sem limitação, frio | 854 ms (487–870) | 170.005 B | 3.052 B | 4 | 861 ms (497–875) |
| Sem limitação, reabertura aquecida | 47 ms (43–58) | 0 B | 0 B | 0 | 56 ms (47–65) |
| CPU 4×, RTT 100 ms, download 1,6 Mbps, frio | 1.644 ms (1.550–1.683) | 170.005 B | 3.052 B | 4 | 1.874 ms (1.781–1.959) |
| CPU 4×, RTT 100 ms, download 1,6 Mbps, reabertura aquecida | 92 ms (74–94) | 0 B | 0 B | 0 | 101 ms (84–113) |

As respostas da API foram simuladas para benchmark; o resultado não é integração real nem métrica de produção. O chunk principal e o editor são requisitados pela rota de protótipo, mas login/Dashboard não carregam a rota editor lazy. Nos cenários frios, a transferência observada do editor foi 165.672 B; chunk auxiliar 967 B; CSS do editor 3.052 B; chunk de gramática TypeScript 3.366 B. As gramáticas dos oito idiomas são importadas sob demanda. Medidas são da máquina/navegador local; não se mediu long task ou consumo de memória comparável. Não inferir LCP, INP ou RAM total.

### Validação após decisão

ESLint e os três typechecks passaram. Vitest **187/187**, 39 arquivos; cobertura 88,58% linhas, 86,10% statements, 80,48% branches e 84,77% funções. Playwright serial **45/45**, sem retries, 5 min 42 s; os oito casos axe passaram. Há avisos de ambiente/preload/Motion e `EBUSY` de watcher no encerramento; nenhuma falha final. O histórico de falha intermitente de transferência do FocusRuntime sob paralelismo permanece pendente, apesar do passe serial atual; AN.7.3.C continua responsável pela investigação. O Vite registra aviso de chunk grande.

Capturas Chromium sintéticas, não versionadas e disponíveis localmente: `nexus-frontend/test-results/an73b-tiptap-desktop.png`, `an73b-tiptap-contextual-toolbar.png`, `an73b-tiptap-link-popover.png`, `an73b-tiptap-command-menu.png`, `an73b-tiptap-command-menu-viewport-edge.png`, `an73b-tiptap-code.png`, `an73b-tiptap-focus-mode.png`, `an73b-tiptap-mobile.png`, `an73b-tiptap-mobile-insert-sheet.png`, `an73b-tiptap-mobile-placeholder.png`, `an73b-tiptap-mobile-code.png`.

A adoção não configura aprovação visual final: o proprietário ainda deverá revisar a interface. Emulação não valida teclado virtual, leitores de tela ou dispositivos físicos. Não houve API remota, autosave, importação, acesso/modificação de `nexus_notes` ou bancos, nem início da AN.8.
