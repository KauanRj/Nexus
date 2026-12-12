# NEXUS — baseline de acessibilidade (etapa 8.1)

Data: 11/12/2026. Auditoria referenciada à WCAG 2.2 nível AA. Este documento
registra evidências e recomendações; não declara conformidade integral.
Nenhuma correção de produto, mudança de paleta ou dependência foi feita nesta
etapa.

## Escopo e metodologia

Foram examinados os seguintes fluxos e componentes:

- Login e formulário de autenticação.
- Shell autenticado, cabeçalho desktop/mobile, navegação principal e inferior,
  mega menus, saudação e Dashboard.
- Widgets de resumo, tarefas, hábitos, agenda, Foco, anotações e projetos.
- Busca global/Command Palette, FAB e ações rápidas.
- Formulários de tarefa, hábito, evento, projeto e captura rápida; personalização
  do Dashboard; Bottom Sheets e confirmação de exclusão de projeto.
- Feedback de validação, persistência, carregamento, estados vazios e movimento
  reduzido.

Inspeção de código em `nexus-frontend/src`, incluindo semântica HTML, headings,
landmarks, labels, roles, foco, atalhos e tokens de cor. No Chromium headless
local, contexts limpos e respostas API simuladas, foram inspecionados Login,
Dashboard, busca aberta e formulário de tarefa em Bottom Sheet a 320×568. Um
scanner temporário de DOM verificou nomes heurísticos de controles, IDs
duplicados e elementos interativos aninhados; a árvore completa de
acessibilidade foi consultada via Chrome DevTools Protocol. O scanner temporário
foi removido após a coleta. A suíte E2E existente cobre também reflow, scale,
FAB, navegação e folhas em viewports móveis; emulação não substitui aparelho
físico.

O `package.json` não declara `axe-core` nem `@axe-core/playwright`, e não há
Lighthouse instalado. Não foram adicionados pacotes. A árvore CDP apresenta
semântica exposta ao Chromium, mas não é um motor de regras WCAG. As verificações
de DOM são heurísticas próprias e não equivalem a uma varredura axe.

## Resultados observados

### Semântica e nomes

- Login expõe um `main`, um `h1` e um `h2`. Os erros de email e senha são
  associados aos campos com `aria-invalid`/`aria-describedby`; falhas de login
  usam `role="alert"`.
- Dashboard expõe `header`, `nav` e `main`; há `h1` para saudação, `h2` para
  visão geral/agenda e `h3` para os cards e seções. Alguns widgets têm headings
  `h2` e `h3` em sequência coerente; títulos repetidos em cards independentes
  não foram tratados como erro.
- Cabeçalhos e ações principais têm nomes acessíveis. Busca, botão de perfil,
  controles de concluir/excluir, seletor de cores, ações do FAB e navegação
  inferior nomeiam botões de ícone. Progresso de tarefas e projetos tem role e
  valor. Preferências usam `switch` com nome e estado; mover para cima/baixo
  oferece alternativa por teclado ao arraste desktop.
- Nos quatro estados observados (Login, Dashboard, busca e Bottom Sheet), o
  scanner encontrou **0 controles visíveis sem nome pelo critério heurístico**,
  **0 IDs duplicados** e **3 ocorrências de controle interativo aninhado** no
  mesmo padrão de `TaskList` (cada botão de tarefa contém um `span role="button"`).
  A árvore CDP também mostrou zero nós de botão sem nome nesses estados. Estes
  zeros são apenas resultados dos estados amostrados, não uma prova de AA.
- Mega menus são abertos por botões disclosure (`aria-expanded`, `aria-haspopup`)
  e fecham com Escape/clique externo. Navegação por Tab pode percorrer as opções;
  não há modelo de `menu` com setas, o que é aceitável para conteúdo de disclosure,
  mas a sequência completa ainda precisa ser validada com teclado e leitor de tela.
- Ações de destino ainda indisponíveis aparecem desabilitadas em vez de abrir
  páginas fictícias. O botão “Ver tarefas” do resumo, porém, continua sendo um
  botão com nome sem ação configurada, gerando uma expectativa que não se cumpre.

### Teclado, foco e diálogos

- A busca implementa foco inicial, ciclo de Tab/Shift+Tab, setas para resultados,
  Enter, Escape e restauração do foco. O atalho Ctrl+K e o fechamento Escape
  foram exercitados no Chromium.
- BottomSheet implementa foco inicial, contenção por Tab nos extremos, Escape,
  clique externo e restauração/fallback de foco. O fluxo de tarefa em viewport
  320×568 abriu e fechou por Escape. O FAB e ações rápidas também receberam foco
  e foram abertos no teste do navegador.
- Os mega menus e o menu popover do perfil fecham com Escape e clique externo;
  por não serem diálogos modais, não retêm foco. O Bottom Sheet de perfil usa o
  mecanismo comum de foco.
- A confirmação de exclusão em `ProjectsCard` declara `role="dialog"` e
  `aria-modal="true"`, mas não move o foco ao abrir, não contém Tab e não o
  restaura ao fechar. O hook usado apenas descarta a camada em Escape/clique
  fora. O foco pode permanecer no controle subjacente e sair da camada modal.
  É a principal barreira de teclado identificada.
- Inputs das telas de tarefa/hábito/projeto têm labels visíveis. O formulário de
  evento usa `aria-label` e placeholder como identificação, sem labels visíveis
  persistentes nem indicação `required`; não há descrição de quais campos são
  obrigatórios antes de o botão de envio ficar desabilitado.
- Não foi feita uma avaliação humana completa com NVDA, Narrator, VoiceOver ou
  outro leitor de tela. A ordem Tab completa e todos os estados de foco em cada
  overlay permanecem pendentes de validação manual.

### Contraste

Rácios calculados a partir dos valores sRGB declarados em `src/index.css`, com a
fórmula WCAG para cores sólidas. A composição de transparências/gradientes pode
alterar o resultado; as amostras abaixo identificam os tokens mais relevantes.

| Primeiro plano / fundo | Contraste | Referência AA | Resultado da amostra |
|---|---:|---:|---|
| `#EDEDED` / `#101010` | 16,25:1 | 4,5:1 texto comum | Passa |
| `#A3A3A3` / `#101010` | 7,54:1 | 4,5:1 texto comum | Passa |
| `#737373` / `#101010` | 4,01:1 | 4,5:1 texto comum | Falha |
| `#737373` / `#171717` | 3,78:1 | 4,5:1 texto comum | Falha |
| `#10B981` / `#101010` | 7,50:1 | 4,5:1 texto comum | Passa |
| `#059669` / `#101010` | 5,05:1 | 4,5:1 texto comum | Passa |
| `#EF4444` / `#101010` | 5,06:1 | 4,5:1 texto comum | Passa |
| `#FFFFFF` / `#EF4444` | 3,76:1 | 4,5:1 texto comum | Falha |
| `#262626` / `#101010` (borda) | 1,26:1 | 3:1 quando delimita controle | Falha se necessária para identificar o campo |

O token `subtle`/placeholder em `#737373` é usado em textos pequenos e em
campos sobre fundo background/surface. O botão “Excluir projeto” combina texto
branco pequeno e fundo `red-500` (`#EF4444`). Campos usam bordas discretas de
baixo contraste; os labels ajudam a identificar a finalidade, mas a borda pode
ser a única indicação do limite visual do input. O anel `ring-primary/50` é
semitransparente; a composição aproximada de 50% sobre `#171717` fica em torno
de 2,66:1, abaixo de 3:1 para indicador não textual quando esse limite for
necessário para perceber o foco. O outline global verde sólido tem contraste
alto, porém classes locais que aplicam `outline-none` deixam o ring semitransparente
como indicador. Recomenda-se validar com cor final renderizada e revisar o
indicador de foco sem mudar a paleta nesta etapa.

Informações importantes geralmente não dependem só de cor: conclusão de tarefa
tem estado `aria-pressed` e texto tachado/ícone, progresso tem valores
numéricos, seleção de cor tem rótulo e estado pressionado, e erros/sucesso têm
mensagem textual. Estados coloridos ainda devem ser conferidos em escala de
cinza e alto contraste na etapa corretiva.

### Formulários, feedback e conteúdo dinâmico

- Erros de login identificam os campos e são anunciados. Erros de persistência
  usam `role="alert"`/`aria-live="assertive"`; rota e captura rápida têm
  `role="status"`; os formulários permanecem abertos quando há falha conforme
  a camada `DataResult`.
- Tarefa, hábito e projeto têm labels/required ou controles nomeados e alvos
  maiores no mobile. Evento é a exceção descrita acima. Captura rápida usa
  textarea com nome acessível, permite linhas e anuncia o estado de sucesso.
- O timer mostra o valor `mm:ss` como texto comum sem `aria-live`, o que evita
  anúncio a cada segundo. A mensagem “Sessão concluída!” também não está em uma
  região de status dedicada; um leitor de tela pode não receber anúncio da
  conclusão sem consultar novamente o card.
- Carregamento de rota usa `role="status"` e `aria-live="polite"`. Indicadores
  decorativos usam `aria-hidden` em componentes examinados. Não foi observada
  dependência de hover para ações essenciais; hover acrescenta estilo, enquanto
  os controles permanecem acionáveis por toque/teclado.

### Mobile e movimento

- O Chromium foi emulado a 320×568, DPR 1 e `hasTouch`; não houve aparelho
  físico. O Bottom Sheet de tarefa abriu, exibiu os controles nomeados e fechou
  com Escape. A navegação inferior tem landmark `nav` nomeado. Os E2E existentes
  verificam escala e layout em viewports de 320, 360, 390 e 430 CSS px, além de
  FAB/Bottom Sheet em emulação de toque.
- Há alvos de 44 px nos campos, ações do FAB e muitos controles mobile. Alguns
  botões de edição/exclusão do card têm 32×32 px; excedem o mínimo AA de 24×24
  CSS px em cenário sem sobreposição, mas ficam abaixo da recomendação de alvo
  confortável de 44 px. Não foi identificada rolagem horizontal no teste
  estrutural já existente para as larguras-alvo. Zoom do navegador não é
  bloqueado pelo meta viewport.
- `MotionConfig reducedMotion="user"` e a regra CSS `prefers-reduced-motion`
  permanecem ativos. O E2E de movimento reduzido exercita FAB e Bottom Sheet.
  Animação contínua em loop não foi observada nos fluxos; o Pomodoro atualiza o
  número a cada segundo, mas não anuncia cada tick por live region.

## Achados priorizados

| Prioridade | Componente / arquivo | Critério relacionado | Evidência e impacto | Recomendação | Etapa |
|---|---|---|---|---|---|
| **P1** | `TaskList` — `nexus-frontend/src/features/tasks/components/TaskList.tsx:12-52` | 4.1.2 Name, Role, Value; 2.1.1 Keyboard; estrutura HTML interativa | O botão de concluir contém outro controle `span role="button"` para excluir. Chromium encontrou 3 ocorrências nos dados sintéticos. Árvore e teclado podem interpretar a ação aninhada de forma inconsistente; Enter/Space propaga comportamento especial. | Separar os dois botões como irmãos, cada um com nome/estado e alvo próprio. | 8.2 |
| **P1** | Confirmação de exclusão — `nexus-frontend/src/features/dashboard/components/ProjectsCard.tsx:128-165` | 2.4.3 Focus Order; 2.4.11 Focus Not Obscured (Minimum); 2.1.2 No Keyboard Trap; 4.1.2 | Declara diálogo modal, mas não foca o painel/ação, não contém foco nem o restaura. Usuário de teclado/leitor de tela pode permanecer atrás do overlay e ativar conteúdo de fundo. | Reutilizar a infraestrutura de diálogo/BottomSheet ou adicionar foco inicial, contenção, inert/isolamento do fundo e restauração. | 8.2 |
| **P2** | Textos sutis — `nexus-frontend/src/index.css:27,63`; usos em Agenda, Login, pesquisa, widgets e formulários | 1.4.3 Contrast (Minimum) | `#737373` tem 4,01:1 em `#101010` e 3,78:1 em `#171717`, abaixo de 4,5:1. Afeta placeholders, instruções e textos secundários pequenos. | Rever usos e opacidades/tamanho, preservando o sistema visual; validar estados reais antes de mudar tokens. | 8.2 |
| **P2** | Ação destrutiva de projeto — `nexus-frontend/src/features/dashboard/components/ProjectsCard.tsx:164` (e conferir `NoteActionsMenu.tsx`) | 1.4.3 Contrast (Minimum) | Texto branco pequeno sobre `#EF4444`: 3,76:1. A ação de excluir fica abaixo do contraste AA de texto comum. | Ajustar combinação de texto/fundo ou tamanho/peso sem depender apenas de cor. | 8.2 |
| **P2** | Campos do evento — `nexus-frontend/src/features/agenda/components/AgendaEventForm.tsx:24-30` | 3.3.2 Labels or Instructions; 1.3.1 Info and Relationships | Campos têm `aria-label`, então nomes programáticos existem, mas placeholders são a única indicação visual e desaparecem ao digitar; obrigatoriedade não é exposta por label/required e o submit apenas fica desabilitado. | Incluir labels persistentes e indicação/descrição acessível dos campos obrigatórios e do motivo de bloqueio. | 8.2 |
| **P2** | Progresso do Foco — `nexus-frontend/src/features/dashboard/components/FocusCard.tsx:108-116,163-171` | 4.1.3 Status Messages; 1.3.1 Info and Relationships | O progresso visual não expõe `progressbar`/valor, e conclusão não é região de status. O número de segundos não é anunciado, o que evita ruído, mas a conclusão pode passar despercebida por leitor de tela. | Expor o progresso de forma não ruidosa e anunciar somente transições relevantes, como sessão concluída. | 8.2 |
| **P2** | Foco dos campos e bordas — `nexus-frontend/src/index.css:178-185`; forms com `focus-visible:ring-primary/50` | 1.4.11 Non-text Contrast; 2.4.7 Focus Visible | Borda `#262626` contra `#101010` é 1,26:1. Ring primário a 50% fica aproximadamente 2,66:1 sobre surface; em inputs com `outline-none`, pode não atingir 3:1 para indicar o limite/estado. | Medir estados renderizados, reforçar indicador/borda por opacidade ou espessura sem mudar a paleta principal. | 8.2 |
| **P2** | Botão “Ver tarefas” — `nexus-frontend/src/features/dashboard/components/TaskSummaryCard.tsx:33-37` | 2.1.1 Keyboard; 4.1.2 | Controle nomeado e focável, mas sem ação/handler, criando promessa de navegação sem resultado. | Remover comportamento de botão até existir destino real, ou conectá-lo a ação existente sem rota fictícia. | 8.2 |
| **P3** | Atalho Ctrl/Command+K — `nexus-frontend/src/features/dashboard/hooks/useGlobalSearchShortcut.ts:4-7` | 2.1.4 Character Key Shortcuts | O atalho ignora o elemento ativo e intercepta Ctrl/Command+K mesmo em input/textarea. Pode conflitar com atalhos do navegador/editor e com fluxo de digitação; não foi encontrado editor rico atual. | Considerar ignorar campos editáveis ou permitir desativar/remapear o atalho, preservando Ctrl+K como ação padrão. | 8.3 |
| **P3** | Alvos de toque pequenos — `ProjectList.tsx:55-56`, `TaskList.tsx:42-50`, `FocusCard.tsx:146-158` | 2.5.8 Target Size (Minimum) | Controles de 32–40 px em algumas listas/cards passam o mínimo AA de 24 px, mas podem ser difíceis para usuários com baixa destreza; espaçamento entre alvos varia. | Considerar alvos de 44×44 px nos controles mais frequentes sem alterar densidade do desktop. | 8.4 |

Não foi classificado P0. Não houve análise integral com leitor de tela, browser zoom manual nem ferramenta axe; ausência de P0 nesta inspeção não significa ausência de bloqueios em outras combinações.

## Plano recomendado — etapas 8.2 a 8.7

1. **8.2 — barreiras AA prioritárias:** separar controles de tarefa; corrigir foco/modal da exclusão; contrastes de texto, foco, bordas e ação destrutiva; labels/required do evento; status de conclusão; remover ou implementar ação inerte do resumo. Cada correção deve ter teste por teclado/leitor de tela e regressão visual.
2. **8.3 — atalhos e navegação:** revisar Ctrl/Command+K em campos editáveis, sequência Tab/Shift+Tab, disclosure dos mega menus e restauração de foco com teclado e tecnologia assistiva.
3. **8.4 — alvos, reflow e orientação:** avaliar todos os controles de 24–44 px e spacing, orientação portrait/landscape, zoom até 400%/reflow, teclado virtual e safe areas em navegador e aparelho físico.
4. **8.5 — diálogo e conteúdo dinâmico:** validar foco/semântica dos overlays, mensagens persistência/erro/sucesso, preferência de movimento reduzido e timer com leitores de tela, sem anúncios por segundo.
5. **8.6 — automação acessível:** avaliar adicionar `@axe-core/playwright` compatível como dependência de desenvolvimento se custo/benefício for confirmado; criar scans por rota e estados de diálogo, tratar violações com revisão humana e acompanhar falsos positivos.
6. **8.7 — validação manual consolidada:** testar Chrome/NVDA e Edge/Narrator no Windows, mobile com leitor de tela nativo em dispositivo real, alto contraste, zoom/reflow e uma revisão WCAG manual. Relatar critérios verificados, exceções e evidências; não declarar conformidade apenas pelo scanner.

## Limitações

- Testes em Chromium headless e emulação mobile, não em aparelho físico nem com leitores de tela reais.
- Sem axe-core, Lighthouse ou auditoria de árvore por leitor de tela. A inspeção CDP e scanner DOM verificam somente os estados renderizados e heurísticas declaradas.
- Rácios de contraste usam cores base sólidas; transparências, gradientes, hover e camadas reais precisam de medição por estado.
- Estado autenticado usou respostas API simuladas; nenhum backend ou banco foi utilizado.
- Auditoria estática não valida a experiência completa de todas as combinações de navegador, zoom, fonte, preferências e conteúdo futuro.

## Atualização da etapa 8.2 — semântica e atributos ARIA

Em 8.2 foram corrigidos achados concretos da baseline, sem alterar backend,
contratos, regras de negócio ou paleta:

- `TaskList` agora renderiza `ul/li`; cada tarefa tem um checkbox HTML nativo,
  com estado `checked`, nome específico e foco visível, e um botão de exclusão
  irmão com nome específico. Concluir usa `onChange`; excluir usa `onClick`
  próprio e não dispara conclusão. A caixa customizada mantém o visual existente.
- Listas de hábitos, dias da semana do hábito, eventos da agenda, anotações,
  projetos e histórico do Foco agora expõem estrutura `ul/li`, sem mudar o
  conteúdo apresentado.
- Progresso diário de tarefas, sete barras semanais, progresso diário de
  hábitos, sessão do Pomodoro e projetos expõem nome, mínimo, máximo, valor
  atual e texto compreensível. Os ticks do temporizador não receberam
  `aria-live`; anúncios da conclusão continuam reservados à 8.5.
- Modos do Pomodoro informam seleção com `aria-pressed`; os dias de conclusão
  dos hábitos têm nome acessível por dia e estado.
- O painel “Mais” da navegação mobile e os mega menus desktop são disclosures,
  não menus de teclado: removeram `role="menu"`/`menuitem` e `aria-haspopup`;
  controles mantêm `aria-expanded` e apontam ao conteúdo com `aria-controls`.
  O painel mobile aparece como grupo nomeado com botões comuns, permitindo a
  navegação Tab nativa sem prometer setas/Home/End.
- Removidos os controles sem ação “Ver tarefas” e “Ver biblioteca”, que
  sugeriam destinos ainda inexistentes. Não foram criadas rotas.
- A confirmação de exclusão de projeto recebeu `aria-describedby`. Como ainda
  não contém foco nem impede tabulação para o fundo (trabalho da 8.3), deixou de
  declarar `aria-modal="true"`; permanece um diálogo não modal neste estágio.
- A heading “Agenda” passou a `h3` para seguir os títulos de widgets, e a
  subseção de atividade semanal/histórico do Foco passou a `h4`.

Os novos testes usam roles/nomes acessíveis para checkbox, exclusão, progresso,
disclosure mobile, histórico e estado de diálogo. Também verificam que não há
controles aninhados na lista de tarefas e que as ações de exclusão/conclusão
são independentes, inclusive com Space/Enter. Na validação local temporária do
DOM/árvore CDP, os quatro estados amostrados ainda apresentavam **0 controles
visíveis sem nome** e **0 IDs duplicados**; a ocorrência anterior de três
descendentes interativos do componente TaskList foi eliminada. Isso não é uma
varredura axe nem prova de conformidade WCAG.

Após as alterações, uma nova verificação temporária em Chromium headless na
aplicação autenticada, com viewport de 320 × 568 e APIs simuladas, encontrou
zero controles interativos visíveis sem nome, zero IDs duplicados, zero
controles aninhados no item da tarefa e zero botões sem nome na árvore de
acessibilidade Chromium. O teste temporário foi removido após a execução. A
varredura cobre somente esse estado renderizado; os testes Vitest e Playwright
da suíte continuam sendo executados separadamente.

Decisão sobre ações sem destino: “Ver tarefas” e “Ver biblioteca” foram
removidos dos respectivos cards até existirem destinos reais. Isso evita
oferecer controles focáveis sem efeito e não introduz rotas fictícias.

Permanecem para etapas seguintes: focus trap/foco inicial/restauração do
diálogo de projeto (8.3); anúncio da conclusão do Pomodoro sem anúncios por
segundo (8.5); experiência e destinos das opções ainda futuras nos mega menus
— não se criaram páginas nesta etapa; contraste (8.2, ainda pendente, pois a
paleta não deve ser alterada sem a medição/decisão corretiva); nomes/labels
visíveis do formulário de evento da baseline (8.2, ainda pendente); revisão do
atalho em campos editáveis (8.3).

### Validação 8.2

- Vitest: **161 testes aprovados** (153 anteriores + 8 novos; 33 arquivos).
- Playwright Chromium: **17 testes aprovados**; APIs simuladas, sem backend.
- Typecheck da aplicação e E2E, ESLint e build de produção: aprovados.
- Cobertura frontend medida por V8: **85,86% de linhas**, **83,91% de
  statements**, **79,07% de branches** e **83,20% de funções**. A referência
  anterior de linhas era 85,58%; a diferença é +0,28 ponto percentual, em
  parte pela inclusão dos novos testes. Cobertura não mede conformidade WCAG.
- Maior chunk: **353,54 kB**, sem alteração observável frente ao baseline
  informado. Não foram adicionadas dependências.
- `git diff --check`: aprovado. Não foram executados Maven nem verificações de
  backend, que permaneceram fora do escopo.

O scanner DOM/CDP foi temporário e heurístico; não substitui axe, leitor de tela,
testes manuais de teclado em todas as rotas ou avaliação WCAG completa.

## Atualização da etapa 8.3 — teclado e gerenciamento de foco

A atualização abaixo complementa e substitui os achados do baseline que foram
resolvidos nas etapas 8.2 e 8.3. Não declara conformidade WCAG integral.

- `useModalFocus` e `overlayLayers` centralizam foco inicial, ciclo de Tab e
  Shift+Tab, Escape da camada superior, retorno ao acionador e fallback quando
  ele foi removido. Enquanto há diálogo modal, o `#root` fica `inert` e a
  rolagem do documento é bloqueada; os valores anteriores são restaurados ao
  fechar a última camada.
- O hook é montado dentro dos filhos mantidos por `AnimatePresence`. Assim, a
  camada segue ativa durante a saída animada, e o foco/fundo só são liberados
  quando o diálogo sai do DOM. `BottomSheet`, busca global e confirmação de
  exclusão de projeto compartilham o comportamento. `aria-modal="true"` é usado
  nessas superfícies porque o foco é contido e a aplicação de fundo fica inerte.
- O Bottom Sheet restaura o acionador quando ele continua disponível. Para
  ações rápidas que desaparecem após abrir um formulário, retorna ao FAB; se o
  acionador da confirmação de exclusão do projeto for removido, retorna ao
  botão “Novo projeto” e, se indisponível, ao `main` do Dashboard.
- `useDismissibleLayer` registra disclosures na mesma pilha. Somente o overlay
  ativo responde a Escape ou clique externo. Escape no mega menu e no popover
  desktop do perfil retorna o foco ao respectivo acionador. O perfil desktop é
  um `group` não modal, enquanto o perfil mobile permanece um diálogo modal.
- A Command Palette mantém o foco inicial no campo, navegação por resultados e
  retorno ao acionador. O atalho Ctrl/Command+K não é interceptado em inputs,
  textareas, selects, `contenteditable` ou controles `textbox`.
- O shell autenticado agora oferece o link “Pular para o conteúdo principal”,
  visível ao receber foco e direcionado ao `main` com foco programático.
- Os `autoFocus` nativos foram removidos dos campos dentro de diálogos; o hook
  aplica o foco inicial depois de registrar o elemento acionador, evitando que
  o próprio campo seja capturado como origem e quebrando a restauração.

### Evidências e validação 8.3

- Vitest: **165 testes aprovados** (161 anteriores + 4 novos; 35 arquivos).
  Os testes novos verificam foco inicial/retorno, ciclo Tab/Shift+Tab, fallback
  quando o acionador é removido, Escape somente na camada superior e proteção
  do Ctrl+K em campos editáveis.
- Playwright Chromium: **21 testes aprovados** (17 anteriores + 4 novos). Os
  novos fluxos validam teclado e foco na confirmação de projeto, Command
  Palette, link de salto, mega menu e Bottom Sheets de perfil, busca e tarefa
  em viewport mobile de 390 × 844. As APIs foram simuladas; nenhum backend ou
  banco foi usado.
- Typecheck da aplicação e E2E, ESLint, build, Vitest, cobertura e E2E passaram.
  Cobertura V8: **88,08% linhas**, **85,62% instruções**, **81,62% branches** e
  **84,30% funções**. A referência da etapa 8.2 era 85,86% de linhas; a métrica
  mudou também com os novos arquivos/instrumentação e não representa qualidade
  de acessibilidade.
- Build de produção: maior chunk **353,54 kB**, igual à medição 8.2. CSS
  **56,55 kB** (56,01 kB em 8.2); o chunk compartilhado identificado como
  `useDashboardCreateRequest` passou de 43,96 kB para 46,23 kB, incorporando a
  infraestrutura compartilhada. Não houve nova dependência.
- Em desktop Chromium, Tab no Dashboard alcançou o link de salto; Enter levou o
  foco ao `main`. Tab/Shift+Tab nos diálogos circularam entre controles, Escape
  fechou somente a camada superior e restaurou o foco. No mobile emulado, os
  Bottom Sheets mantiveram o fundo inerte e devolveram o foco ao acionador ou
  fallback adequado. Os E2E usam API simulada, sem backend real.

### Pendências após 8.3

- A revisão de contraste quantitativo dos indicadores de foco continua na 8.4;
  não houve alteração da paleta nem dos tokens nesta etapa.
- O atalho foi protegido em campos editáveis, mas ainda não há opção de
  remapeamento/desativação. Não foi observada colisão nos fluxos cobertos.
- Itens de mega menu sem destino real ainda são uma limitação funcional
  documentada; não foram criadas rotas fictícias nesta etapa.
- Os testes cobrem Chromium headless e emulação mobile, não leitores de tela,
  navegadores adicionais ou aparelho físico. Sem axe-core, eles não comprovam
  conformidade WCAG.

## Etapa 8.4 — contraste, cores e tipografia acessível

### Método e combinações medidas

Foram calculadas razões WCAG sobre cores sRGB renderizadas e fundos opacos
efetivos, incluindo as superfícies escuras utilizadas por campos, labels,
placeholders e diálogos. A composição do ring semitransparente foi calculada
sobre `surface` antes de medir; o E2E também leu `getComputedStyle` em Chromium
para confirmar que as cores e bordas atualizadas chegam ao DOM. Os cálculos são
determinísticos para os estados descritos, mas não cobrem toda combinação de
composição, navegador, brilho ou percepção individual.

| Uso e combinação | Antes | Depois | Referência AA |
|---|---:|---:|---:|
| Texto auxiliar `#737373` em `#101010` | 4,01:1 | 5,96:1 (`#909090`) | 4,5:1 |
| Texto auxiliar em `#141414` | 3,89:1 | 5,77:1 | 4,5:1 |
| Texto auxiliar em `#171717` | 3,78:1 | 5,62:1 | 4,5:1 |
| Texto auxiliar em `#202020` | 3,44:1 | 5,10:1 | 4,5:1 |
| Texto auxiliar em `#262626` | 3,19:1 | 4,74:1 | 4,5:1 |
| Texto branco no botão de exclusão `#EF4444` | 3,76:1 | 4,83:1 (`#DC2626`) | 4,5:1 |
| Texto branco no hover destrutivo `#B91C1C` | — | 6,47:1 | 4,5:1 |
| Borda de campo `#262626` em `#101010` | 1,26:1 | 3,41:1 (`#686868`) | 3:1 |
| Borda de campo `#686868` em `#141414` | — | 3,31:1 | 3:1 |
| Borda de campo `#686868` em `#171717` | — | 3,22:1 | 3:1 |
| Ring primary a 50% composto sobre `#171717` | ~2,66:1 | 7,07:1 (`#10B981` sólido) | 3:1 |
| Texto `#101010` sobre ação primária `#10B981` | — | 7,50:1 | 4,5:1 |

Os requisitos 4,5:1 e 3:1 não se aplicam a controles inativos/desabilitados nas
condições previstas pela WCAG; os estilos desabilitados existentes foram
preservados. Os valores de estados desabilitados não foram usados para alegar
passagem de contraste. Para botões vermelhos e campos ativos, os valores foram
medidos no estado habilitado.

### Correções e tokens

- `--color-subtle`/`--subtle` mudou de `#737373` para `#909090`, mantendo
  `foreground`, `muted`, Emerald `#10B981` e acento `#6EE7B7` intactos. Textos
  auxiliares e placeholders dos cards e formulários, inclusive Agenda, agora
  consomem o token em vez do hex antigo.
- O token de ação destrutiva `--color-danger-action` é
  `#DC2626`; a confirmação de exclusão usa texto branco com 4,83:1 e hover
  `#B91C1C` com 6,47:1. O vermelho de identidade/status `#EF4444` continua
  disponível para indicadores e ícones, sem ser usado para texto branco pequeno
  nesse botão.
- Foi criado `--color-control: #686868` para bordas necessárias à identificação
  de campos e checkbox não selecionado. A borda neutra genérica `#262626` não
  mudou para cards, divisórias e superfícies.
- Rings de formulário que usavam `primary/50` passaram a usar o emerald sólido.
  O campo de busca troca a sombra interna semitransparente por borda interna
  sólida de 2 px. No Login, onde o ring decorativo segue translúcido, a borda
  focalizada `#10B981` permanece opaca e fornece o indicador com contraste
  suficiente. O outline medido no botão destrutivo é sólido, tem 2 px e offset
  de 3 px; a razão calculada contra a superfície adjacente supera 3:1. Não foi
  removido outline sem alternativa.
- Os contornos de seleção e foco continuam acompanhados pelos estados nativos
  `checked`, `aria-pressed`, texto de status ou valores acessíveis. Cores de
  categorias e progresso não são a única fonte de informação nos componentes
  examinados. Não foi necessário alterar regras de negócio ou adicionar
  ícones/padrões redundantes nesta subetapa.

### Tipografia, zoom e validação visual

DM Sans, Manrope, seus pesos e fallbacks não foram alterados; hospedagem local
de WOFF2 licenciados/verificáveis permanece pendente conforme a auditoria de
performance. Não foi adicionada fonte externa. Em um teste Chromium com viewport
de 320 × 700 CSS px, a raiz de fonte foi ampliada para 200% e aplicados os
ajustes de espaçamento do critério 1.4.12 (line-height 1,5; letter-spacing
0,12em; word-spacing 0,16em; espaçamento entre parágrafos de 2em). Login,
campos e botão de envio permaneceram visíveis e `scrollWidth` não excedeu
`clientWidth` no documento e `#root`. Isto valida um estado representativo e
não substitui a checagem manual de todas as rotas a 200%/400%; truncamentos
intencionais de prévias e cartões ainda dependem de inspeção contextual.

Os testes de Chromium verificam por cálculo de contraste o placeholder, borda
de campo, borda em foco e botão destrutivo, além do outline do foco no botão de
confirmação. Também validam reflow com ampliação e espaçamento de texto. No
ensaio visual automatizado não houve overflow horizontal ou desaparecimento
dos controles verificados. Não foram guardadas screenshots comparativas; a
validação visual ocorreu nas páginas renderizadas durante os testes.

### Evidências e resultados 8.4

- Adicionados dois testes Playwright Chromium; utilizam mocks das respostas da
  API, sem backend ou banco. Suíte total: **23 testes E2E aprovados** (21
  anteriores + 2 novos).
- Vitest: **165 testes aprovados**, preservando a suíte anterior; nenhuma regra
  de negócio foi alterada.
- Typecheck da aplicação, typecheck E2E, ESLint e build passaram. Build Vite:
  maior chunk JavaScript **353,54 kB** (sem mudança); CSS **55,87 kB**, contra
  56,55 kB no build registrado na etapa 8.3. Não houve dependências adicionadas.
- Cobertura V8 após a execução: **88,08% linhas**, **85,62% statements**,
  **81,62% branches** e **84,30% funções** (165 testes, 35 arquivos). O total
  de linhas permanece no mesmo valor registrado após 8.3; os dois testes novos
  desta subetapa são E2E e não alteram a instrumentação Vitest.

### Pendências e critérios relacionados

As mudanças tratam principalmente WCAG 2.2 **1.4.3 Contrast (Minimum)**,
**1.4.11 Non-text Contrast**, **1.4.12 Text Spacing**, **1.4.4 Resize Text**,
**1.4.10 Reflow** e **2.4.7 Focus Visible**. As verificações automáticas não
comprovam conformidade integral. Ficam pendentes a revisão de zoom/reflow em
todas as telas e estados, teste em aparelho físico, validação com leitor de
tela e inspeção de cores em modos de alto contraste/sistema. A paleta principal
Dark Emerald e as fontes permanecem como antes; não se conclui conformidade
WCAG apenas pelos rácios e testes do Chromium.

## Etapa 8.5 — formulários, validações e feedback

### Correções realizadas

- O formulário de evento agora apresenta labels visíveis e associadas para
  título, descrição, data e horário. Título, data e horário são identificados
  como obrigatórios no texto e por `required`; descrição é explicitamente
  opcional. A instrução informa os campos necessários. O botão de envio não é
  desabilitado enquanto os campos estão vazios, permitindo que a validação
  nativa identifique e focalize o primeiro campo inválido. As regras de criação
  e persistência não foram alteradas.
- A captura rápida ganhou label visível para o textarea, instrução acessível e
  `required`. O formulário mantém o rascunho e permanece aberto em erro de
  armazenamento; só limpa, fecha e anuncia sucesso depois de uma gravação bem
  sucedida. Enter continua disponível para quebras de linha e Ctrl+Enter envia.
- O editor de anotação tem label associado, campo obrigatório e `aria-invalid`
  ligado ao estado vazio, com a explicação associada pelo `aria-describedby`.
  Os formulários de tarefa e hábito marcam visualmente os campos obrigatórios;
  projeto identifica a descrição e prazo opcionais. Os formulários mantêm os
  dados quando as operações retornam falha.
- O login mantém os labels, autocomplete, validação Zod/RHF e bloqueio de envio
  duplicado durante carregamento. Agora trata 429 com uma orientação em
  português para aguardar e o cliente HTTP também reconhece `detail` de Problem
  Details quando `message` não está presente. Não houve mudança de autenticação
  nem de contrato do servidor.
- O FocusRuntime autenticado expõe uma região `role="status"`/`aria-live="polite"`
  e anuncia uma vez “Sessão de foco concluída”, “Pausa curta concluída” ou
  “Pausa longa concluída”. O runtime anuncia enquanto é o coordenador, mesmo
  com o widget oculto. A região não acompanha o contador; os ticks do Pomodoro
  não são anunciados. A mensagem não é persistida. Histórico, deadline,
  coordenação entre abas e motor temporal não foram alterados.
- As mensagens de falha de persistência existentes continuam em regiões de
  alerta. Uma região compartilhada `OperationStatus` anuncia, sem alterar o
  layout, criação/edição/exclusão de tarefas, hábitos, eventos, anotações e
  projetos, além de conclusão/reabertura de tarefas e registro/desfazer de
  hábitos. Ela só recebe mensagem quando o `DataResult` confirma sucesso;
  falhas limpam o status de sucesso e mantêm o alerta e o rascunho existentes.

### Testes e evidências

- Vitest: **167 testes aprovados** em 35 arquivos. As verificações cobrem labels
  e obrigatoriedade dos campos de evento, o campo obrigatório da captura
  rápida, `aria-invalid` no editor de anotações, leitura de `detail` de Problem
  Details e anúncio de conclusão sem repetição por tick.
- Playwright Chromium: **25 testes aprovados**. As APIs foram simuladas. Os
  testes adicionais confirmam a orientação 429, o foco real no primeiro campo
  vazio do evento e o anúncio do Pomodoro com o widget oculto. Não são testes de
  integração com o backend.
- ESLint, typecheck da aplicação, typecheck E2E, build e `git diff --check`
  passaram. O backend não foi alterado e Maven não foi executado.
- Cobertura Vitest: **88,55% linhas**, **86,07% statements**, **80,84% branches**
  e **84,77% funções** (167 testes, 35 arquivos). A cobertura de linhas passou
  de 88,08% para 88,55% com os testes de feedback acessível dos componentes.
- Build de produção: maior chunk JavaScript **353,60 kB** (353,54 kB antes,
  +0,06 kB); CSS **55,95 kB**. Não foram adicionadas dependências.

### Critérios e limitações

As correções se relacionam principalmente a WCAG 2.2 AA **3.3.1 Error
Identification**, **3.3.2 Labels or Instructions**, **3.3.3 Error Suggestion**,
**4.1.3 Status Messages** e **2.4.3 Focus Order**. A validação foi feita em
Chromium e Vitest. Não foram utilizados leitores de tela nem dispositivos
físicos, e os cenários HTTP 429 usam respostas simuladas. Os resultados não
demonstram conformidade integral com WCAG.

## Etapa 8.6 — acessibilidade mobile e tecnologias assistivas

### Escopo e metodologia

O shell e os principais fluxos interativos foram exercitados em Chromium com
emulação de viewport e, em testes selecionados, emulação de toque. As larguras
testadas foram **320 × 568**, **360 × 800**, **390 × 844**, **768 × 1024** e
**1366 × 768** CSS px; também foi verificada orientação horizontal em **568 ×
320**. Os E2E autenticam por respostas de API simuladas e não acessam o backend
ou bancos. As medições de `scrollWidth`, `clientWidth`, caixas dos controles e
`visualViewport.scale` são observações do Chromium, não medições em aparelhos
físicos.

A ampliação de texto foi simulada aplicando 200% ao tamanho-base da fonte e os
valores do critério 1.4.12 por CSS em 320 CSS px. Isso não equivale ao zoom real
do navegador a 400%; o teste confirma reflow sem rolagem horizontal para o
estado representativo, não para todas as páginas/estados. A meta viewport
continua permitindo zoom. Teclados virtuais reais não foram testados.

### Problemas identificados e correções

- Ações de widgets, excluir/editar projeto, excluir evento e tarefa, menu de
  anotações, fechamento de perfil, atalhos do cabeçalho, botões da navegação,
  controles do Pomodoro, FAB, formulários e personalização tinham alvos entre
  aproximadamente **32 e 42 px** em diferentes pontos; o alvo acionável do
  checkbox de tarefa media **20 px** de altura. No mobile, os controles
  envolvidos agora oferecem pelo menos **44 × 44 CSS px** em repouso; o rótulo
  inteiro do checkbox fornece o alvo de toque, mantendo o indicador gráfico
  compacto. Os botões transformados na entrada do menu de ações rápidas usam
  48 px de altura para continuar acima de 44 px enquanto a escala da animação
  termina. Regras `md:` preservam os tamanhos visuais desktop anteriores.
- A navegação superior desktop excedia a viewport em **768 px**: o documento
  chegava a **1007 px**, causado pelos botões de categorias sem quebra dentro
  do cabeçalho. A faixa agora permite rolagem horizontal interna até `xl`; o
  mega menu permanece ancorado à viewport nesses tamanhos e volta ao
  posicionamento junto ao acionador em telas extra largas. A página não recebe
  largura extra.
- A orientação horizontal curta e o Dashboard após ampliação de texto foram
  adicionados à regressão automatizada. Ações por arraste mantêm alternativas
  já existentes por botões (mover widgets para cima/baixo); o arraste para
  fechar Bottom Sheets continua opcional, com botão, Escape e clique externo
  como alternativas.

### Resultados por viewport e tecnologias assistivas

Nos testes em 320 × 568, 360 × 800, 390 × 844, 768 × 1024 e 1366 × 768, o
`documentElement`, `body`, `#root` e o shell relevante não apresentaram
`scrollWidth` maior que a largura da viewport. Cabeçalho/navegação mobile, FAB,
rodapé da personalização e ações do Bottom Sheet permaneceram acessíveis nos
fluxos exercitados. Em 768 px, a área de navegação desktop é internamente
rolável e não causa overflow da página. A emulação com toque mediu alvos de
navegação, cabeçalho, FAB, ação rápida, botões do formulário e exclusão de
tarefa; todos mediram pelo menos **44 px** por dimensão aplicável. A área
clicável do checkbox foi medida pelo rótulo associado. O mega menu de
Produtividade também foi aberto no breakpoint de 768 px e seu item permaneceu
inteiramente dentro da viewport.

O teste de movimento reduzido já existente continua passando: FAB, Bottom
Sheet e fechamento por Escape funcionam com `prefers-reduced-motion: reduce`.
Os papéis, nomes e relações dos principais fluxos foram consultados por roles
acessíveis no Playwright; os testes de teclado das etapas 8.2/8.3 continuam
passando. Isso não substitui a inspeção manual com leitor de tela. NVDA,
TalkBack e VoiceOver não estavam disponíveis para execução neste ambiente, e
nenhum resultado foi simulado.

### Testes, resultados e WCAG

- Foram adicionados **3 testes Playwright**: alvos de toque e criação de tarefa
  em 320 px; orientação horizontal; reflow do Dashboard com texto ampliado e
  espaçamento. Os testes de viewport também agora incluem 360 × 800 e 768 ×
  1024. Playwright Chromium: **28 aprovados** (25 anteriores + 3), todos com
  respostas HTTP simuladas.
- Vitest: **167 aprovados** em 35 arquivos. Cobertura V8: **88,55% linhas**,
  **86,07% statements**, **80,84% branches** e **84,77% funções**. Nenhuma
  regra de domínio foi alterada.
- ESLint, typecheck da aplicação, typecheck E2E e build passaram. O build
  manteve o chunk JavaScript maior em **353,60 kB** e CSS em **55,86 kB**.
  `git diff --check` passou.
- Critérios relacionados: WCAG 2.2 **1.3.4 Orientation**, **1.4.4 Resize
  Text**, **1.4.10 Reflow**, **1.4.12 Text Spacing**, **2.5.8 Target Size
  (Minimum)**, **2.5.7 Dragging Movements**, **2.5.1 Pointer Gestures** e
  **4.1.2 Name, Role, Value**. O tamanho de 44 px é adotado como objetivo de
  usabilidade acima do mínimo AA de 24 px, sujeito às exceções do critério.

### Roteiro físico pendente

Antes de declarar conformidade, validar em dispositivos físicos: iOS Safari
com VoiceOver (zoom de texto, orientação, teclado e safe areas); Android Chrome
com TalkBack e teclado virtual; Windows com NVDA/Firefox e NVDA/Chrome. Em cada
combinação, percorrer Login, navegação inferior, busca, FAB, criação/validação
de tarefa, Bottom Sheets, confirmação de exclusão, foco e personalização;
confirmar ordem/anúncios, foco visível, rolagem com teclado aberto, ampliação
real até 200%, zoom do navegador até 400% quando aplicável e ausência de
conteúdo encoberto. Chromium emulado não comprova comportamento de teclados,
gestos, leitores de tela ou safe areas reais. Esta etapa não declara
conformidade integral com WCAG.

## Etapa 8.7 — auditoria automatizada e consolidação final

### Comparação com a auditoria inicial

| Achado da etapa 8.1 | Estado em 8.7 | Evidência e critério relacionado |
| --- | --- | --- |
| Controles de tarefa interativos aninhados (P1) | Resolvido | Checkbox nativo e botão de exclusão irmão, com testes por role/nome; 1.3.1, 4.1.2. |
| Confirmação de exclusão sem gerenciamento modal de foco (P1) | Resolvido nos fluxos exercitados | Foco inicial não destrutivo, contenção, Escape e retorno de foco cobertos pelos testes de diálogo; 2.1.1, 2.4.3, 2.4.11. |
| Texto auxiliar #737373 com baixo contraste (P2) | Resolvido nas combinações documentadas | Token elevado a #909090; medições abaixo de 4.5:1 não foram mantidas para texto comum. |
| Texto branco sobre ação destrutiva #EF4444 (P2) | Resolvido | Ação #DC2626: 4.83:1; hover #B91C1C: 6.47:1 com branco. |
| Formulário de agenda dependente de placeholder (P2) | Resolvido | Labels persistentes associados e obrigatoriedade indicada; 1.3.1, 3.3.2. |
| Progresso e conclusão do Pomodoro sem semântica/anúncio (P2) | Resolvido para estados verificados | Progressbar com valores acessíveis; anúncio único de conclusão, sem anunciar ticks; 4.1.2, 4.1.3. |
| Foco visual fraco ou semitransparente (P2) | Parcialmente resolvido | Indicador sólido e visível nos controles auditados; cobertura de todos os estados/combinações e validação com tecnologia assistiva continuam pendentes. |
| Ação “Ver tarefas” sem destino funcional (P2) | Resolvido | Controle sem funcionalidade removido, sem rota fictícia. |
| Ctrl+K interceptado durante edição (P3) | Resolvido nos campos editáveis | Atalho não captura texto durante edição; 2.1.4. |
| Alvos de toque pequenos (P3) | Resolvido nos controles medidos | Alvos móveis medidos com ao menos 44×44 CSS px nos fluxos exercitados; critério AA 2.5.8 e meta de usabilidade de 44 px. |
| Riscos de semântica, nomes e landmarks observados pelo scanner heurístico | Parcialmente resolvido | Corrigido o nome divergente do acionador de busca e os fluxos principais foram varridos por axe; a auditoria não exaure todas as páginas/estados. |

“Resolvido” descreve o achado concreto e seus fluxos verificados, não uma declaração de conformidade global WCAG.

### axe e resultados automatizados

Foi adicionada a dependência de desenvolvimento `@axe-core/playwright` 4.14.1. A versão declara licença MPL-2.0, depende de `axe-core` 4.14.x e aceita `playwright-core`; seu requisito Node (>=22.12) é atendido pelo Node 26.14 do ambiente. A instalação adicionou dois pacotes ao lockfile; `npm audit` não reportou vulnerabilidades. O pacote é exclusivo de teste e não entra nos chunks de produção.

A nova suíte `accessibility-axe.spec.ts` executa seis testes cobrindo 14 estados: login; Dashboard e mega menu desktop; Command Palette desktop/mobile; cinco formulários em Bottom Sheets; exclusão de projeto; personalização desktop/mobile; e Dashboard mobile em 320 px. São usadas regras WCAG A/AA, incluindo WCAG 2.2 AA, sem regras desabilitadas e sem exceções por seletor.

A primeira execução encontrou uma violação real `label-content-name-mismatch` no acionador de busca: o `aria-label` substituía o nome visível que incluía o atalho “Ctrl K”. O atributo redundante foi removido para que o nome acessível derive do conteúdo visível. Leituras executadas durante animações também reportaram cores transitórias com opacidade parcial; os testes agora aguardam o término das animações finitas antes de medir contraste e alvos. Isso evita classificar um frame de entrada como estado estável e não desabilita regras axe. A suíte final passou sem violações axe nos estados varridos.

Playwright final: 34 testes aprovados (28 regressões existentes e 6 testes axe), todos com respostas HTTP simuladas. Isso valida o frontend isolado; não é teste de integração com o backend.

### Validação final consolidada

- Vitest: 167 aprovados. Cobertura frontend: 88,55% linhas, 86,07% instruções, 80,84% branches e 84,77% funções.
- Playwright Chromium: 34 aprovados, incluindo os seis testes axe e verificações de teclado, reflow, alvos de toque e movimento reduzido.
- ESLint, typecheck da aplicação, typecheck E2E e build de produção passaram.
- Build: maior chunk JavaScript 353,60 kB (gzip 109,65 kB); CSS 55,86 kB (gzip 10,25 kB). axe não foi incluído no bundle de produção.
- Backend com OpenJDK 21: Maven Wrapper `verify` aprovou 72 testes, sem falhas, erros ou ignorados. Integrações e migrations executadas exclusivamente em `nexus_test_db`; Flyway validou três migrations e não aplicou alterações. Cobertura JaCoCo: 96,3% linhas, 94,7% instruções e 77,2% branches. Nenhum acesso a `nexus_db` foi feito.
- `git diff --check` passou.

Avisos informativos durante verificações: Vite reportou preload assets ausentes em execução de teste e Motion reportou configuração de movimento reduzido; nenhum teste falhou. O backend emitiu aviso de compatibilidade do Flyway para PostgreSQL 19 (mais novo que a versão verificada pelo driver/Flyway), além de avisos de configuração do AuthenticationProvider e erros de unicidade esperados nos testes concorrentes. Nenhum bloqueou a suíte; compatibilidade formal com PostgreSQL 19 permanece uma pendência operacional.

### Critérios avaliados e limites

Foram avaliados por inspeção, testes de comportamento ou axe, conforme o fluxo: WCAG 2.2 **1.3.1**, **1.3.4**, **1.4.3**, **1.4.4**, **1.4.10**, **1.4.11**, **1.4.12**, **2.1.1**, **2.1.2**, **2.1.4**, **2.4.3**, **2.4.7**, **2.4.11**, **2.5.1**, **2.5.7**, **2.5.8**, **3.3.1–3.3.3**, **4.1.2** e **4.1.3**. A execução axe cobre apenas os estados indicados; resultados automatizados não confirmam todos os critérios nem substituem avaliação humana.

Viewports Chromium: 320×568, 360×800, 390×844, 568×320, 768×1024 e 1366×768. Foram verificadas dimensões e ausência de overflow horizontal nos fluxos cobertos. Ampliação de texto e espaçamento foram simulados por CSS nos testes; isso não equivale a zoom real do navegador a 400%. Não foram usados aparelhos físicos nem teclados virtuais reais. NVDA, TalkBack e VoiceOver não estavam disponíveis. Permanecem pendentes as verificações manuais reais desses leitores, zoom do navegador, ampliação do sistema, safe areas e comportamento com teclado virtual.

### Roteiro assistivo pendente

Antes de uma declaração de conformidade, executar manualmente no Windows com NVDA em Firefox/Chrome, Android com TalkBack/Chrome e iOS com VoiceOver/Safari: login e erro 429; navegação desktop/mobile; busca e resultados; FAB e Bottom Sheets; formulários inválidos e preservação de rascunhos; diálogo de exclusão; personalização; progresso e anúncio de conclusão do Pomodoro. Confirmar ordem, nome, estado, anúncios não duplicados, foco e rolagem. Testar orientação, zoom real, ampliação de texto e teclado virtual em dispositivos físicos.

### Critérios mínimos para futuros módulos

1. Usar HTML semântico e relações nativas; toda ação precisa de nome acessível visível ou programático coerente.
2. Manter labels persistentes, indicar obrigatoriedade e associar erros/instruções com `aria-describedby`; anunciar sucesso/falha somente quando útil.
3. Navegar por teclado sem armadilhas, com foco visível; reutilizar a infraestrutura compartilhada de diálogos e camadas para foco inicial, contenção, Escape e restauração.
4. Usar tokens semânticos de contraste e não transmitir estado apenas por cor; fornecer nomes e valores para progresso.
5. Em mobile, oferecer alvos de toque preferencialmente de 44×44 px, alternativa a arraste, reflow a 320 CSS px e suporte a movimento reduzido.
6. Testar comportamento por roles/nomes, rodar axe nos estados representativos e complementar com revisão manual; registrar falsos positivos e limitações sem desativar regras para silenciar achados.

Para organização de módulos e limites de compartilhamento, consulte também [`frontend-modules.md`](../nexus-frontend/docs/architecture/frontend-modules.md).
