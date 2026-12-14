# Comparação prática: BlockNote e Tiptap (AN.7.2)

**Data de referência:** 13 de dezembro de 2026
**Escopo:** provas de conceito locais com documentos sintéticos. Nenhuma biblioteca foi adotada definitivamente; nenhuma nota real foi alterada e não houve persistência remota.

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
| Tiptap | 1.210.837 / 377.235 bytes | 428.212 / 135.390 bytes | 67.866 / 12.820 bytes | 359.610 bytes (chunk base compartilhado) |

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
