# Design e experiência do módulo de Anotações

> **Atualização AN.7.3.B:** A decisão do proprietário estabelece Tiptap como editor definitivo. A interface de edição atual é uma demonstração temporária em `/notes/prototype`, sem salvamento ou integração remota. Referências históricas a BlockNote descrevem etapas anteriores e não uma opção apresentada ao usuário.

**Etapa:** AN.2 — design/UX; interface inicial entregue em AN.6 e refinada em AN.6.1.
**Estado atual:** rota, shell responsivo, indicador global de foco e editor Tiptap estão implementados. Notas legadas são somente leitura. A API backend AN.5 ainda não está integrada à interface e não há autosave remoto. A demonstração `/notes/prototype` usa conteúdo sintético volátil, sem persistência. Referências a BlockNote abaixo são históricas.

O refinamento AN.6.1 preserva o espaço desktop da biblioteca, remove o
overflow da faixa de filtros, reduz o adensamento visual dos cards, usa um CTA
textual para criação indisponível e concentra o estado de leitura no cabeçalho
da anotação. O shell também mantém visível o indicador compacto da sessão
Pomodoro em telas mobile enquanto se lê uma anotação; o contador não é uma
região live.

O refinamento AN.7.1 integra visualmente o editor à superfície principal, limita
a altura da linha de conteúdo para habilitar rolagem independente até o último
bloco, mantém a toolbar do bloco no topo e oferece “Experimentar editor” na
listagem desktop/mobile. O documento da demonstração é sintético e transitório;
“Nova anotação” continua indisponível e nenhuma confirmação de salvamento é
apresentada. Veja [implementação e evidências do editor](EDITOR_IMPLEMENTATION.md).

Referências: [requisitos da AN.1](REQUIREMENTS.md), [arquitetura frontend e
backend](../../ARCHITECTURE.md), [padrões de engenharia](../../ENGINEERING_STANDARDS.md),
[baseline de acessibilidade](../../ACCESSIBILITY_BASELINE.md) e [baseline de
performance](../../PERFORMANCE_BASELINE.md).

## Princípios de design

1. **Uma área de trabalho, três níveis de contexto:** organização, lista e
   edição. No desktop, os três ficam visíveis; em telas menores, a organização
   vira uma tela/painel dedicado e lista/editor deixam de disputar largura.
2. **Conteúdo antes dos controles:** listas e editor priorizam título, prévia e
   texto. Barras e menus aparecem perto da seleção/contexto e não deslocam
   conteúdo durante a digitação.
3. **Ações reversíveis são fáceis; destruição é deliberada:** lixeira e arquivo
   têm destinos identificáveis; exclusão permanente pede confirmação clara.
4. **Salvar é um estado, não uma notificação por tecla:** o indicador é
   persistente e discreto; só anuncia transições importantes, erro ou conflito.
5. **Cada tela funciona com teclado e toque:** arrastar tem controles
   alternativos; ações não dependem de hover; mudanças de contexto mantêm foco
   previsível.
6. **Reutilizar o NEXUS:** Dark Emerald, Friendly UI, Clean Design, superfícies
   escuras neutras, `#10B981`, `#6EE7B7`, DM Sans, Manrope, Lucide, Motion e os
   tokens de contraste existentes. Não usar as superfícies `#1C2923` ou
   `#29332E`; não redesenhar cabeçalho nem Dashboard.

## Layout e breakpoints

O Tailwind atual usa os breakpoints padrão (`md` 768 px, `lg` 1024 px,
`xl` 1280 px) em várias telas; o shell do Dashboard limita conteúdo a 1440 px.
As faixas abaixo são uma proposta de composição alinhada a esses pontos, a
confirmar em protótipos/testes responsivos; não criam breakpoints CSS nesta
etapa.

### Desktop — a partir de `xl` (1280 CSS px)

Os três painéis ocupam a área abaixo do cabeçalho global existente. Larguras
iniciais de referência, dentro dos intervalos aprovados em AN.2:

| Região | Largura inicial | Conteúdo e comportamento |
| --- | ---: | --- |
| Organização | 240 px (intervalo de referência 220–260) | Navegação por coleção, pastas e tags; rolagem própria se a lista exceder a altura. Recolhe para uma faixa estreita com controle nomeado para reabrir. |
| Lista | 312 px (referência 280–340) | Contexto, busca, filtros/ordem e itens. Mantém scroll próprio quando o editor continua aberto. |
| Editor | restante, alvo de leitura inicial 560–720 px | Conteúdo e toolbar. Largura do texto de parágrafo é limitada para leitura confortável; blocos de código podem ocupar mais espaço localmente. |

Com viewport de 1280 px, o editor mantém uma largura mínima aproximada de
520 px depois das áreas laterais e margens do shell. Se a largura útil cair
abaixo do mínimo, a organização se recolhe primeiro; se ainda faltar espaço,
a interface usa o modo de dois painéis definido para tablet. O cabeçalho global
permanece intacto e não faz parte do grid de três painéis.

**Recolhimento:** botões visíveis no cabeçalho de cada painel, com nome
acessível, `aria-expanded` e destino identificado. Recolher Organização não
remove a navegação: mostra um rail de ícones rotulados por tooltip acessível ou
um painel que pode ser aberto novamente. Recolher Lista expande Editor, mas
mantém um controle para voltar à lista. Ações preservam pasta, filtro, pesquisa,
nota e posição de rolagem.

**Rolagem:** somente conteúdo de cada painel rola. Cabeçalhos locais (contexto,
busca e título/controles do editor) permanecem visíveis dentro do respectivo
painel. Evitar scroll horizontal global; overflow de código é contido no bloco.
Scroll positions devem ser restauradas ao reabrir painel e ao voltar do editor.

### Tablet — `md` (768) até abaixo de `xl` (1280 px)

- **Composição padrão:** lista e editor simultâneos. A lista inicia em
  aproximadamente 280 px; o editor recebe o restante, com redução gradual até
  cerca de 380 px. Busca e controles da lista podem ocupar duas linhas.
- **Organização:** painel recolhível em drawer/overlay acessado por botão no
  cabeçalho da lista. Ao selecionar filtro/pasta/tag, fechar o drawer, atualizar
  a lista e manter o editor selecionado quando ainda pertencer ao contexto.
- **Largura útil insuficiente:** abaixo do espaço combinado de lista, gap e
  editor, passa ao fluxo de telas independentes mobile; não comprime o editor
  até produzir linhas de texto impraticáveis nem cria overflow horizontal.
- **Paisagem:** usa a largura para os dois painéis, mas mantém controles
  essenciais acessíveis; em altura reduzida, barra do editor pode rolar junto
  ou recolher em menu complementar. A escolha visual final fica sujeita à
  validação de AN.9.
- O cabeçalho global existente é preservado. Organização abre como overlay
  modal acessível em vez de inserir um terceiro painel estreito.

### Mobile — abaixo de `md` (768 px)

Lista, pastas, tags, editor, Arquivadas e Lixeira são telas de navegação
independentes. Nunca comprimir os painéis desktop em três colunas no telefone.
As telas compartilham o shell autenticado existente; a lista mantém o cabeçalho
mobile e a navegação inferior existentes. A tela de edição oculta a navegação
inferior para liberar altura, preservando o cabeçalho global/shell onde a
composição atual permitir; a barra própria do editor fornece Voltar, favorito e
opções. Ao sair, restaura lista, filtros, consulta e scroll.

O comportamento será conferido desde 320 CSS px, em retrato e paisagem. As
áreas principais de toque visam 44×44 CSS px; menus extensos usam Bottom Sheet,
scroll vertical contido e safe areas existentes. Nenhuma validação Chromium é
apresentada como teste de teclado virtual ou safe area física.

## Anatomia das telas

### Desktop: painel esquerdo — Organização

- Cabeçalho local: “Anotações” e botão Nova anotação, que cria nota e abre o
  editor com foco no título/campo inicial conforme regra de foco definida na
  implementação.
- “Todas as notas” e “Recentes” são entradas distintas; “Favoritas” e
  “Fixadas” aparecem conforme fase, como filtros/coleções, não cópias da nota.
- Grupo “Pastas”, botão para criar e itens com quantidade quando a contagem for
  barata e confiável. Ações de renomear/excluir ficam no menu da pasta.
- Grupo “Tags”, acesso para gerenciar e selecionar tags.
- Acessos a “Arquivadas” e “Lixeira” ficam separados da coleção ativa. A
  Lixeira apresenta visualmente a natureza reversível e a ação permanente.
- Quantidades são omitidas quando ainda não foram carregadas; não exibir
  estimativas como contagens reais.

### Desktop: painel intermediário — Lista

- Cabeçalho com nome do contexto escolhido (por exemplo, Todas, pasta/tag,
  Favoritas, Arquivadas ou Lixeira) e contagem apenas se disponível.
- Campo de pesquisa persistente dentro do painel, filtros e seletor de ordem.
  A especificação funcional de filtros/ordenação é a RF12 da AN.1; não inventar
  opções fora do conjunto decidido posteriormente.
- Cards/linhas selecionáveis apresentam título; prévia de conteúdo; data de
  edição/criação conforme regra de ordenação; ícones/estados distintos de
  favorita e fixada. A data usa `<time>` e tooltip/leitura acessível para data
  completa quando o formato compacto omitir detalhes.
- Seleção tem fundo/borda semânticos e indicador não dependente apenas de cor.
  Apenas uma nota fica selecionada no editor; seleção por teclado rola o item à
  vista sem mover foco inesperadamente.
- Menu por item oferece ações do contexto corrente (ver fluxo abaixo); no modo
  lixeira, priorizar restaurar e excluir permanentemente em vez de ações que não
  se aplicam.

### Desktop: painel direito — Editor

- Cabeçalho com título editável (nota sem título apresenta “Sem título”),
  pasta, tags, data de última edição, botão favorito, menu de opções e modo de
  concentração conforme fase. O título vazio não pode parecer erro.
- Indicador de salvamento com texto curto e ícone; não usar somente verde,
  amarelo ou vermelho para comunicar estado.
- Barra de formatação fixa no contexto do editor, próxima ao título/conteúdo.
  Barra flutuante de seleção pertence à versão completa inicial (RF33), não é
  requisito do MVP.
- Área por blocos com largura de leitura confortável, espaço e hierarquia
  consistentes; o bloco atual recebe foco/contorno discreto visível. Indicador
  ativo não altera conteúdo nem salva por si só.
- Painel vazio informa “Selecione uma anotação ou crie uma nova” e oferece
  ação Nova anotação sem conteúdo fictício.
- Ações de pasta/tags e menu não tiram o foco/caret do editor sem necessidade;
  após fechar popover, devolver foco ao acionador ou ao ponto de edição.

### Mobile: Lista de Anotações

- Shell: cabeçalho mobile atual, título “Anotações”, abas “Todas”, “Favoritas”
  e “Fixadas” com estado selecionado semanticamente identificável.
- Acesso visível a Pastas e Tags; Arquivadas e Lixeira através da navegação
  contextual/overflow, sem misturar os estados na lista ativa.
- Busca, ordenação e filtros são controles empilháveis; filtros adicionais
  abrem Bottom Sheet. Pesquisa continua visível ao rolar ou oferece retorno
  claro ao topo.
- Cards ocupam largura disponível e mostram título, prévia curta, data e estados
  favoritos/fixados com ícone e nome acessível. Conteúdo longo quebra linha e
  não cria rolagem horizontal.
- FAB Nova anotação respeita safe area, não cobre último item ou navegação; ao
  ser acionado, cria/abre o editor. A ação equivalente também aparece em lista
  vazia e pode ser alcançada por teclado/leitor de tela.
- Navegação inferior existente permanece disponível na listagem, conforme o
  shell; no editor, é ocultada para liberar espaço e volta ao retornar.

### Mobile: Pastas, Tags, Arquivadas e Lixeira

- Cada área tem cabeçalho com Voltar, título claro e uma ação principal (Nova
  pasta/Nova tag quando aplicável).
- Listas mostram nome, quantidade carregada, ações e estado selecionado quando
  houver seleção. Menus abrem Bottom Sheet com título e descrição.
- Criar/renomear usa formulário com label persistente; excluir pasta explica
  que as notas serão preservadas sem pasta. Excluir tag explica que apenas a
  associação será removida.
- Arquivadas permite desarquivar; Lixeira permite restaurar e excluir
  permanentemente. A confirmação permanente identifica a nota pelo título ou
  “Sem título”, oferece Cancelar como foco inicial e não permite que ações
  concorrentes atinjam outro item.
- Estados vazios explicam o que aquela coleção contém e mostram um caminho de
  retorno/criação apropriado, sem dados de exemplo tratados como reais.

### Mobile: Editor

- Barra superior do editor: Voltar, estado de salvamento, Favoritar e menu de
  opções; título é editável e o menu usa nome acessível. O conteúdo rola sem
  deslocar o caret com atualização do status.
- Pasta e tags aparecem em uma linha compacta sob o título; toque abre
  seletor/Bottom Sheet, seleção mantém o conteúdo do editor.
- Barra de formatação compacta permanece acessível; opções menos frequentes
  ficam em menu complementar. Botão Adicionar bloco é alternativa persistente
  a digitar `/`.
- Blocos ocupam largura total útil. Código pode rolar horizontalmente dentro
  do próprio bloco sem mover a tela; demais textos refluem.
- FAB global não aparece sobre a edição. A navegação inferior é escondida; a
  ação Voltar oferece caminho claro à lista. Alterações pendentes nunca são
  descartadas por toque fora/gesto.

## Navegação e fluxos

| Ação | Fluxo desktop | Fluxo mobile | Retorno/estado preservado |
| --- | --- | --- | --- |
| Criar nota (RF01) | Nova anotação no painel esquerdo; abre editor e foca o início. | FAB ou ação Nova abre a tela Editor. | Lista seleciona a nova nota; inicialização vazia mostra “Sem título”. |
| Abrir existente (RF20) | Selecionar item na lista; editor da direita atualiza. | Toque no card navega para Editor independente. | Coleção, pesquisa, filtros, ordem e posição da lista permanecem. |
| Voltar da edição | Editor continua aberto e lista pode manter seleção; botão recolher/editor define foco anterior. | Voltar retorna à lista no mesmo scroll. | Preservar consulta e coleção; se mudou a coleção, manter a nota selecionada apenas se ainda fizer parte dela. |
| Selecionar pasta/tag (RF13–19) | Selecionar no painel Organização; menu cria/renomeia/move/exclui. | Abre tela Pastas/Tags ou seletor Bottom Sheet no editor. | Lista filtra pelo destino; nota não é excluída ao remover pasta/tag. |
| Favoritar/fixar (RF07–08) | Botão/menu do editor ou item; estado atual é anunciado. | Botão Favoritar ou menu acessível no topo. | Lista atualiza sem salto de scroll; fixar é fase completa inicial. |
| Duplicar (RF06) | Menu da nota; nova nota selecionada com novo ID. | Bottom Sheet; abre a cópia no editor. | Original permanece intacta; apenas versão completa inicial. |
| Arquivar (RF09) | Menu da nota e confirmação/feedback; sai da ativa. | Menu Bottom Sheet; volta à coleção anterior. | Arquivadas permite desarquivar; sem falsa exclusão. |
| Mover para Lixeira (RF03) | Menu contextual; nota sai da lista ativa com opção restaurável. | Menu Bottom Sheet; volta à coleção anterior. | Não confundir com exclusão permanente; manter undo/feedback apenas se implementado de modo persistente. |
| Restaurar (RF04) | Ação na coleção Lixeira, retorna à coleção de origem ou Todas. | Ação no item da tela Lixeira. | Mesmo UUID e conteúdo; feedback confirma após persistência. |
| Excluir permanentemente (RF05) | Confirmação modal nomeia a nota, Cancelar em foco inicial; confirmar remove. | Bottom Sheet/modal acessível com a mesma confirmação. | Cancelar não altera estado; após confirmação, informar que é irreversível. |

### Alterações não salvas e conflitos

- Digitar muda estado para Alterações pendentes; não abrir confirmação por
  tecla. O autosave/flush é definido tecnicamente na AN.3.
- Ao trocar de nota, pasta, rota ou fechar o editor enquanto há pendências,
  permitir a transição somente depois de confirmar persistência **ou** após
  guardar um rascunho recuperável comprovadamente. Se salvar falhar e não houver
  garantia de recuperação, manter a pessoa no editor e oferecer Tentar
  novamente/Continuar editando; nunca descartar automaticamente.
- Se outra sessão tiver atualizado a nota, preservar a versão local e a versão
  remota, indicar Conflito e oferecer uma etapa de comparação/decisão a definir
  na AN.3. Não escolher silenciosamente uma versão.
- Ao cancelar um modal ou Bottom Sheet, restaurar foco ao acionador quando ele
  ainda existir; se o acionador foi removido, aplicar o fallback compartilhado
  ao título/área principal da tela.

## Editor por blocos

Inspiração conceitual de edição estruturada; não copiar a interface do Notion e
não escolher biblioteca nesta etapa. A apresentação deve manter uma linha de
inserção entre blocos, área de texto legível e ações contextuais sem poluir a
nota.

| Bloco | Aparência/estados previstos | Inserção e ação contextual |
| --- | --- | --- |
| Parágrafo | Texto base DM Sans, linha confortável; placeholder de primeiro bloco somente como instrução, não como valor salvo. | Menu `/`; mover, converter, excluir no menu do bloco. |
| H1 / H2 / H3 | Escala hierárquica Manrope, peso e espaçamento; título sem depender só de cor/tamanho (semântica do heading). | Converter para heading escolhido; níveis são preservados ao salvar. |
| Lista com marcadores | Marcador visual e recuo; cada item tem foco/edição previsíveis. | Inserir item e converter para outra lista, conforme comandos suportados. |
| Lista numerada | Numeração gerada pela apresentação, conteúdo textual preservado. | Reordenar não converte número em conteúdo; conversão tratada explicitamente. |
| Checklist | Controle nativo nomeado, estado concluído perceptível por texto/estado além da cor. | Alternar por teclado/toque; não confundir com o store de Tarefas do NEXUS. |
| Código | Fundo neutro contrastante, fonte monoespaçada, espaços e quebras preservados; linguagem indicada quando suportada. | Copiar via ação nomeada com feedback; destaque é P2. Não executa código. |
| Citação | Recuo/borda neutra e semântica de citação, sem depender de verde para identificar. | Converter em parágrafo/callout sem apagar texto. |
| Divisor | Separador visual e semântico; alvo do bloco permanece focável/selecionável no editor. | Menu do bloco permite converter/remover sem exigir clique em pixel fino. |
| Callout | Superfície neutra com ícone/label; destaque semântico acompanha contraste. | Texto editável; variações de cor/ícone só após regra definida, sem estado apenas cromático. |

**Estados comuns:** bloco normal, ativo/focado, selecionado, menu aberto,
arrastando, alteração pendente e erro de validação. Foco tem contorno visível;
ações por hover podem aparecer como complemento no desktop, mas continuam
descobertas por Tab e toque. O botão Adicionar bloco possui hit target próprio.

**Mover/reordenar:** alça desktop com nome acessível e menu de ações; teclado
oferece comandos Mover para cima/baixo e comunica posição. Mobile usa ação de
menu para mover, evitando depender de drag. Arrastar pode ser uma alternativa,
nunca a única. Indicadores de drop são visíveis e não cobrem texto.

**Menu do bloco:** agrupa inserir antes/depois, mover, duplicar (P2), converter
e excluir conforme fase. Exclusão usa confirmação quando o risco de perda ou a
regra do último bloco exigir; o comportamento final do último bloco permanece
decisão pendente na AN.3.

## Menu de comandos `/`

**Desktop:** popover ancorado na posição do caret, mantido dentro do viewport;
campo de filtro opcional/pesquisa, itens com ícone, nome e descrição. Setas
movem a seleção, Enter aplica, Escape fecha sem descartar rascunho nem perder
caret. O filtro sem correspondência mostra “Nenhum bloco encontrado” e mantém o
texto que estava sendo digitado, oferecendo botão para limpar pesquisa; não
transforma texto arbitrário em comando ou perde o conteúdo da nota.

**Mobile:** botão Adicionar bloco abre Bottom Sheet com busca, categorias e os
mesmos nomes/descrições. Digitar `/` continua possível, mas não é o único meio.
Toque seleciona; confirmar fecha sheet, insere bloco e posiciona o foco no
campo editável. Escape/Voltar fecha só a camada superior.

Comandos disponíveis seguem tipos da AN.1; opções dependentes de P2 ficam
rotuladas como futuras em protótipos e não entram no MVP. Não adicionar ações
que ainda não estejam especificadas.

## Formatação de texto

| Ação aprovada para especificação | Desktop | Mobile |
| --- | --- | --- |
| Negrito, itálico, sublinhado, tachado e código inline | Controles nomeados na toolbar; atalhos só quando documentados, sem interceptar campos fora do editor. | Controles essenciais na barra compacta; demais podem ficar em menu complementar. |
| Link | Ação abre formulário pequeno com label persistente para URL e texto; validar esquema/URL antes de aplicar; edição/remoção acessível. | Bottom Sheet ou formulário compacto com labels, teclado apropriado e botão para confirmar. |
| H1–H3 e listas | Atalhos de toolbar/comando convertem o bloco selecionado e preservam conteúdo. | Acesso pela barra compacta e menu de blocos. |
| Cores/destaques | Somente quando definidos por escopo; opções nomeadas, contraste suficiente e indicação não apenas pela cor. | Paleta em Bottom Sheet com nomes/estados e prévia legível. |

A barra fixa do editor faz parte do MVP se a lista de formatos e o modelo do
editor forem definidos na AN.3. A barra flutuante para seleção é P2 (RF33):
deve preservar seleção/caret e pode ser dispensada por Escape sem desfazer o
texto. Motion anima somente transform/opacity de forma discreta e respeita
`prefers-reduced-motion`.

## Blocos de código

- Conteúdo monoespaçado, alinhamento à esquerda, espaços e quebras preservados.
- Nome da linguagem selecionada fica visível e acessível; linguagem é metadado,
  não conteúdo prefixado ao código. Lista/fallback de linguagens fica para AN.3.
- Ação “Copiar código” usa botão com nome, mostra confirmação curta via `status`
  após sucesso e mensagem de falha se a API de clipboard não estiver disponível.
- Overflow horizontal ocorre no bloco (`overflow-x` local), nunca no documento;
  botão de copiar continua alcançável sem precisar rolar até o fim.
- Contraste de texto/fundo e foco do botão seguem tokens e baseline. Não há
  execução, avaliação ou envio de código a serviço remoto.
- Destaque de sintaxe é P2; na ausência de highlight a edição continua funcional
  e o conteúdo não muda.

## Estados da interface

| Estado | Apresentação | Comportamento/feedback |
| --- | --- | --- |
| Nenhuma nota criada | Ilustração/ícone Lucide opcional e texto “Nenhuma anotação ainda”; CTA Nova anotação. | Sem cards fictícios; criação conserva o estado de lista quando retorna. |
| Pasta vazia | Nome da pasta, explicação de que notas podem ser movidas para ela e CTA criar/mover nota. | Nenhum registro de demonstração. |
| Pesquisa sem resultados | “Nenhuma anotação encontrada” e ação limpar pesquisa; consulta permanece no campo. | Não afirmar coleção vazia global quando somente o filtro não encontrou resultado. |
| Nenhuma anotação selecionada | Editor mostra instrução para selecionar/criar; em largura estreita, lista permanece visível em sua própria tela. | Nenhuma seleção artificial no primeiro carregamento se isso abrir conteúdo inesperado. |
| Nova anotação | Título “Sem título”, cursor no início do editor e indicador pendente/salvando. | Se salvar falhar, manter tela e conteúdo; ainda não confirmar sucesso. |
| Carregamento | Skeletons de estrutura estável em lista/editor; texto acessível “Carregando anotações”. | `aria-busy` na região carregada; evitar layout shift e animação exagerada. |
| Falha ao carregar | Mensagem localizada junto da lista/editor e ação Recarregar. | Não substituir erro por lista vazia; manter filtros e rascunho local existente. |
| Falha de salvamento | Estado textual “Não foi possível salvar”; ação Tentar novamente e continuar editando. | Rascunho fica intacto e o status é anunciado uma vez por transição. |
| Sem conexão | Ícone + texto “Sem conexão”; conteúdo segue editável apenas se a estratégia da AN.3 garantir recuperação local. | Não prometer sincronização/offline ainda não implementada; diferenciar pendência local de confirmação no servidor. |
| Conflito | Aviso explícito e acesso à comparação/decisão, preservando versões local e remota. | Não escolher last-write-wins; interação final é definida na AN.3. |
| Acesso não autorizado | Estado de acesso negado coerente com autenticação; voltar à lista/login sem revelar título ou conteúdo alheio. | A interface não exibe metadados privados no erro. |

Feedback usa texto/ícone/estado sem depender apenas de cor. Regiões live são
persistentes e poucas: anúncio educado para resultado de save ou ação concluída;
`alert` somente para erro urgente/interação bloqueada. Não anunciar cada
caractere ou transição de cada tecla.

## Pastas, tags e menus

- **Pasta:** lista de pastas com seleção e contagem opcional; Criar/Renomear
  usa diálogo/form com label; Excluir informa que as notas permanecem sem pasta.
  Mover nota oferece “Sem pasta” e destinos permitidos do proprietário.
- **Tag:** gestão de tags nomeada, filtro e associação multi-select com chips
  textuais; editar altera o nome em todas as relações; excluir explica que as
  notas permanecem. Não assumir cores, unicidade de nome ou hierarquia de
  pastas — estão pendentes na AN.1.
- **Menu da nota:** ações mudam conforme lista ativa, favorita/fixada,
  arquivadas ou lixeira. Ações destrutivas ficam separadas e são descritas.
- **Menu de pasta/tag:** Renomear/Editar, Mover/Filtrar se aplicável e Excluir.
  Não usar `role="menu"` sem comportamento completo; preferir popover com grupo
  de botões nativos, nome acessível, Escape e ordem de foco previsível.
- **Desktop:** popover ancorado ao acionador, sem sair da janela; clique fora
  fecha quando previsto. **Mobile:** `BottomSheet` existente com título,
  descrição e controles com alvos confortáveis.
- Confirmação de exclusão permanente usa overlay superior, foco inicial menos
  destrutivo (Cancelar), Tab/Shift+Tab contidos, Escape/cancelar quando
  permitido, restauração de foco e fallback se o acionador sumiu.

## Modo de concentração

Recurso P2 para editor expandido. Recolhe Organização e Lista, mantém um botão
visível e nomeado “Sair do modo de concentração”, preserva nota/caret/scroll e
aplica largura de leitura confortável (não uma linha ilimitada de texto). Ao
sair, restaura os painéis e a seleção anteriores. O modo não liga, desliga nem
altera `FocusRuntime`/Pomodoro. Movimento reduzido preserva a troca funcional
sem animação espacial.

## Componentes: proposta e reutilização

### Infraestrutura existente a reutilizar

| Necessidade | Componente/hook existente | Uso previsto / limite |
| --- | --- | --- |
| Bottom Sheet e overlay mobile | `shared/components/BottomSheet.tsx` | Pastas/tags, comandos, formatos adicionais e ações mobile; reutilizar `labelledBy` e conteúdo acessível. |
| Foco/modal/camadas | `shared/hooks/useModalFocus.ts`, `useDismissibleLayer.ts`, `overlayLayers.ts` | Foco inicial/restauração, Escape só na camada superior, contenção e outside click conforme interação. Não criar um segundo focus trap. |
| Feedback de resultado e operação | `DataResultFeedback`, `OperationStatus` | Erros de save visíveis/alert apropriado e anúncio de sucesso sem toast duplicado. |
| Shell e navegação | `DashboardLayout`, `MobileLayout`, `DesktopHeader`, `MobileHeader`, `BottomNavigation` | Preservar estrutura global e integrar rotas mantendo o FocusRuntime montado; não redesenhar nem duplicar o cabeçalho. |
| Busca / composição de dados | `GlobalSearch`, `dashboardSearch`, `NoteRepository`, `dashboardDataSource` | Evoluir a integração por contrato na fase de integração; hoje busca e repositório são locais e não fornecem APIs de nota. |
| Ícones e movimento | Lucide React, Motion, `MotionConfig reducedMotion="user"` | Nomes acessíveis vêm de botões/labels, não do glyph; animação apenas quando comunica transição e respeita redução de movimento. |

Não foi localizado um componente genérico compartilhado Button/Input para
reutilização direta. Até necessidade real em outro consumidor, usar elementos
HTML nativos e os tokens/classes existentes na feature; não criar abstrações
shared por antecipação. Não há ainda uma infraestrutura de rich-text/editor.

### Árvore conceitual (não são arquivos criados)

```text
NotesPage
├── NotesWorkspace (layout responsivo; abaixo do shell existente)
│   ├── NotesOrganizationPanel
│   │   ├── NotesCollectionNavigation
│   │   ├── FolderList / FolderActions
│   │   └── TagList / TagActions
│   ├── NotesListPanel
│   │   ├── NotesListHeader (contexto, pesquisa, filtros/ordem)
│   │   ├── NotesList / NoteListItem
│   │   └── NotesListEmptyState / NotesListError
│   └── NoteEditorPanel
│       ├── NoteEditorHeader (título, pasta, tags, status, ações)
│       ├── BlockFormattingToolbar
│       ├── BlockEditor
│       │   ├── EditorBlock (por tipo)
│       │   ├── BlockInsertionControl
│       │   └── BlockActionsPopover
│       └── EditorStatus
├── NotesMobileRoutes (lista/pastas/tags/arquivadas/lixeira/editor)
├── SlashCommandPopover (desktop) / SlashCommandSheet (mobile)
├── NoteActionsSheet / FolderActionsSheet / TagActionsSheet
└── PermanentDeleteDialog
```

Essa decomposição pode mudar após a AN.3. Componentes existem somente se
separação e reutilização reais justificarem; não criar pastas/classes vazias.

## Acessibilidade e comportamento adaptável

- Usar landmarks e headings em ordem, navegação/tabs como links ou botões com
  estado explícito; não implementar tabs ARIA sem o padrão de teclado associado.
- Pesquisa, título, tags e filtros têm labels persistentes. Botões ícone recebem
  nome acessível; ícones decorativos são ocultos da árvore.
- Focus ring opaco e visível em superfícies escuras; foco permanece visível em
  painéis com scroll, sem ser coberto pelo cabeçalho. Ao navegar entre telas
  mobile, foco vai ao título da tela; ao abrir modal, foco vai a controle
  apropriado e retorna ao acionador.
- Controles primários mobile visam 44×44 CSS px e não se sobrepõem; conteúdo
  reflow em 320 CSS px/zoom sem bloquear leitura ou formulário.
- Reordenação tem alternativas “Mover para cima/baixo”; inserção e conversão
  funcionam sem drag. Não usar cor isolada para favoritos, fixadas, checklist,
  erro ou estado de salvamento.
- `prefers-reduced-motion` remove movimento não essencial, mantendo feedback,
  estado, foco e possibilidade de fechar a camada.
- Editor rico requer teste manual posterior com leitores de tela e navegação
  real do caret/toolbar; testes axe são complemento e não certificam WCAG.

## Escopo incremental

| Fase AN.1 | Elementos/interações de UX relacionados |
| --- | --- |
| MVP P1 | Layout desktop/tablet/mobile, Todas/Recentes e pasta, pesquisa, estados vazios/erro/loading, editor com bloco inicial, toolbar fixa e slash menu, autosave status, lixeira/restauração, confirmação permanente, integração com captura/widget/busca e importação segura. Corresponde a RF01–RF05, RF10–RF11, RF13–RF16, RF20, RF22–RF25, RF27–RF31 e RF35–RF39. |
| Versão completa P2 | Favoritas/fixadas/arquivadas, filtros/ordem, tags, duplicação de notas e blocos, highlight, toolbar flutuante e modo de concentração. Corresponde a RF06–RF09, RF12, RF17–RF19, RF21, RF26, RF32–RF34. |
| Expansões P3 | Sincronização entre dispositivos, imagens/tabelas/anexos/equações/listas recolhíveis/incorporações e extensões listadas na AN.1. Nenhum destes itens bloqueia o MVP. |

Recursos da versão completa não devem aparecer como controle inativo no MVP.
Itens ainda não definidos não são simulados com dados ou ações fictícias.

## Decisões pendentes para refinamento

1. Validar larguras/gutters reais com protótipo; mínimo real do editor e
   comportamento tablet em 768 CSS px e paisagem curta.
2. Confirmar se título é campo separado/derivado, tela de edição do título e
   como “Sem título” aparece em resultados e duplicações.
3. Definir contexto/retorno ao salvar ou cancelar edição, foco entre panes,
   posição da toolbar e expansão dos painéis recolhidos.
4. Definir rótulos/filtros/ordenações exatos, ativas vs arquivadas/lixeira,
   ranking de notas fixadas e destino ao restaurar.
5. Definir navegação mobile detalhada para a navegação inferior atual e acesso
   a todas as seções sem adicionar destinos fictícios.
6. Fechar na AN.3 formato dos blocos, comandos, formatação, code languages,
   conversões, undo/redo, colagem e persistência de seleção.
7. Definir estados e ações de conflito/retry após estratégia técnica; aqui a UX
   proíbe descarte/sobrescrita silenciosos, não especifica o algoritmo.
8. Validar labels, focus management, reflow, contraste final, hit targets e
   efeitos de teclado virtual em protótipos/testes das próximas fases.

## Critério de conclusão da AN.2

Considerar o design pronto para AN.3 quando: os fluxos/telas e estados desta
especificação forem revisados; a responsividade e o retorno entre contexto de
lista/editor estiverem consistentes com RFs da AN.1; as áreas sem decisão
estiverem identificadas sem fixar comportamento de produto; componentes
reutilizáveis existentes e pontos não compartilhados estiverem claros; e uma
revisão de acessibilidade dos protótipos confirmar teclado, foco, reflow e
alternativas a drag. Este documento, sozinho, não valida renderização visual ou
conformidade WCAG.

## Atualização de equivalência visual AN.7.3

Os dois protótipos usam o mesmo documento e a mesma largura de leitura. No
Tiptap, listas mantêm marcadores/números visíveis, checklists usam alinhamento
de duas colunas e estado Emerald, callouts têm ícone informativo e o idioma de
código é exposto ao selecionar o bloco. O foco do editor só recebe contorno em
foco visível. A comparação de capturas, testes e limitações está em
[EDITOR_COMPARISON.md](EDITOR_COMPARISON.md). Destaque de sintaxe não está
habilitado; a barra de linguagem configura metadado do bloco e não colore o
código. As capturas em Chromium não substituem avaliação do proprietário em
dispositivo ou tecnologia assistiva real.
