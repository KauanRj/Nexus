# Requisitos do módulo de Anotações

**Estado:** requisitos consolidados na AN.1; modelo e API backend implementados
nas AN.4–AN.5; página e navegação visual responsivas iniciais implementadas na
AN.6 e refinadas na AN.6.1. A integração remota, escrita e editor por blocos
permanecem pendentes.

**Direção aprovada:** editor por blocos inspirado no Notion, com três painéis
recolhíveis no desktop e telas independentes no mobile.

**Fonte técnica:** código em `nexus-frontend/src/features/notes`, integração do
Dashboard e backend `auth`/`user`. O modelo persistido está documentado em
[DATA_MODEL.md](DATA_MODEL.md); contratos REST disponíveis em
[API_CONTRACT.md](API_CONTRACT.md).
Uma proposta responsiva está registrada em [UX_DESIGN.md](UX_DESIGN.md) (AN.2)
e ainda depende de validação por protótipo. A arquitetura e avaliação do editor
estão descritas em [ARCHITECTURE.md](ARCHITECTURE.md) e
[EDITOR_EVALUATION.md](EDITOR_EVALUATION.md) (AN.3). BlockNote foi aprovado
como candidato para prototipação, sem instalação ou adoção definitiva.

## Objetivo e escopo

Evoluir a captura e as operações simples de notas recentes no Dashboard para um
módulo completo de Anotações. A direção inclui organização, edição rica por
blocos, persistência autenticada no PostgreSQL e continuidade das integrações
existentes. A implementação deve permanecer no monólito modular NEXUS e seguir
a Definition of Done de [padrões de engenharia](../../ENGINEERING_STANDARDS.md).

O primeiro recorte planejado é o MVP listado neste documento. Requisitos são
verificáveis, mas não substituem decisões de domínio, design, arquitetura e
contrato a serem tomadas nas etapas AN.2–AN.5. Não há prazo atribuído.

## Estado atual

### Implementado no frontend

- `Note` é atualmente um registro simples com `id`, `content`, `createdAt` e
  `updatedAt` opcional. Não existe campo `title`, pasta, tag ou estado de ciclo
  de vida.
- `noteStore` permite criar, editar conteúdo e excluir notas no dispositivo.
  A criação atual rejeita conteúdo vazio; edição não altera `updatedAt` quando
  não há mudança efetiva. Novas notas recebem UUID e timestamps ISO; registros
  legados com IDs não UUID e sem `updatedAt` ainda são aceitos pelo schema de
  compatibilidade.
- Zustand persiste a coleção sob a chave `nexus_notes`, usando a camada
  compartilhada de persistência validada, migração de versão 0 para 1,
  recuperação e proteção contra corrupção/versão futura. Não há sincronização
  com backend e os dados não são isolados por conta no navegador.
- O `NoteRepository` assíncrono do Dashboard expõe `list`, `create`, `update` e
  `delete`, atualmente implementados pelo adaptador local. A camada devolve
  `DataResult` e verifica falhas do storage/rollback.
- O widget “Anotações recentes” mostra até três registros e oferece visualizar,
  editar e excluir. A captura rápida cria nota de texto; seu campo atual limita
  a entrada a 500 caracteres. O fluxo de formulário atual não cria nota vazia.
- A busca global inclui o conteúdo das notas, mas não título, pasta ou tags.
  Na baseline da AN.1, a navegação mobile “Notas” apontava ao widget do
  Dashboard e não havia rota da biblioteca. AN.6 adicionou a rota e shell
  somente leitura; a migração para fonte remota continua pendente.
- Há cobertura de schema, store, compatibilidade legada, captura/edição/exclusão,
  busca e falha de persistência nos testes existentes. Isso não valida os
  requisitos novos deste documento.

### Backend existente

O backend implementa os módulos `auth`, `user` e `shared`. As rotas
`/api/v1/auth/*` e `/api/v1/users/*`, autenticação, autorização, CSRF, CORS,
ProblemDetail, PostgreSQL e Flyway existem. A tabela `usuarios` e as tabelas de
sessão são as únicas estruturas de domínio atuais; as migrations existentes
V1–V3 não contêm anotações. Não há pacote funcional `notes`, entidade,
repositório, endpoints ou testes de contrato para notas. As pastas vazias de
domínios futuros não são implementação.

A sessão atual é de conta única e o endpoint público de setup segue um
bloqueador de publicação, conforme a [política de segurança backend](../../../nexus-backend/docs/SECURITY.md).
O módulo de notas deverá derivar o proprietário do principal autenticado e
validar sua propriedade em cada leitura e mutação; não poderá confiar em owner
arbitrário enviado pelo cliente.

## Prioridade e fases

- **P1 — MVP:** necessário para a primeira página completa e fluxo confiável de
  criação, edição, organização básica e persistência autenticada.
- **P2 — Versão completa inicial:** amplia organização, produtividade e
  ferramentas do editor depois do núcleo.
- **P3 — Expansão futura:** exige decisões ou capacidade adicional e não é
  condição para o MVP nem para a primeira versão completa.

| Fase | Conteúdo principal | Requisitos |
| --- | --- | --- |
| MVP (P1) | CRUD e lixeira; editor inicial por blocos; formatação e comandos; autosave; pastas; pesquisa; PostgreSQL; Dashboard, busca global e captura rápida; importação local recuperável. | RF01–RF05, RF10–RF11, RF13–RF16, RF20, RF22–RF31, RF35–RF39. |
| Versão completa inicial (P2) | Organização avançada, descoberta e ferramentas extras do editor. | RF06–RF09, RF12, RF17–RF19, RF21, RF32–RF34. |
| Expansões futuras (P3) | Sincronização coordenada entre dispositivos e tipos de bloco com dependências adicionais. | RF40 e extensões enumeradas em “Expansões”. |

O conteúdo mínimo do MVP deve ser avaliado junto ao contrato do editor: bloco
parágrafo, títulos H1–H3, listas com marcadores/numeradas, checklist, código,
citação, divisor e callout. A ordem proposta não é uma decisão de implementação.

### Requisitos funcionais e critérios de aceite

Cada critério abaixo pode ser convertido em casos de teste nas fases de
implementação. A persistência deve confirmar sucesso antes de apresentar
feedback de sucesso. “Proprietário atual” significa usuário autenticado obtido
no servidor, não um ID de owner aceito do formulário.

| ID | Prioridade / fase | Requisito e critério verificável |
| --- | --- | --- |
| RF01 | P1 / MVP | Criar anotação. Uma nota nova recebe identidade única, timestamps e proprietário; pode começar vazia e então é exibida como “Sem título”; falha ao salvar não é apresentada como sucesso. |
| RF02 | P1 / MVP | Editar anotação. Alterações persistidas reaparecem após recarga; `createdAt` não muda e `updatedAt` só muda quando o conteúdo realmente muda. |
| RF03 | P1 / MVP | Mover para lixeira. Nota deixa listas ativas, permanece recuperável e não perde conteúdo. |
| RF04 | P1 / MVP | Restaurar da lixeira. Nota restaurada mantém identificador, conteúdo e proprietário; eventual data de mudança de ciclo de vida segue a convenção de timestamps definida na AN.4/AN.5. |
| RF05 | P1 / MVP | Excluir permanentemente. Exige confirmação explícita; após sucesso, a nota não pode ser restaurada nem aparecer em consultas ativas/lixeira. Cancelar mantém a nota. |
| RF06 | P2 / completa | Duplicar anotação. A cópia recebe novo UUID, pertence ao proprietário atual e não altera a original; campos e propriedades de ciclo de vida copiados devem ser definidos antes da implementação. |
| RF07 | P2 / completa | Favoritar/desfavoritar. A ação alterna estado persistido, mantém conteúdo e aparece corretamente após recarga. |
| RF08 | P2 / completa | Fixar/desafixar. A ação é independente de favorito; notas fixadas têm prioridade na ordenação aplicável, sem perder ordenação secundária definida. |
| RF09 | P2 / completa | Arquivar/desarquivar. A nota sai da lista ativa e pode ser encontrada/restaurada da área de arquivadas sem ser confundida com lixeira. |
| RF10 | P1 / MVP | Salvar automaticamente. Alterações passam pelos estados Salvo, Alterações pendentes, Salvando, Falha, Sem conexão e Conflito; sucesso só aparece após confirmação persistida e rascunho permanece em falha. AN.3 propôs debounce inicial de 750 ms; implementação e política de recuperação permanecem para as fases seguintes. |
| RF11 | P1 / MVP | Pesquisar título e conteúdo. Resultados correspondem a ambos os campos sem distinção de caixa/acentos conforme convenção existente de busca; notas fora da lista ativa só aparecem quando o escopo escolhido incluir essa coleção. |
| RF12 | P2 / completa | Filtrar e ordenar. Cada filtro/ordem tem nome, estado vazio e critério determinístico documentados; combinação e persistência de preferências serão definidas antes de implementar. |
| RF13 | P1 / MVP | Criar pasta. Pasta recebe identidade e proprietário; pode existir sem notas. |
| RF14 | P1 / MVP | Renomear pasta. O nome atualizado aparece em listas e editor sem alterar as notas associadas. |
| RF15 | P1 / MVP | Excluir pasta. A operação não exclui suas notas; AN.4 definiu desvincular `pasta_id` na mesma transação antes de remover a pasta, preservando as notas sem pasta. |
| RF16 | P1 / MVP | Mover nota entre pastas. A pasta de destino é validada por proprietário; conteúdo e identidade da nota permanecem. |
| RF17 | P2 / completa | Criar tag. A tag recebe identidade e proprietário e pode ser associada a mais de uma nota. |
| RF18 | P2 / completa | Associar múltiplas tags. Uma nota aceita várias tags; associação repetida não duplica relação. |
| RF19 | P2 / completa | Editar/excluir tag. Renomear atualiza suas exibições; excluir a tag não exclui notas nem conteúdo. |
| RF20 | P1 / MVP | Visualizar notas recentes. A lista apresenta a ordenação definida por atividade de edição/criação e liga cada item à nota correta; preserva a função compacta do widget atual. |
| RF21 | P2 / completa | Visualizar favoritas, fixadas e arquivadas. Cada visão usa estado persistido; favoritos, fixação, arquivo e lixeira permanecem distinguíveis. |
| RF22 | P1 / MVP | Adicionar blocos. O editor permite adicionar os tipos acordados: parágrafo, H1–H3, listas com marcadores/numeradas, checklist, código, citação, divisor e callout. |
| RF23 | P1 / MVP | Editar blocos. Texto e propriedades permitidas são editáveis por mouse, toque e teclado; edição preserva a ordem e os demais blocos. |
| RF24 | P1 / MVP | Excluir blocos. Ação afeta apenas o bloco solicitado; exclusão de último bloco e prevenção de perda acidental precisam da regra de domínio definida na AN.3. |
| RF25 | P1 / MVP | Reordenar blocos. Nova ordem permanece após salvar/recarregar e há alternativa operável sem arrastar. |
| RF26 | P2 / completa | Duplicar bloco. A cópia tem identidade própria, fica na posição determinada pelo comportamento definido e não altera conteúdo do original. |
| RF27 | P1 / MVP | Converter tipo de bloco. Conversões suportadas preservam o texto e são testadas individualmente; conversões com perda exigem comportamento explícito definido antes do aceite. |
| RF28 | P1 / MVP | Menu de comandos com barra. Digitar `/` oferece comandos disponíveis; itens podem ser filtrados e escolhidos por teclado e toque; o comando escolhido age no bloco correto. |
| RF29 | P1 / MVP | Formatação de texto rico. Formatos aprovados podem ser aplicados/removidos e persistem; valores e toolbar não dependem apenas de cor. A lista exata de marcas será definida na AN.3. |
| RF30 | P1 / MVP | Atalhos Markdown. Atalhos/documentados convertem padrões apenas no contexto esperado e não modificam texto inadvertidamente; padrões suportados serão especificados na AN.3. |
| RF31 | P1 / MVP | Desfazer/refazer. Operações suportadas podem ser desfeitas e refeitas sem alterar notas alheias nem perder conteúdo ainda não confirmado; limites do histórico serão definidos. |
| RF32 | P2 / completa | Destaque de sintaxe. O bloco de código mantém texto original editável e destaca a linguagem suportada; não executa o código inserido. Linguagens e fallback serão definidos. |
| RF33 | P2 / completa | Barra flutuante de formatação. Surge para seleção de texto aplicável, permanece acessível por teclado/leitor de tela e não cobre controles ou perde a seleção ao interagir. |
| RF34 | P2 / completa | Modo de concentração. Reduz distrações visuais sem alterar conteúdo, persistência, navegação de saída, teclado ou preferências de movimento reduzido. |
| RF35 | P1 / MVP | Persistir no PostgreSQL. Operações autenticadas leem/escrevem dados pertencentes ao principal; dados sobrevivem a reload/novo login e tentativa cross-owner não revela nem altera registro alheio. |
| RF36 | P1 / MVP | Integrar à busca global. Notas elegíveis aparecem em resultados por título/conteúdo e navegam para a nota na página completa; busca fechada não deve manter inscrições desnecessárias nos stores. |
| RF37 | P1 / MVP | Integrar ao widget de notas. O widget exibe notas recentes por ordenação e atualização acordadas, abre a página/nota correta e continua funcional quando oculto sem manter estado paralelo. |
| RF38 | P1 / MVP | Integrar à captura rápida. Captura atual continua criando nota sem interromper o fluxo; o conteúdo aparece no módulo completo e falha mantém rascunho/feedback sem falsa confirmação. |
| RF39 | P1 / MVP | Importar notas locais com segurança. Prévia/contagem, mapeamento ao usuário explicitamente autenticado, preservação do original, recuperação e idempotência permitem repetir a importação sem duplicar notas; conflito não sobrescreve silenciosamente. |
| RF40 | P3 / expansão | Sincronizar entre dispositivos conectados. Edições salvas em uma sessão autorizada ficam disponíveis em outra conforme consistência/latência acordadas; conflitos são detectados e resolvidos sem sobrescrita silenciosa. Modo quase em tempo real não é presumido. |

### Tipos de bloco

Tipos previstos para o editor por blocos: parágrafo; títulos H1, H2 e H3; lista
com marcadores; lista numerada; checklist; bloco de código; citação; divisor;
callout. Critérios de teclado, nomes acessíveis, leitura semântica e conversão
devem ser definidos na AN.2/AN.3.

**Futuros, fora do MVP e da versão completa inicial:** imagens, tabelas, anexos,
equações matemáticas, listas recolhíveis e incorporações externas. Links entre
notas, histórico de versões, templates, exportação, colaboração e inteligência
artificial também são expansões, sem escopo detalhado aprovado nesta AN.1.

## Requisitos não funcionais

| ID | Área | Critério verificável para a implementação |
| --- | --- | --- |
| RNF01 | Responsividade | Os fluxos essenciais cabem e permanecem utilizáveis nas larguras e orientações estabelecidas pela baseline de acessibilidade; desktop usa três painéis, mobile usa telas de lista, pastas, tags e editor independentes. Proporções e breakpoints propostos em AN.2 precisam de validação por protótipo. |
| RNF02 | Acessibilidade | Semântica, nome acessível, teclado, foco, labels, estados, contraste, movimento reduzido, reflow e feedback seguem [ACCESSIBILITY_BASELINE.md](../../ACCESSIBILITY_BASELINE.md); critérios axe não substituem revisão manual/assistiva. |
| RNF03 | Segurança/owner | Toda operação backend é autenticada/autorizada por proprietário derivado do principal; entradas são validadas e conteúdo rico é armazenado/renderizado segundo política segura definida na AN.3. |
| RNF04 | Performance | Listas, editor, pesquisa e autosave são medidos com volume representativo; evitar renderizações/gravações redundantes, queries N+1 e carregamento de dados de notas fora do contexto requerido. Alegações exigem benchmark comparável. |
| RNF05 | Integridade | UUIDs, relações, datas, constraints, transações, exclusão lógica e migrações preservam invariantes; falha de persistência não é sucesso nem descarta silenciosamente conteúdo. |
| RNF06 | Usabilidade | Estados vazios, erro, confirmação permanente, pendência de save, offline e conflito explicam situação e próxima ação sem depender só de cor. |
| RNF07 | Manutenibilidade | Responsabilidades da feature permanecem modulares; entidade/DTO, UI/persistência e domínios permanecem separados; não adicionar abstrações genéricas sem consumidores concretos. |
| RNF08 | Testabilidade | Schemas/regras, serviços/repos, contrato HTTP/owner, transação, editor, importação, estados de falha e fluxo responsivo são cobertos por testes adequados; E2E mockado é identificado como tal. |
| RNF09 | Consistência visual | Reutiliza Dark Emerald, Friendly UI, Clean Design, DM Sans/Manrope, Lucide e Motion existentes, com tokens/componentes compartilhados; não implica redesenho do shell. |
| RNF10 | Recuperação | Rascunhos sobrevivem a erro de rede/servidor e falhas de armazenamento local; importação e autosave mantêm cópia recuperável segundo estratégia da AN.3. |
| RNF11 | Compatibilidade local | Registros legados em `nexus_notes`, inclusive IDs históricos não UUID, permanecem recuperáveis e mapeáveis; nenhuma importação altera/remove a origem antes de confirmação verificável. |
| RNF12 | Conflitos | Edições concorrentes são detectadas por versão/etag ou estratégia a decidir; conflito é apresentado e não é resolvido por last-write-wins silencioso sem aprovação. |

## Regras de negócio

Os itens a seguir refletem regras aprovadas nesta etapa. Quando houver uma
decisão complementar, o item fica explicitamente pendente em vez de inferir
comportamento:

| ID | Regra |
| --- | --- |
| RN01 | Cada anotação tem identificador próprio; duplicação cria outro identificador. |
| RN02 | Cada anotação e organização backend pertencem a um usuário autenticado; o servidor deriva esse proprietário da sessão e verifica acesso em cada operação. |
| RN03 | Pasta é opcional. Uma nota pode não estar em pasta. Pastas não formam hierarquia até decisão explícita. |
| RN04 | Uma nota pode possuir múltiplas tags; regras de unicidade de nomes de pasta/tag ainda precisam ser decididas. |
| RN05 | Favoritar e fixar são estados independentes; notas fixadas têm prioridade de listagem. Regras de desempate precisam ser definidas. |
| RN06 | Arquivamento não equivale a exclusão; lixeira é estado recuperável; exclusão permanente é irreversível após confirmação. |
| RN07 | Excluir uma pasta não exclui automaticamente as notas: a operação transacional desvincula as notas (`pasta_id = NULL`) antes de remover a pasta. |
| RN08 | Excluir uma tag não exclui automaticamente notas ou conteúdo; apenas remove a associação. |
| RN09 | `createdAt` é imutável. `updatedAt` só muda quando ocorre alteração efetiva de conteúdo ou propriedade editável. AN.4 usa `TIMESTAMP`/`LocalDateTime`, conforme o padrão atual; formato e timezone no contrato serão definidos na AN.5. |
| RN10 | Uma nota pode iniciar vazia. O título é campo persistido separado, inicialmente vazio; a interface usa o rótulo “Sem título” sem gravá-lo como conteúdo. |
| RN11 | Rascunho/conteúdo não confirmado deve ser preservado em falha; nenhum fluxo de erro deve limpar conteúdo silenciosamente. |
| RN12 | Sucesso de criar/editar/mover/importar/excluir só é confirmado depois de persistência bem-sucedida. Erro deve permanecer acionável e não duplicar registros ao tentar novamente. |
| RN13 | Importação não cria duplicações em repetição; estratégia de identificação, colisões de UUID legado e merge exigem critério aprovado antes de importar. |
| RN14 | Conflito de edição é sinalizado e nunca sobrescreve alterações de outra sessão silenciosamente; política de escolha/merge ainda está pendente. |
| RN15 | Exclusão permanente requer confirmação; cancelar a confirmação não muda estado nem posição da nota. |
| RN16 | A nota só é acessível ao seu proprietário; IDs previsíveis ou fornecidos pelo cliente não concedem acesso. Identificadores novos devem ser UUID conforme padrões backend, com compatibilidade legada tratada no importador. |

## Critérios de aceite transversais e rastreabilidade

Além do critério de cada RF, os seguintes cenários são obrigatórios para
aceitar os fluxos aplicáveis:

| Cenário | Requisitos relacionados | Resultado exigido |
| --- | --- | --- |
| Create/edit/load e persistência | RF01–RF02, RF10, RF22–RF31, RF35 | Criar/editar, recarregar e consultar retorna o mesmo estado confirmado; `createdAt` e UUID preservados; `updatedAt` não varia em operação sem mudança. |
| Busca e organização | RF11–RF21, RF36 | Pesquisa/filtros/listas refletem pasta, tags e estados corretos; sem resultados mostra estado acessível; navegação abre item correto. |
| Ciclo de vida | RF03–RF05, RF09, RF15, RF19 | Arquivar, lixeira, restaurar e excluir permanentemente têm estados separados; excluir pasta/tag preserva notas; cancelamento preserva todos os dados. |
| Editor | RF22–RF34 | Blocos persistem e mantêm ordenação; operação por teclado/toque tem alternativa; desfazer/refazer e conversões não perdem conteúdo sem aviso. |
| Autorização | RF35, RN02, RN16 | Usuário A não consegue listar, ler, editar, mover, restaurar, excluir ou duplicar dados de B; owner não é obtido de input do cliente. Testar 401/403/404 conforme o contrato escolhido sem revelar existência alheia. |
| Autosave e falhas | RF10, RN11–RN14, RNF10, RNF12 | Em timeout, offline, erro 4xx/5xx e conflito, rascunho persiste no cliente e UI anuncia falha/conflito; não mostra salvo nem gera duplicata na tentativa. |
| Importação | RF39, RN11, RN13 | Fonte `nexus_notes` permanece intacta até confirmação explícita; prévia informa contagens; duas tentativas não duplicam; dados inválidos/legados são recuperáveis e associam-se ao usuário confirmado. |
| Dashboard/busca/captura | RF20, RF36–RF38 | Widget mantém acesso rápido e dados consistentes; busca pesquisa notas elegíveis; captura continua funcional e fluxo rápido chega à nota completa, inclusive após falha recuperável. |
| Responsividade/acessibilidade | RNF01–RNF02, RNF06 | Desktop três painéis e telas mobile independentes operam com teclado, toque, reflow, movimento reduzido e foco/feedback; validação em navegador e assistiva é registrada separadamente. |

Contrato de API, status, regras de paginação, conteúdo de blocos e esquema do
editor terão casos de contrato próprios na AN.5 em diante. Testes com API simulada
não substituem os testes de autorização e PostgreSQL real em `nexus_test_db`.

## Experiência e direção visual

**Desktop:** preservar o cabeçalho NEXUS e fornecer painel lateral de
organização, painel intermediário de lista e painel principal de edição. Painéis
podem recolher; haverá modo de concentração. A proposta de larguras, fluxos e
estados está em [UX_DESIGN.md](UX_DESIGN.md) (AN.2), sujeita a validação; o
comportamento técnico e modelo de blocos/editor seguem para AN.3.

**Mobile:** fluxos em telas independentes para lista, pastas, tags e editor;
Bottom Sheets para ações e seleção/inserção de blocos; barra de formatação
compacta e FAB para criar nota. Navegação de retorno, foco, teclado virtual,
safe areas e salvamento não podem depender de um painel desktop comprimido.

Preservar Dark Emerald, Friendly UI, Clean Design, DM Sans/Manrope, Lucide,
Motion e a infraestrutura compartilhada de foco/overlays. Respeitar
`prefers-reduced-motion` e reutilizar os componentes acessíveis existentes,
sem afirmar validação em aparelho físico.

## Autosave e falhas — decisão conceitual

Estados visíveis: **Salvo**, **Alterações pendentes**, **Salvando**, **Falha**,
**Sem conexão** e **Conflito de edição**. Autosave pode agrupar digitação por
debounce, mas debounce isolado não é garantia de persistência: decidir flush em
blur/navegação/fechamento, serialização de requests, versão concorrente, retry,
idempotência e cópia local recuperável na AN.3. Nenhum intervalo, fila offline,
consistência ou tecnologia é decidido nesta etapa. O indicador não deve anunciar
cada tecla; mensagens importantes devem ser acessíveis sem anúncios
duplicados.

## Dependências e limites

- **Frontend atual:** feature `notes`, schema/store Zustand, storage validado,
  `DataResult`, `NoteRepository` e adaptador `localDashboardDataSource`;
  `RecentNotesCard`, `NoteActionsMenu`, captura rápida e busca global.
- **Backend atual:** `auth`/`user` fornecem principal, status de conta,
  autenticação, autorização HTTP, DTOs, ProblemDetail e conexão PostgreSQL/
  Flyway. Não há integração de notas implementada.
- **Arquitetura:** módulo de domínio segue [arquitetura backend](../../../nexus-backend/docs/ARCHITECTURE.md),
  API atual sob `/api/v1` e erros de [`API.md`](../../../nexus-backend/docs/API.md).
  Dados do usuário não podem depender de `shared` ou de controller de outra
  feature para regras de negócio.
- **Acessibilidade/performance:** infraestrutura e limitações estão em
  [ACCESSIBILITY_BASELINE.md](../../ACCESSIBILITY_BASELINE.md) e
  [PERFORMANCE_BASELINE.md](../../PERFORMANCE_BASELINE.md).
- **Segurança existente:** setup inicial ainda é bloqueador de publicação; não
  confundir a conta única atual com isolamento de propriedade suficiente para
  dados de notas em futuras contas/ambientes compartilhados.

## Decisões pendentes

As próximas etapas devem resolver explicitamente, sem assumir regras implícitas:

1. Modelo de documento: title separado ou derivado; conteúdo de blocos como JSON,
   entidades relacionais ou alternativa; IDs e versionamento de blocos; blocos
   mínimos/vazios; limites de tamanho e limites de lista.
2. Política de edição: editor/lib, serialização, marks/formatação, atalhos,
   conversões suportadas, undo history, colagem/importação HTML/Markdown,
   sanitização e conteúdo permitido.
3. Ciclo de vida: ordenação de fixadas/favoritas, desempate, lixeira/retention,
   restauração de nota arquivada/lixeira, último bloco e recuperação após
   exclusão acidental.
4. Organização: pasta raiz vs sem pasta, pastas aninhadas, nomes duplicados,
   limites e ordenação; unicidade/normalização de tags e sua cor/representação.
5. API/persistência: endpoints, paginação e filtros, isolamento por owner,
   versionamento otimista, transações de tags/pastas/blocos, índices, soft delete,
   arquivamento e migrations Flyway incrementais.
6. Autosave/sincronização: debounce, flush, retry, offline, idempotência,
   concorrência entre abas/dispositivos, resolução de conflito, cache e eventual
   autoridade entre Zustand e TanStack Query.
7. Importação local: selecionar conta de destino, pré-visualização, matching
   (UUID/content/hash), notas legadas sem UUID, colisões, duplicatas preexistentes,
   falhas parciais e política para manter/remover o original.
8. Busca, filtros e sort: escopo entre ativa/arquivada/lixeira, ranking, campos
   pesquisáveis, regra de “recente” e parâmetros/filtros que merecem persistir.
9. Expansões: colaboração, links entre notas, versões, templates, exportação,
   anexos/imagens/tabelas/equações/incorporações e IA. Provedor externo não pode
   receber conteúdo privado sem decisão e consentimento explícitos.

## Roadmap de Anotações

Esta sequência é o plano do módulo; não é cronograma ou compromisso de entrega.

| Etapa | Entrega de planejamento/implementação |
| --- | --- |
| AN.1 | Concluída — requisitos, regras e critérios (este documento). |
| AN.2 | Concluída — design, fluxos desktop/mobile, estados e especificação visual. |
| AN.3 | Concluída — arquitetura proposta, avaliação de editores e estratégia conceitual. BlockNote aprovado apenas como candidato a protótipo. |
| AN.4 | Concluída — modelagem PostgreSQL, migrations V4/V5, entidades, repositórios e testes; ver [DATA_MODEL.md](DATA_MODEL.md). |
| AN.5 | Concluída — API REST, DTOs, autorização, validação e documentação do contrato. |
| AN.6 | Concluída — rota protegida, layouts responsivos e visualização somente leitura de notas locais; sem integração com a API. |
| AN.6.1 | Concluída — navegação global corrigida, indicador FocusRuntime compartilhado no shell, rolagem/painéis refinados e leitura mobile aprimorada; sem novo motor de timer ou gravação local/remota. |
| AN.7 | Editor por blocos, comandos, formatação e ferramentas da fase. |
| AN.8 | Integrações e importação de dados locais recuperável/idempotente. |
| AN.9 | Testes, segurança, performance e acessibilidade. |
| AN.10 | Validação final, documentação de resultados e aceite do módulo. |

AN.1–AN.6.1 estão concluídas dentro de seus escopos. AN.7–AN.10 permanecem
pendentes. A conclusão da página visual não implementa a integração da API,
edição por blocos, autosave ou importação.
