# Arquitetura técnica do módulo de Anotações

> **Atualização AN.7.3.B:** Tiptap 3.35.2 foi aprovado pelo proprietário como editor definitivo. A implementação ativa encapsula os tipos internos atrás do adaptador NEXUS↔Tiptap; BlockNote permanece somente no histórico desta arquitetura e comparação e não é mais dependência ou rota ativa. A demonstração ainda usa documento sintético e não persiste.

**Etapas:** arquitetura AN.3; persistência/API AN.4–AN.5; shell visual AN.6–AN.6.1; protótipo de editor AN.7.
**Estado:** modelo relacional, serviços e API REST foram implementados. A rota
protegida e a interface responsiva inicial exibem notas locais em modo somente
leitura. O editor BlockNote 0.57.1 foi prototipado em rota isolada e sem
persistência. A integração remota segue pendente; a adoção definitiva do editor
depende da revisão do bundle e das validações assistivas em dispositivos.

## Objetivo e fontes de verdade

Evoluir a captura local existente para uma feature modular autenticada que
preserve integração com Dashboard e dados legados. A arquitetura mantém a
separação atual entre React e API REST e segue [ARCHITECTURE.md](../../ARCHITECTURE.md),
[ENGINEERING_STANDARDS.md](../../ENGINEERING_STANDARDS.md),
[requisitos AN.1](REQUIREMENTS.md) e [design AN.2](UX_DESIGN.md).

### O que existe hoje

| Área | Evidência observada | Limite atual |
| --- | --- | --- |
| Modelo frontend | `features/notes/schemas/noteSchemas.ts`: `Note` com `id`, `content`, `createdAt`, `updatedAt?`; `legacyNoteSchema` aceita IDs históricos não UUID. | Não há título, bloco, pasta, tag, owner ou ciclo de vida. |
| Store local | `features/notes/stores/noteStore.ts`, Zustand `persist` e `createValidatedPersistStorage`; chave `nexus_notes`; normalização de conteúdo e não gravação quando update é igual. | É fonte local de dados hoje, sem isolamento por conta ou sync. Não pode continuar concorrendo com o backend como fonte canônica após migração. |
| Contrato de widget | `dashboard/data/contracts.ts` e `dashboardDataSource.ts`; repositório local oferece list/create/update/delete com `DataResult`. | O dashboard atual depende da fonte local e precisa de adaptação compatível. |
| Widget/captura | `RecentNotesCard`, `QuickNoteCapture`, `NoteActionsMenu`; recentes limitado a 3 e captura de texto com limite atual. | Sem título/blocos; comportamento do widget não representa a página completa. |
| Busca | `dashboard/search/dashboardSearch.ts` consulta coleção local de notas e conteúdo. | GlobalSearch suspende inscrições quando fechado; a futura busca remota deve continuar sob demanda e pesquisar título + conteúdo. |
| Serviço HTTP | `features/auth/services/api.ts` fornece `apiRequest`, access token em memória, `credentials: include`, CSRF em mutações e validação de resposta com Zod. | Cliente genérico vive sob auth; a decisão sobre extraí-lo para shared/API é separada e não deve ser feita nesta etapa documental. |
| TanStack Query | Declarado em `package.json` (`@tanstack/react-query` 5.108.7). | Nenhum QueryClient/provider/hook foi encontrado; a biblioteca ainda não é padrão efetivamente usado. |
| Backend | Spring Boot 4.2, Spring Security, JPA/Hibernate, PostgreSQL, Flyway, DTOs, services transacionais, repositórios e ProblemDetail. Módulos `auth`, `user`, `shared` e `notes`. | Notas têm API autenticada e escopo por proprietário em AN.5. Conta única atual não substitui autorização por owner. |

Não ler ou alterar armazenamento real do navegador é parte da implantação futura
da importação; esta auditoria usou apenas código e testes versionados.

## Arquitetura frontend proposta

```mermaid
flowchart LR
  Route[Notes route lazy] --> Page[NotesPage / workspace]
  Page --> Editor[Editor adapter lazy]
  Page --> Hooks[Feature query hooks]
  Hooks --> Query[TanStack Query cache remoto]
  Hooks --> Api[Notes HTTP service]
  Api --> SharedHttp[Cliente HTTP autenticado / CSRF]
  SharedHttp --> Rest[REST /api/v1/notes]
  Draft[Draft repository local, particionado por usuário] --> Editor
  UI[Zustand: seleção, filtros, painéis] --> Page
  Rest --> Backend[Backend notes]
```

### Organização conceitual da feature

```text
features/notes/
  pages/                 NotesPage e telas mobile (rota lazy)
  components/            workspace, painéis, listas, diálogos e estados
  editor/                editor adapter, schema UI, nodes/blocos e toolbar
  services/              notesApi e mapeamento ProblemDetail
  queries/               query keys, hooks de leitura/mutation e invalidação
  schemas/               DTOs, payload HTTP e documento canônico Zod
  types/                 modelos de domínio sem tipos do vendor
  adapters/              legado local ↔ importação; vendor ↔ modelo canônico
  drafts/                repositório local recuperável e política de revisão
  stores/                somente estado transitório de interface
  __tests__/              unit, componentes, serviços e adaptadores
```

É uma divisão por responsabilidade, não um mandato para criar pastas vazias.
Criar módulos shared apenas quando surgir um segundo consumidor independente.

### Responsabilidades e estado

- **TanStack Query — estado remoto:** proposta para listagens paginadas,
  detalhe da anotação, pastas/tags, busca, mutations, invalidação e estado de
  rede. É dependência instalada, mas sua integração precisa ser testada e
  aprovada no primeiro consumidor real.
- **Zustand — estado de interface:** seleção, painel aberto/recolhido, aba,
  pesquisa local não enviada, filtros em edição e navegação/restauração de
  contexto. Não persistir cópia canônica do documento aqui.
- **Editor — estado de edição em andamento:** o adapter do editor mantém caret,
  seleção e composição IME; não é fonte remota nem cache de múltiplas notas.
- **Rascunho local:** cópia recuperável identificada por usuário + nota,
  incluindo versão-base, revisão local e timestamps. É conteúdo não confirmado,
  explicitamente distinto do conteúdo do servidor. Remover somente após o ACK
  da revisão mais nova; apagar rascunho antigo não pode apagar estado ainda
  pendente.
- **Zod:** validar DTOs/respostas/payloads no frontend, inclusive ao restaurar
  rascunho e converter documento. A API continua validando de forma
  independente.

Não manter notas em paralelo no Query cache e numa coleção Zustand. Quando uma
mutation falhar, conservar o rascunho local e o snapshot remoto separado; ao
concluir, substituir/invalidate o Query cache com a resposta confirmada. Logout
ou troca de conta limpa dados remotos em memória e bloqueia acesso a rascunhos
de outro owner.

### Migração dos consumidores atuais

1. Manter inicialmente `DashboardDataSource`/`DataResult` como contrato dos
   widgets, introduzindo um adaptador remoto para operações já suportadas; não
   fazer `RecentNotesCard` chamar fetch diretamente.
2. Fazer `QuickNoteCapture` continuar usando o mesmo caso de uso de criação;
   feedback de sucesso só depois da confirmação backend, mantendo o rascunho em
   erro.
3. O widget recebe DTO resumido (ID, título de exibição, preview, updatedAt),
   limitado aos recentes. Não baixar documentos/blocos completos para o card.
4. A busca global chama a busca remota somente enquanto aberta e após consulta
   válida; preservar a otimização que evita assinaturas/consultas quando
   fechada. O alvo navega à página completa e só então carrega o documento.
5. Não migrar o estado pessoal de forma automática no mount. AN.8 apresenta
   prévia, escolhe owner após autenticação e mantém `nexus_notes` original até
   confirmação de importação completa/verificável.

## Arquitetura backend proposta

```mermaid
flowchart LR
  Web[NotesController / DTO] --> Service[NotesService / caso de uso]
  Service --> Auth[Principal autenticado]
  Service --> Repos[Notes / Folder / Tag repositories]
  Repos --> Entities[Entities + version]
  Entities --> DB[(PostgreSQL)]
  Service --> Mapper[Mapper domínio / DTO]
  Service --> Errors[ApiException / ProblemDetail]
```

Propor um pacote dono do domínio `notes` com controller, requests/responses,
service, repositories, entidades, mapper, validações e exceções próximas do
domínio. O controller converte HTTP e valida DTO; service aplica regras,
autorização por owner, transações e importação; repository limita cada consulta
ao usuário autenticado. Não chamar controllers/repositories de outro domínio.
Somente `User`/principal pode ser referenciado como identidade; não introduzir
permissões múltiplas fora de requisito.

### Relações conceituais (não modelagem final)

```mermaid
erDiagram
  USUARIO ||--o{ ANOTACAO : possui
  USUARIO ||--o{ PASTA : possui
  USUARIO ||--o{ TAG : possui
  PASTA o|--o{ ANOTACAO : organiza
  ANOTACAO }o--o{ TAG : classifica
```

Cada anotação, pasta e tag deve carregar owner derivado do principal. Consultas
por ID, lista, pesquisa, update, archive/trash/restore/delete e import precisam
validar owner no backend. Resposta para recurso alheio não pode revelar seu
título/conteúdo ou existência, conforme o contrato escolhido. Associação
anotação/tag e pasta opcional vêm da AN.1; cardinalidade, constraints, soft
delete, nomes e remoção segura estão implementados na migration AN.4 e
descritos em [DATA_MODEL.md](DATA_MODEL.md).

Limites por camada:

- **Controller:** HTTP `/api/v1`, DTOs, `@Valid`, status, `If-Match`/ETag e
  cookies/CSRF conforme método. Nunca serializar entidade JPA.
- **Service:** use cases e transação curta; sem rede externa dentro da
  transação. A importação usa lotes/idempotência com falhas reportáveis, não
  uma transação ilimitada para todo o localStorage.
- **Repository:** consultas por owner, paginação e fetch explícito de campos;
  evitar carregar relações/documentos completos na lista e evitar N+1.
- **Entity/model:** invariantes e versão; não aceitar owner vindo do payload.
- **Mapper:** DTO de lista separado do DTO completo; adaptar documento sem
  expor modelo JPA nem classe da biblioteca de editor.
- **Errors:** exceções de domínio convertidas ao `ProblemDetail` comum; conflito
  de versão usa 412 (`PRECONDITION_FAILED`) e falta de `If-Match` retorna 428.

## Documento e persistência do conteúdo

O armazenamento escolhido para AN.4 é híbrido: metadados relacionais e envelope
JSONB canônico da aplicação; veja [DATA_MODEL.md](DATA_MODEL.md). Não é o
formato interno do BlockNote.

| Alternativa | Fidelidade/consultas | Segurança/evolução/portabilidade | Avaliação para MVP |
| --- | --- | --- | --- |
| JSONB, documento completo | Preserva blocos, ordem, inline marks e props; consulta direta no bloco é possível, mas busca textual não deve depender de varrer JSON. | Validação de allowlist/version é essencial; JSONB é PostgreSQL específico. Migrar formato de editor dentro de JSON é factível com conversores explícitos. | **Hipótese recomendada** para corpo estruturado, se usar envelope versionado da aplicação e não gravar HTML cru. |
| Uma linha relacional por bloco | Consulta e atualização individual; identidade/ordem/relacionamento transparentes. | Muitas constraints, joins, transações, migrações e escrita por autosave; custo maior para nesting/inline text. | Possível se consultas por bloco/colaboração justificarem; não há evidência atual. |
| Markdown | Texto portátil, fácil de diff/search/export; não representa todas as propriedades/blocos nem editor estruturado fielmente. | Menor risco de HTML arbitrário, mas URLs/links e renderizador ainda requerem validação; conversão pode perder informação. | Bom formato de intercâmbio, não candidato canônico sem aceite explícito de perda. |
| HTML | Ampla interoperabilidade e rendering fácil. | Risco XSS, estilo/estrutura não controlados; sanitização rigorosa e consistência de HTML são obrigatórias. | Não recomendar como conteúdo canônico arbitrário. Usar somente como formato import/export sanitizado. |
| Híbrido: JSONB + colunas relacionais | JSONB para corpo, colunas title/folder/lifecycle/version para consultas e filtros. | Mantém metadados tipados; projeção de busca derivada precisa ser atualizada atomicamente e validada. | **Melhor hipótese**: metadados no modelo relacional e corpo JSONB versionado; projeção textual derivada somente se pesquisa e medição a justificarem. |

Proposta de envelope conceitual:

```json
{
  "schemaVersion": 1,
  "blocks": [
    { "id": "uuid", "type": "paragraph", "content": [{ "type": "text", "text": "..." }] }
  ]
}
```

É apenas ilustração de formato canônico da aplicação, não migration nem schema
aprovado. A camada de domínio valida `schemaVersion`, IDs, tipos permitidos,
propriedades e limites; cada implementação de editor usa adapter de entrada e
saída. Atualizar formato exige conversor determinístico `vN -> vN+1`, fixtures
legadas, validação prévia e preservação de cópia/diagnóstico para conversão não
suportada. Nunca guardar JSON proprietário da biblioteca sem um identificador
de formato e plano de saída. Evitar persistir HTML livre.

## Autosave, rede e concorrência

### Autosave proposto

Propor **750 ms de debounce após a última edição efetiva** (dentro do intervalo
AN.3 pedido de 500–1.000 ms), após verificar por protótipo que digitação normal
não gera rajadas e que a latência não faz parecer perdido. Não é SLA nem valor
definitivo. Alteração sem mudança não grava nem muda `updatedAt`.

Fluxo por anotação:

1. O adapter/editor incrementa revisão local monotônica e registra rascunho
   local antes de marcar a alteração como recuperável.
2. Estado UI: Alterações pendentes → Salvando → Salvo apenas após resposta
   confirmada. Erro mantém conteúdo local e anuncia transição, sem sucesso
   falso.
3. Manter no máximo uma mutation em voo por anotação. Mudança enquanto request
   está em voo incrementa a revisão; ao terminar, se a resposta era de revisão
   antiga, não limpar o rascunho, não substituir o texto novo e enviar a última
   revisão sequencialmente.
4. Resposta fora de ordem não pode sobrescrever o editor/cache mais novo. A
   sequência local/versão remota identifica qual snapshot foi confirmado.
5. Retry de erro transitório é limitado e não concorre com a requisição
   anterior; erro de validação não repete sem edição. `409/412` não faz retry
   automático: passa a Conflito.
6. Em navegação, solicitar flush/esperar breve enquanto app está vivo; rascunho
   durável já deve permitir sair sem perda. `visibilitychange`/`pagehide` são
   tentativa complementar, nunca garantia principal. Não depender de
   `beforeunload`/fechamento de aba.
7. Ao confirmar a revisão mais recente no servidor, limpar somente o rascunho
   que corresponde a essa revisão; nova digitação ocorrida depois preserva
   outro rascunho pendente.

Uma fila de background sync/offline completo não é MVP sem implementação e
testes próprios. O estado “Sem conexão” diferencia dados confirmados e
alterações locais; nunca promete disponibilidade em outro dispositivo até ACK.

### Concorrência otimista

Recomendar inicialmente versão monotônica no agregado anotação e `@Version` no
JPA; API devolve a versão/ETag opaca e mutations enviam a versão esperada em
`If-Match`. Se versão diverge, retornar conflito explícito (HTTP 409 ou 412 a
definir na AN.5), com dados remotos atuais ou mecanismo seguro de reload e
ProblemDetail estável. O cliente preserva rascunho local e apresenta as duas
versões; opções de comparar, copiar texto e escolher conteúdo serão definidas
antes da implementação. Não resolver por last-write-wins.

Serializar gravações por nota nesta aba; Query cancellation impede resposta
antiga de leitura de substituir mutation recente. Outras abas/dispositivos
concorrem por `If-Match` no backend; broadcast local pode avisar atualização,
mas não é requisito de colaboração em tempo real. Resolver como versionar
mudanças de pasta/tags/arquivo em relação ao corpo na AN.5.

## Recuperação de rascunhos e logout

IndexedDB é a hipótese preferida para corpo de rascunho maior/structured JSON e
operações assíncronas; `localStorage` pode guardar só preferências pequenas,
mas não se deve gravar documentos rich text inteiros a cada tecla. Nenhuma
alternativa foi medida ainda e não existe IndexedDB no mecanismo atual de notas.

Campos conceituais do rascunho: owner ID retornado pelo servidor (nunca token),
note ID, formato/schemaVersion, versão base/ETag, revisão local, conteúdo,
createdAt/updatedAt e resultado/causa de recovery. Não incluir access token,
refresh cookie, senha ou dados de outro domínio. Validar todo conteúdo ao
recuperar; schema futuro/desconhecido não pode ser sobrescrito automaticamente.

Particionar por owner e limpar cache de Query ao trocar sessão. Rascunhos de um
usuário não são mostrados a outro. Logout com escrita pendente não pode apagar
dados silenciosamente. Política proposta: bloquear saída enquanto houver
mutação e oferecer aguardar/reter rascunho local; ao novo login, mostrar só
rascunhos do mesmo owner. Expor rascunho em armazenamento do browser continua
sujeito a XSS/acesso local; ausência de token não torna conteúdo cifrado. O
comportamento final de logout, retenção, limpeza e dispositivo compartilhado
exige decisão de produto/segurança.

## Importação de `nexus_notes`

O formato observado é `{ notes: Note[] }` no armazenamento Zustand `nexus_notes`;
nota atual tem texto simples e datas, novos IDs normalmente UUID e o schema
legado aceita qualquer ID não vazio. Não ler valores reais nesta etapa.

Fluxo proposto para AN.8:

1. Usuário autenticado inicia explicitamente a importação. Mostrar quantidade,
   aviso de conteúdo local, destino (conta da sessão) e prévia sem enviar
   automaticamente ao abrir página.
2. Validar `nexus_notes` com schema atual e legado. Malformados/versões futuras
   aparecem como não importáveis com recuperação; não descartar nem regravar a
   origem. Mapear `content` para um bloco parágrafo; preservar ID de origem
   como chave de idempotência, não forçar ID legado para UUID de servidor.
   Datas válidas preservam semântica; `updatedAt` ausente usa fallback
   documentado na conversão sem inventar hora original.
3. O backend associa owner à sessão. Cliente não envia owner como autoridade.
   Colisão com nota importada anteriormente é identificada por source ID
   (owner + origem) ou chave de idempotência; conteúdo similar sem mesma
   identidade não deve ser mesclado silenciosamente.
4. Enviar lotes limitados, com resultado por item e chaves idempotentes.
   Falha parcial pode ser retomada sem duplicar sucessos; conteúdo que falhou
   segue em origem e rascunho local recuperável.
5. Só após recibo verificável e conciliação dos itens, solicitar confirmação
   explícita para limpar origem. Não é requisito limpá-la; manter cópia pode
   continuar opção de recuperação.

Regras de matching para colisão, import repetido, IDs não UUID, nota vazia,
conteúdo inválido e limpeza final dependem de decisão antes de AN.8. Nenhum
registro será importado ao usuário atual sem confirmação explícita do destino.

## Pesquisa, paginação e integrações

- Listagem busca DTO enxuto (ID, título de exibição, preview, datas, favoritos/
  fixação e pasta); corpo completo só ao abrir editor.
- Repositório sempre limita `owner`, contexto, pasta/tag, estado ativo/arquivo/
  lixeira e ordenação determinística. A API AN.5 usa paginação por página com
  limite máximo de 100 e desempate por UUID; cursor pode ser avaliado se volume
  futuro justificar.
- MVP precisa buscar título e texto dos blocos, inclusive código apenas se
  aprovado. Projeção de texto é derivada no backend do documento validado,
  nunca aceita como campo autoritativo enviado pelo cliente.
- Busca simples inicial pode filtrar por owner e consultar título/projeção de
  texto com `ILIKE` para volume pequeno e paginação. Busca full-text PostgreSQL
  (configuração Portuguese), normalização de acentos (`unaccent`/projeção) e
  GIN só após comparar semântica requerida, extensão disponível, plano e
  volume; não declarar índice necessário sem `EXPLAIN`/medição em teste.
- `GlobalSearch` chama endpoint remoto sob demanda, com debounce e cancelamento;
  quando fechada não busca nem mantém assinatura ampla. Widget pede recentes
  sem carregar corpo. Query keys incluem owner/session; logout invalida cache.
- O contrato de `DashboardDataSource`/`DataResult` pode preservar widget/captura
  enquanto novo adaptador remoto é introduzido. Não há necessidade de converter
  todos os stores do Dashboard no primeiro PR.

## Segurança e limites de conteúdo

- Derivar proprietário do `SecurityContext`/principal autenticado em toda
  consulta e alteração. Nunca confiar em `ownerId` arbitrário nem em UUID como
  autorização. Filtrar por owner no repositório e validar relacionamentos.
- Backend aceita somente tipos de bloco enumerados e propriedades esperadas;
  valida versão, tamanho total, contagem, nesting e URLs. A lista efetiva e os
  limites estão em [API_CONTRACT.md](API_CONTRACT.md).
- Conteúdo de texto é texto, não HTML executável. Renderizar React text nodes;
  links validam protocolo/URL permitidos; rejeitar `javascript:`, `data:` e
  `file:` no destino. Markdown importado deve ser convertido por parser com
  allowlist e ignorar raw HTML. Não confiar em validação frontend.
- Code blocks são dados inertes; não avaliar, executar, interpolar em HTML nem
  enviar para serviço externo. Highlighter (se aprovado) não deve alterar
  conteúdo fonte e só carrega na rota.
- Limites por payload, rate limit e proteção de recursos ficam na API. Erros
  não expõem SQL, stack trace ou conteúdo de outra pessoa; ProblemDetail segue
  contrato comum.
- Os bloqueadores de publicação da aplicação descritos em SECURITY/ROADMAP
  continuam válidos; AN.3 não os resolve.

## Performance, testes e acessibilidade

### Performance

- Página e editor lazy; só carregar engine, code highlighter, menús e locale
  quando feature for aberta/necessário.
- Lista usa summaries e paginação, detalhe traz documento; evitar consulta N+1
  para tags/pasta e buscar de forma batch ou projection.
- Debounce/serialização reduz gravações, mas manter durabilidade do draft e
  evitar descarte em idle/tab close.
- Medir baseline antes do protótipo: JS/CSS de rota, custo da inicialização,
  typing, tamanho de documento, número/tempo de queries e latência de autosave.
  Não reutilizar o peso da aplicação inteira como tamanho do editor.
- O baseline local de performance não mede a nova biblioteca; não declarar
  ganho antes de build/teste comparável.

### Testes a criar nas fases de implementação

- **Frontend:** schemas e versões de conteúdo; adaptadores para os cinco
  candidatos se protótipo; perda de conversão; autosave com relógio falso,
  escrita concorrente e respostas fora de ordem; recovery IndexedDB/erro;
  logout/troca de conta; pesquisa; componentes focáveis e estados mobile.
- **Backend:** owner em cada operação, DTO/allowlist/tamanho/depth, ProblemDetail,
  transações, idempotência de importação, queries paginadas, ETag/`@Version`,
  conflito, migrations incrementais e PostgreSQL em `nexus_test_db`.
- **E2E:** UI real + API real em ambiente isolado quando disponível; manter
  mock E2E classificado como simulado. Login/session em separado não prova
  autorização de notas.
- **Acessibilidade:** teclado e caret, toolbar e retorno de foco, IME, touch,
  preferência reduced motion, axe sem regras desativadas e validação manual de
  leitores de tela/device físico quando disponível.

### Testabilidade do formato

Manter fixtures versionadas e anônimas para cada formato/schema; round-trip
editor → canônico → editor deve conservar conteúdo e metadados suportados.
Para recurso não representável, retorno explícito com diagnóstico preserva
fonte; conversão não deve remover silenciosamente um bloco.

## Decisões pendentes após AN.7

As decisões abaixo permanecem abertas para proprietário/implementação:

1. Adoção definitiva do BlockNote após revisar o custo do chunk lazy (1.012,22
   kB / 312,69 kB gzip estimado), licenças transitivas, leitores de tela e
   dispositivos reais; Tiptap permanece alternativa.
2. Escolha da biblioteca e aprovação da política de distribuição MPL-2.0;
   versões e dependências instaladas estão registradas em
   [EDITOR_IMPLEMENTATION.md](EDITOR_IMPLEMENTATION.md).
3. Evoluir o envelope JSONB versão 1 mantendo migração explícita de conteúdo.
4. Rever limites iniciais do documento e definir formalmente se mudanças
   derivadas (remoção de pasta/tag) contam como `updatedAt` para o produto.
5. Interface de resolução de conflitos e política de rascunho/logout; API usa
   campo de versão, `ETag`, `If-Match` e HTTP 412.
6. Intervalo de debounce final, retry, navegação/offline e uso de IndexedDB;
   medir durabilidade antes de anunciar status Salvo.
7. Formato e idempotência da importação local e retenção da chave `nexus_notes`.
8. Sintaxe/protocolo de links, sanitização de Markdown/HTML e linguagens de
   código aceitas.
9. Semântica e normalização de acentos, collation, paginação cursorizada e
   momento para índice de busca.
10. Integração do frontend com os contratos já implementados e adaptação dos
    consumidores de Dashboard/Busca/Captura.

 Esta proposta permite iniciar um protótipo BlockNote conforme aprovação do
proprietário; não aprova adoção definitiva. Os contratos REST estão em
[API_CONTRACT.md](API_CONTRACT.md). O modelo de dados
executado está em [DATA_MODEL.md](DATA_MODEL.md). O
mapa detalhado está em [ROADMAP.md](../../ROADMAP.md).

## Implementação AN.5

`NotesController` e `NotesOrganizationController` traduzem HTTP para serviços
transacionais. O proprietário vem exclusivamente de
`AuthenticatedUsuarioDetails`; consultas e vínculos permanecem filtrados pelo
UUID autenticado. `NoteDocumentValidator` valida o contrato versionado sem
dependência do editor; o texto pesquisável é derivado pelo backend. A listagem
usa projeção resumida sem JSONB. Toda mutação de nota usa `ETag`/`If-Match`;
conflito retorna 412 e precondição ausente 428. Bulk unlink de pasta incrementa
explicitamente versão e timestamp; alterações de tags passam pela entidade
versionada. Consulte [API_CONTRACT.md](API_CONTRACT.md).

## Implementação AN.6

A rota protegida `/notes/*` é carregada sob demanda dentro do shell autenticado
existente. `NotesPage` reutiliza o cabeçalho global, navegação mobile e
`BottomSheet`; em desktop exibe três painéis, em tablet lista/editor com
organização recolhível e em mobile usa lista/detalhe separados. Pastas, tags,
arquivo, lixeira, favorita e fixação aparecem sem dados inventados e indicam
quando dependem da API.

A interface lê as notas locais existentes somente para visualização e pesquisa
local. Não edita ou grava `nexus_notes`, não chama a API AN.5 e não altera o
widget do Dashboard, a busca global ou a captura rápida. Os campos de criação,
edição, ações de organização e ferramentas do editor estão visivelmente
indisponíveis até as etapas de integração/editor. O título legado é apresentado
como “Sem título”, sem inferir um título do conteúdo. O indicador não afirma
que houve salvamento remoto. O modo de concentração mantém a nota selecionada e
há retorno de foco entre lista e visualização.

Validações da AN.6 e limites constam em
[REQUIREMENTS.md](REQUIREMENTS.md), [UX_DESIGN.md](UX_DESIGN.md) e no status do
projeto. O protótipo usa fixtures sintéticas nos testes E2E; autenticação/API
nesses testes é simulada e não comprova integração real.

## Refinamento AN.6.1

O logo desktop e os destinos de `Funcionalidades`/navegação inferior usam as
rotas protegidas `/dashboard` e `/notes`; o estado atual acompanha a rota. A
interface da biblioteca foi compactada, a criação desktop passou a ser um CTA
textual desabilitado, os atalhos duplicados saíram da listagem desktop e os
containers de rolagem de organização, lista e conteúdo usam barra discreta sem
ocultar o controle. O recolhimento da lista transfere o foco para o controle de
reabertura e o devolve ao controle da lista ao expandi-la.

`FocusSessionIndicator` é compartilhado entre cabeçalho desktop e shell mobile,
aparece para sessões correndo ou pausadas em qualquer modo e consome seletores
e ações existentes do `FocusStore`. Não cria temporizador, persistência ou
registro de conclusão. O contador tem `aria-live="off"`; anúncios de conclusão
continuam sob responsabilidade de `FocusRuntime`. O painel expandido reutiliza
ações pause/resume, restart e troca de modo, além de oferecer o caminho para o
Dashboard. A troca de rotas permanece sob o mesmo `FocusRuntime` autenticado.

O cenário axe encontrou inicialmente incompatibilidade entre o nome acessível
e o contador visível do controle. O contador foi separado do botão de disclosure
e permanece fora de qualquer região live; os estados colapsado/expandido desktop
e mobile passaram a ser verificados. O teste de transferência do FocusRuntime
falhou na execução completa com dois workers, mas passou em três repetições
isoladas anteriores e na execução completa serial de 39 testes sem retries.
Isso não comprova a causa nem elimina o risco paralelo; acompanhar em futuras
validações, sem mascarar com retries ou timeouts maiores.
# Implementação do editor

Na AN.7, o editor foi encapsulado em `features/notes/editor`, carregado sob
demanda e isolado por um adaptador entre o contrato JSON do NEXUS e a
representação BlockNote. A biblioteca permanece sem autoridade sobre o modelo
persistido. O protótipo sintético em `/notes/prototype` não grava notas locais
ou remotas. Consulte [EDITOR_IMPLEMENTATION.md](EDITOR_IMPLEMENTATION.md) para
recursos, testes, custo medido e limitações.
