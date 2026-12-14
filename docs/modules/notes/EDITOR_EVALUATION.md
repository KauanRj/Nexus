# Avaliação de bibliotecas para edição por blocos

> **Decisão do proprietário — AN.7.3.B:** Tiptap foi aprovado oficialmente como biblioteca definitiva da feature Notes. A comparação BlockNote/Tiptap foi encerrada. A análise abaixo é histórico da decisão; não representa seleção atual pendente. BlockNote e seus pacotes exclusivos foram removidos do produto. Persistência remota continua fora desta etapa.

**Etapa:** AN.3 — avaliação técnica e decisão de candidato para prototipação.
**Consulta de versões e documentação:** 12 de dezembro de 2026.
**Estado histórico AN.3:** BlockNote foi inicialmente aprovado para prototipação e prototipado na AN.7. O estado atual e a decisão definitiva AN.7.3.B estão registrados ao fim deste documento.

**Histórico AN.7.2 — 13/12/2026:** Tiptap 3.35.2 foi prototipado em paralelo
ao BlockNote, sem remover a implementação existente. A matriz inicial acima é
histórica e qualitativa; os resultados práticos, builds isolados, testes e
benchmarks equivalentes estão em
[EDITOR_COMPARISON.md](EDITOR_COMPARISON.md). Tiptap é agora o candidato
preferencial recomendado para a próxima decisão, principalmente pelo menor
chunk e abertura medida nesta configuração. Adoção definitiva aguarda avaliação
visual e aprovação do proprietário naquele momento; nenhuma integração remota foi iniciada.

**Histórico AN.7.3 — 13/12/2026:** as listas, checklists, controles de código,
callouts e estilos do Tiptap foram corrigidos e revalidados contra o BlockNote.
Builds isolados da mesma revisão mediram 4.983.476 B JS/135.231 B CSS para
BlockNote e 1.212.289 B JS/69.748 B CSS para Tiptap; a abertura fria limitada
teve medianas de 2.725 ms e 1.450 ms. O Tiptap continua candidato preferencial
pela evidência de carregamento e permanece com mais UI própria para manutenção.
Veja os dados completos, limites e estado da suíte na
[comparação AN.7.3](EDITOR_COMPARISON.md). O highlight de sintaxe não foi
instalado nem comparado devido à indisponibilidade do registro npm e permanece
como lacuna de equivalência. A decisão definitiva aguarda aprovação do
proprietário naquele momento; nenhum protótipo foi removido e AN.8 não começou.

## Resumo executivo

**Decisão atual AN.7.3.B:** Tiptap 3.35.2 está aprovado como editor definitivo por decisão do proprietário. BlockNote e pacotes exclusivos foram retirados. Persistência remota, importação e autosave continuam fora do escopo atual; AN.8 não foi iniciada. A revisão visual final pelo proprietário continua necessária.

**Recomendação original da AN.3 para protótipo (histórico):** **BlockNote**, condicionado à revisão das licenças
do conjunto exato de pacotes, à compatibilidade real com React 19.3.1/TypeScript
6.0.3 e à validação do seu CSS, portais, acessibilidade e bundle no NEXUS.
**Tiptap** é a alternativa recomendada caso o proprietário prefira uma base
MIT, headless e mais controlável, aceitando construir e manter mais interface e
comportamento de bloco. A instalação para prototipação ocorreu após aprovação
do proprietário. A seleção definitiva e a adoção em produto continuam pendentes;
a aprovação existente limita-se ao protótipo.

A pontuação é uma ferramenta de comparação, não benchmark nem certificação.
Os critérios de experiência, performance, acessibilidade e compatibilidade
precisavam de protótipo. Recursos listados pela documentação não significam que
estavam prontos, acessíveis ou incluídos gratuitamente em todos os pacotes.

## Contexto técnico do NEXUS

O frontend utiliza React/React DOM 19.3.1, TypeScript 6.0.3, Vite 8.4.0,
Tailwind CSS 4.3.5, Zustand 5.1.0 e Zod 4.6.7. `@tanstack/react-query` 5.108.7
está declarado, mas não há uso de `QueryClientProvider`, `useQuery` ou
`useMutation` no código atual. Motion, Lucide, rota lazy e infraestrutura
compartilhada de foco/BottomSheet já existem.

O NEXUS não possui uma abstração genérica própria de editor rico. O registro de
nota legado no frontend contém `id`, `content`, `createdAt` e `updatedAt`
opcional e permanece na chave versionada `nexus_notes`. AN.4 acrescentou as
entidades de persistência; AN.5 implementou serviços e endpoints REST. Na AN.7,
BlockNote 0.57.1 foi instalado e prototipado em rota isolada, sem persistência.
O resumo e os resultados desse ensaio estão em
[EDITOR_IMPLEMENTATION.md](EDITOR_IMPLEMENTATION.md).

## Versões observadas e fontes

As versões da tabela são a consulta comparativa histórica da AN.3, não uma
recomendação de atualização nem as versões atuais do lockfile. Na AN.7,
BlockNote 0.57.1 foi compilado no NEXUS com React 19.3.1, TypeScript 6 e Vite
8.4.2; a validação prática e suas limitações estão em
[EDITOR_IMPLEMENTATION.md](EDITOR_IMPLEMENTATION.md). Os demais candidatos não
foram prototipados neste repositório.

| Candidato | Pacote representativo / versão observada | Licença base observada | Observação |
| --- | --- | --- | --- |
| BlockNote | `@blocknote/core` e `@blocknote/react` 0.57.1 | MPL-2.0 | Pacotes principais estão em versão coordenada. Pacotes `@blocknote/xl-*` usam GPL-3.0 ou licença comercial; não são necessários para os requisitos do MVP examinados. |
| Tiptap | `@tiptap/react` 3.35.0 | MIT para o projeto open source | Extensões Pro/Cloud são distribuídas separadamente e podem exigir plano/licença. |
| Lexical | `lexical` e `@lexical/react` 0.54.0 | MIT | Os pacotes `@lexical/*` precisam permanecer alinhados na mesma versão. |
| Plate | `platejs` 53.5.7 estável | MIT | 54.0.0-beta estava publicado como beta durante a consulta; não foi tratado como versão estável. UI de registry pode incluir componentes marcados Premium. |
| Editor.js | `@editorjs/editorjs` 2.31.7 | Apache-2.0 para o núcleo | Cada ferramenta de bloco é um pacote independente; licença, manutenção e dependências devem ser auditadas individualmente. |

Fontes de versão/licença: [BlockNote no npm](https://www.npmjs.com/package/@blocknote/core),
[licença e exceções XL do BlockNote](https://github.com/TypeCellOS/BlockNote/blob/main/LICENSE.txt),
[Tiptap React no npm](https://www.npmjs.com/package/@tiptap/react),
[extensões Pro do Tiptap](https://tiptap.dev/docs/guides/pro-extensions),
[Lexical React no npm](https://www.npmjs.com/package/@lexical/react),
[Plate no npm](https://www.npmjs.com/package/platejs),
[licença do Plate](https://github.com/udecode/plate/blob/main/LICENSE),
[Editor.js no npm](https://www.npmjs.com/package/@editorjs/editorjs) e
[repositório oficial do Editor.js](https://github.com/codex-team/editor.js).

O campo `license` do pacote base não substitui inventário de dependências
transitivas, ferramentas, fontes, componentes copiados ou plugins. Antes de
qualquer adoção, a versão exata e a árvore completa deverão ser inspecionadas
no lockfile criado em mudança aprovada. Este documento não é parecer jurídico.

## Comparação de recursos

Legenda: **incluído** significa recurso descrito na documentação do núcleo ou
kit open source; **com extensão** exige pacote/componente adicional; **custom**
significa que o produto deverá implementar a experiência; **não verificado**
significa que as fontes consultadas não bastam para afirmar disponibilidade ou
qualidade.

| Área | BlockNote | Tiptap | Lexical | Plate | Editor.js |
| --- | --- | --- | --- | --- | --- |
| Modelo de blocos | Núcleo block-based com schema extensível. | ProseMirror com nodes/marks; experiência de blocos é montada pela aplicação. | Nodes/Extensions; modelo flexível, UI e interações são compostas. | Slate/Plate com plugins por capacidade e kits UI opcionais. | Blocos JSON com tools separados. |
| Parágrafo, headings, listas e citação | Blocos padrão. | StarterKit open source cobre os tipos comuns. | Extensões oficiais para rich text/listas; composição necessária. | Plugins para blocos básicos, headings, lista e blockquote. | Tools oficiais/comunitárias por pacote; verificar licença de cada uma. |
| Checklist | Bloco padrão de checklist. | Task list/task item open source, fora do StarterKit básico. | List extension pode representar checklist; configurar o node/estado. | Plugin de lista/todo; kit e UI são compostos. | Checklist tool separado. |
| Código / syntax highlighting | Bloco de código padrão; syntax highlighting opcional por pacote `@blocknote/code-block`. | Code block no StarterKit; highlighting via extensão/biblioteca adicional. | Code node/extension; tema e linguagem customizáveis. | Plugin de code block; highlighting e controles exigem kit/extensão. | Tool de código separado; destacar sintaxe requer tool/dependência adicional. |
| Callout | Custom block React + item de slash menu customizado. | Node custom. | Node/extension custom. | Plugin de callout disponível no ecossistema; interface conforme registry/customização. | Tool custom. |
| Menu `/` | Suggestion/slash menu incorporado e configurável; custom items suportados. | Sugestão/comando custom; documentação consultada descreve slash menu como experimental/custom, não extensão oficial base pronta. | Typeahead/plugin custom. | Slash command plugin disponível; UI do menu pode ser kit/registry. | Toolbox de inserção por bloco; não equivale automaticamente ao menu `/` requerido. |
| Formatação, Markdown, undo/redo | Toolbar e conversão; Markdown import/export pode ser lossy; undo/redo na API. | Marks e input rules no StarterKit; undo/redo incluídos; Markdown em pacote/capacidade separada e conversões precisam de teste. | Marks, history e Markdown/HTML/JSON por extensões oficiais. | Plugins marks/autoformat/history e Markdown de acordo com kits configurados. | Inline tools e APIs variam; undo/redo aparece como item de roadmap do projeto consultado. |
| Reordenação | Side menu/drag; ações alternativas do NEXUS ainda seriam necessárias. | Extension/UI de drag handle, muitas opções são composicionais. | Drag e custom node interaction precisam de implementação. | Plugin de drag/drop e block selection. | Reordenação de blocos pela interface do núcleo/toolbox. |
| Importação/exportação | JSON nativo do editor; Markdown/HTML disponíveis com perdas e limites documentados. | JSON ProseMirror e HTML; conversores Markdown por extensão. | JSON/HTML/Markdown com extensões; formato JSON usa nodes do próprio Lexical. | JSON Plate; HTML/Markdown/DOCX por plugin/conversor com política de perdas. | JSON limpo do documento; conversão externa é responsabilidade do app/tools. |
| Visual / Tailwind | UI pronta por variantes Mantine/Ariakit/shadcn; tema e componentes personalizáveis. A variante shadcn exige adaptação de classes/portais. | Headless: liberdade alta, mas UI completa fica com o NEXUS. | Headless: liberdade alta e maior responsabilidade de compor a UI. | Framework e kits flexíveis; UI de exemplo pode ser copiada e adaptada. | Interface própria por CSS/tools; integração React é imperativa e pode demandar wrapper. |
| Mobile e acessibilidade | Toolbar muda para posição acima do teclado virtual em touch segundo docs. Isso não comprova teclado virtual ou leitores de tela reais. | Dependem das extensões/toolbar montadas; testar caret, foco e mobile. | Documenta modelo de teclado/acessibilidade e hooks, mas custom nodes/toolbar seguem responsabilidade da aplicação. | Plugins e exemplos oferecem padrões, mas o kit final precisa de validação. | Suporte mobile/narrow aparece em releases, mas acessibilidade do conjunto de tools não é uniforme/verificada aqui. |
| Dependências/performance | React editor traz Tiptap/ProseMirror, Floating UI, emoji/UI e outros pacotes; custo exato desconhecido. | Core modular, mas cada extensão e toolkit acrescenta dependência; bundle final não medido. | Núcleo modular, contudo o pacote React publica vários pacotes `@lexical/*`; alinhar versões e importar só o necessário. | Muitos pacotes por função; copiar UI ou instalar kits amplos pode aumentar bastante o grafo. | Núcleo possui poucas dependências diretas observadas; tools adicionais elevam a árvore. Nenhum bundle comparável foi medido. |

As fontes oficiais que sustentam capacidades incluem: [BlockNote: custom blocks](https://www.blocknotejs.org/docs/features/custom-schemas/custom-blocks),
[BlockNote: UI/touch](https://www.blocknotejs.org/docs/react/components),
[BlockNote: code blocks](https://www.blocknotejs.org/docs/features/blocks/code-blocks),
[BlockNote: Markdown](https://www.blocknotejs.org/docs/features/import/markdown),
[BlockNote: shadcn](https://www.blocknotejs.org/docs/getting-started/shadcn),
[Tiptap: extensions](https://tiptap.dev/docs/editor/core-concepts/extensions),
[Tiptap: listas/task list](https://tiptap.dev/docs/editor/extensions/lists),
[Tiptap: React](https://tiptap.dev/docs/editor/getting-started/install/react),
[Lexical: React](https://lexicaljs.com/docs/getting-started/react),
[Lexical: teclado/acessibilidade](https://lexicaljs.com/docs/concepts/keyboard-accessibility),
[Lexical: serialização](https://lexicaljs.com/docs/serialization/),
[Plate: plugins](https://platejs.org/docs/plugins),
[Plate: slash commands](https://beta.platejs.org/docs/slash-command),
[Plate: instalação manual](https://platejs.org/docs/installation/manual),
[Editor.js: ferramentas](https://github.com/codex-team/editor.js/blob/next/docs/tools.md) e
[Editor.js: uso e teclado](https://github.com/codex-team/editor.js/blob/next/docs/usage.md).

## Matriz de decisão ponderada

Escala: 0 = inadequado/não há evidência; 1 = fraco; 2 = abaixo do necessário;
3 = atende com trabalho ou incerteza relevante; 4 = atende bem com validações;
5 = aderência forte comprovada na documentação. Pontuação é qualitativa e
baseada nas capacidades e ressalvas acima. **Performance e acessibilidade não
foram medidas no NEXUS**, então nenhuma nota nesses itens representa medição.

| Critério | Peso | BlockNote | Tiptap | Lexical | Plate | Editor.js |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Aderência aos RFs | 25% | 5 | 4 | 4 | 4 | 3 |
| Compatibilidade técnica | 15% | 4 | 4 | 4 | 4 | 3 |
| Personalização visual | 15% | 4 | 5 | 5 | 4 | 3 |
| Performance | 10% | 3 | 3 | 4 | 3 | 4 |
| Acessibilidade e mobile | 10% | 4 | 3 | 4 | 4 | 3 |
| Manutenibilidade | 10% | 4 | 4 | 4 | 3 | 3 |
| Licenciamento | 10% | 3 | 5 | 5 | 5 | 5 |
| Extensibilidade | 5% | 5 | 5 | 5 | 5 | 4 |
| **Total ponderado (0–5)** | **100%** | **4.10** | **4.10** | **4.30** | **3.95** | **3.35** |

Cálculo = soma de `nota × peso`. Totais reproduzem a soma, mas não indicam
precisão empírica. Lexical tem maior total aritmético por composição, licença e
documentação de teclado; isso não representa menor custo para entregar os RFs:
a experiência block-first, menu `/` e UI ainda precisam ser construídos.
BlockNote recebe recomendação de protótipo pela aderência imediata ao requisito
block-first da AN.1/AN.2. A recomendação não é uma decisão automática da matriz.

### Justificativas das notas

- **BlockNote (5, 4, 4, 3, 4, 4, 3, 5):** 5 em RFs porque oferece editor
  block-based React com blocos, `/`, toolbar, undo/redo e custom blocks; 4 em
  compatibilidade por ser React/TypeScript, mas sem validação nas versões exatas
  do NEXUS; 4 visual por temas e componentes customizáveis, com CSS/portais a
  integrar; 3 performance pela árvore editor/ProseMirror sem build medido; 4
  acessibilidade/mobile pela toolbar touch documentada, sem leitor de tela ou
  dispositivo verificado; 4 manutenção por releases e APIs documentadas, com
  versões coordenadas a acompanhar; 3 licença por MPL-2.0/XL GPL ou comercial e
  auditoria transitiva necessária; 5 extensibilidade por custom blocks React e
  schema.
- **Tiptap (4, 4, 5, 3, 3, 4, 5, 5):** 4 RF porque marks/nodes são open source,
  mas blocos/callout/menu `/` exigem trabalho; 4 compatibilidade por exemplo
  React oficial sem teste da versão exata; 5 visual por ser headless; 3
  performance sem medição e dependências variáveis; 3 acessibilidade/mobile
  dependem da UI a montar; 4 manutenção por ecossistema/documentação e extensões
  a acompanhar; 5 MIT para núcleo open source, sem extensão Pro necessária ao
  MVP conhecido; 5 nodes/marks/commands customizáveis.
- **Lexical (4, 4, 5, 4, 4, 4, 5, 5):** 4 RF por nodes/extensões ricos mas
  maior composição de UI; 4 compatibilidade React oficial/TS com React 18+
  suportado na linha observada, sem build local; 5 visual por controle de
  rendering; 4 performance pelo core modular e foco declarado sem medição do
  NEXUS; 4 acessibilidade pela documentação de teclado/ARIA, com custom nodes e
  touch ainda a validar; 4 manutenção por projeto ativo e contratos de teclado,
  com releases frequentes e versões alinhadas; 5 MIT; 5 extensibilidade.
- **Plate (4, 4, 4, 3, 4, 3, 5, 5):** 4 RF pelo ecossistema de plugins, com
  configuração/kits; 4 compatibilidade React/TypeScript documentada, sem teste
  das versões do NEXUS; 4 visual por componentes adaptáveis/copiáveis; 3
  performance por conjunto de plugins não medido; 4 acessibilidade por
  plugins de teclado/menu, sem comprovação assistiva; 3 manutenção pela
  superfície grande e evolução de APIs; 5 MIT no framework base, com Premium/
  registry exigindo checagem por peça; 5 extensibilidade.
- **Editor.js (3, 3, 3, 4, 3, 3, 5, 4):** 3 RF porque JSON por bloco se alinha
  ao modelo, mas rich text contínuo, `/`, atalhos e undo/redo exigem mais
  trabalho; 3 compatibilidade por tipos TS e integração imperativa em React; 3
  visual por depender do CSS/tools; 4 performance pelo núcleo enxuto observado,
  ainda sem bundle com tools; 3 acessibilidade/mobile por depender de cada tool;
  3 manutenção pela heterogeneidade das tools e roadmap; 5 Apache-2.0 no núcleo
  sujeito às licenças das tools; 4 customização por plugins.

### Recomendação proposta: BlockNote

Validar `@blocknote/core`, `@blocknote/react` e a opção de UI adequada ao NEXUS
num protótipo descartável/não persistente. O editor já trabalha por blocos,
oferece blocos de texto/lista/checklist/código, menu de sugestão `/`, blocos
customizados, toolbar e undo/redo. Importação/exportação JSON é o caminho fiel;
Markdown/HTML são formatos de interoperabilidade com possíveis perdas. Os
requisitos cobertos diretamente reduzem a quantidade de comportamento básico a
implementar.

**Condições para aprovar:** confirmar MPL-2.0 e obrigações de distribuição;
evitar pacotes XL GPL-3.0 sem decisão/licença comercial; auditar licenças
transitivas; verificar `peerDependencies` da versão exata com React 19.3.1;
compilar com TS 6; adaptar fontes/tokens Dark Emerald; testar componentes de
UI, portal/overlay, foco compartilhado, leitura por teclado, mobile, IME,
teclado virtual e axe; medir chunk da rota; validar serialização e migração de
conteúdo. A variante shadcn documentada pressupõe componentes compatíveis e
faz ressalvas a portais em alguns dropdowns/popovers/selects, portanto não se
deve presumir integração transparente com o `BottomSheet` do NEXUS.

Componentes comerciais não são necessários para a lista de requisitos do MVP
consultada. Recursos `xl-*` são exceção de licença (GPL-3.0 ou comercial), não
devem entrar por transitividade/experimento sem revisão deliberada.

### Alternativa: Tiptap

Escolher Tiptap se a prioridade for MIT, controle integral do visual e formato
base ProseMirror, com aceitação de implementar schema por blocos, callout,
menu `/`, toolbar, menus de bloco e layout mobile. O StarterKit cobre muitos
marks/nodes e undo/redo; TaskList é uma extensão open source à parte. Não
presumir slash menu oficial pronto: a documentação consultada descreve o padrão
como custom/experimental. Extensões Pro/Cloud são outra linha de licenciamento
e não são necessárias para o escopo MVP conhecido.

### Parecer sobre os demais candidatos

- **Lexical:** alternativa tecnicamente séria quando se quer controle amplo,
  arquitetura extensível, serialização e recursos explícitos de acessibilidade
  de teclado. Exige compor mais UI e nodes; versões de `lexical` e `@lexical/*`
  devem ser mantidas alinhadas. Selecionar apenas após protótipo de editor
  block-first e análise de tamanho real.
- **Plate:** oferece plugins/kits ricos, Slash Command, callout, code/list e
  serialização. Cresce por diversos pacotes; exemplos/registry não equivalem a
  um pacote de interface única e algumas peças aparecem como Premium. Bom
  candidato se o NEXUS quiser uma plataforma composicional e aceitar maior
  montagem/manutenção.
- **Editor.js:** formato JSON de blocos e tools isolados são atrativos, mas
  experiência de texto rico contínuo, atalhos, undo/redo e integração React
  exigem composição maior. A lista de tools tem licenças/manutenção próprias;
  o core sozinho não cobre os RFs. Não é a recomendação para este editor.

## Dependências, bundle e migração

Não há números comparáveis de bundle produzidos por esta auditoria. Análises
estáticas e número de dependências não substituem build do NEXUS. Qualquer
protótipo deve:

1. carregar a rota de Anotações e a biblioteca apenas por `React.lazy`/import
   dinâmico;
2. separar UI do editor e destaque de sintaxe opcionais, sem dezenas de chunks;
3. comparar JS bruto/gzip, maior chunk, CSS e rota Login/Dashboard/Anotações
   contra o baseline em `docs/PERFORMANCE_BASELINE.md`;
4. inspecionar árvore transitiva e licenças do lockfile antes de adoção;
5. testar importação/exportação de amostras anonimizadas do modelo legado;
6. manter um adaptador interno do formato de documento. Não expor tipo de
   biblioteca em contratos REST, schemas do domínio nem persistência histórica.

Migração deve ser orientada pelo formato canônico versionado da aplicação e
por conversores com diagnóstico. Nenhuma biblioteca oferece conversão sem
perdas entre todos os formatos. A compatibilidade precisa ser testada por
fixtures de cada versão e preservar conteúdo se um bloco não puder ser
representado.

## Decisões que exigem aprovação

1. BlockNote aprovado como candidato principal para prototipação; instalar
   somente após plano de protótipo revisado, sem considerar isso adoção definitiva.
2. Aprovar a alternativa Tiptap ou outra após resultados do protótipo.
3. Confirmar interpretação/obrigações MPL-2.0 e pacotes adicionais; a licença
   do próprio NEXUS segue indefinida.
4. O envelope JSONB canônico versão 1 foi definido na AN.4; schema completo dos
   blocos e política de conversão precisam ser alinhados na AN.5/AN.7.
5. Aprovar extensões e recursos que afetem licenças, bundle ou envio de conteúdo
   a serviço externo.

Até aprovação da adoção definitiva, não adicionar pacote nem alterar lockfile e
não afirmar compatibilidade executada. Próximos passos técnicos: contratos da
API na AN.5 e validar o protótipo antes de integrar o editor.
