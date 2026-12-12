# Arquitetura do NEXUS

Este documento é a visão central da arquitetura **implementada** do NEXUS e de
seus limites atuais. Convenções específicas, políticas de segurança e medições
permanecem nas fontes especializadas indicadas abaixo. Orientações para módulos
futuros são identificadas como planejadas; não significam que esses módulos já
existam.

## Visão do sistema

O NEXUS é composto por uma aplicação web React/Vite e uma API Spring Boot em um
monólito modular. O frontend é responsável pela apresentação, estado de sessão,
interação e dados locais de produtividade. O backend atualmente fornece a API
de autenticação e usuário, persiste usuários e refresh tokens em PostgreSQL e
aplica autenticação, autorização, CSRF, CORS e validação HTTP.

```mermaid
flowchart LR
  Browser[React / Vite]
  AuthUI[features/auth<br/>login e sessão]
  Dashboard[features/dashboard<br/>shell e widgets]
  Domains[tasks · habits · agenda<br/>notes · projects · focus]
  Local[Zustand + Zod<br/>persistência local]
  API[REST /api/v1<br/>JSON + CSRF]
  Backend[Spring Boot<br/>monólito modular]
  Identity[auth + user]
  Shared[shared<br/>segurança e erros]
  DB[(PostgreSQL)]

  Browser --> AuthUI
  Browser --> Dashboard
  Dashboard --> Domains
  Domains --> Local
  AuthUI --> API
  API --> Backend
  Backend --> Identity
  Backend --> Shared
  Identity --> DB
  Identity --> Shared
```

O frontend e o backend compartilham contratos HTTP, não estado em memória.
Atualmente o frontend chama a API para autenticação e perfil; as operações de
produtividade continuam locais. Não há endpoints backend de produtividade nem
sincronização desses registros com PostgreSQL.

## Fronteiras dos módulos e dependências

### Backend implementado

Os pacotes de produção são `auth`, `user` e `shared` em
`nexus-backend/src/main/java/com/nexus_backend/`:

- **`auth`** mantém controllers e DTOs de sessão, `AuthService`, parsing e
  emissão de JWT, filtro de autenticação, rate limiting, refresh token e
  limpeza de tokens expirados.
- **`user`** mantém controller, DTOs, entidade `Usuario`, repositório e casos de
  uso de configuração inicial, consulta/atualização de perfil e desativação.
- **`shared`** mantém configuração Spring/OpenAPI, configuração da cadeia de
  segurança, validação do perfil de produção e contrato/tratamento comum de
  erros. `auth` e `user` importam o contrato de erro compartilhado; ao mesmo
  tempo, `shared.security.SecurityConfig` importa filtros/serviço de usuário do
  pacote `auth`. Essa ligação cruzada é um acoplamento real entre os pacotes
  `shared` e `auth`, além da dependência de `auth` em `user`; está documentada e
  não foi removida nesta etapa.

- **Controllers** traduzem HTTP, aplicam validação dos DTOs de entrada e
  escolhem status/cabeçalhos. Não contêm regras de negócio nem acessam
  repositories.
- **Services** executam casos de uso e delimitam transações. Escritas e rotação
  de refresh são transacionais; consultas usam `readOnly` quando apropriado.
- **Repositories** pertencem ao módulo dono dos dados e encapsulam acesso JPA;
  nenhum controller de outro módulo os chama.
- **DTOs** de request e response definem o contrato REST. Entidades e modelos
  JPA não são serializados diretamente nem aceitam campos que o servidor deve
  controlar.
- **Exceções de domínio** permanecem próximas de auth/user; `shared` as mapeia
  ao contrato ProblemDetail comum, sem conhecer regras de cada domínio.

`auth` usa identidade de `user`; os módulos não chamam controllers uns dos
outros. A relação atual entre autenticação e entidade de usuário é um
acoplamento real e documentado, não uma fronteira de domínio já desacoplada.

O mapa abaixo representa dependências que existem hoje e limites que devem ser
mantidos. A seta `shared -> auth` representa especificamente a composição
Spring Security, não autorização para `shared` importar serviços de domínio em
geral.

```mermaid
flowchart LR
  subgraph Backend[Backend implementado]
    A[auth]
    U[user]
    S[shared]
    DB[(PostgreSQL)]
    A --> U
    A --> S
    U --> S
    S -. SecurityConfig e filtros .-> A
    A --> DB
    U --> DB
  end
  subgraph Frontend[Frontend implementado]
    D[dashboard]
    F[auth, tasks, habits, agenda, notes, projects, focus]
    SF[shared]
    D --> F
    F --> SF
  end
```

Flyway controla o schema; `ddl-auto=none`. As migrations atuais criam usuários,
refresh tokens e a restrição de conta única. Os testes de persistência têm
proteção para `nexus_test_db`; `nexus_db` é reservado a desenvolvimento. Nenhum
banco foi consultado para esta documentação.

Os diretórios de produtividade citados em
`nexus-backend/docs/ARCHITECTURE.md` são **propostos/vazios**. Não há classes,
entidades, endpoints ou migrations backend para tarefas, hábitos, agenda,
anotações, projetos, foco, metas ou notificações.

### Frontend implementado

O código de aplicação está organizado em `nexus-frontend/src/features/` e
`src/shared/`:

- **`features/auth`** contém login, rotas públicas/protegidas, provedor de
  sessão, cliente HTTP, schemas de resposta e store de autenticação.
- **`features/dashboard`** compõe o shell autenticado, navegação desktop/mobile,
  widgets resumidos, busca, preferências, comandos e `dashboardDataSource`.
- **`features/tasks`, `habits`, `agenda`, `notes`, `projects`** mantêm schemas,
  stores e componentes de domínio que já existem para operações locais.
- **`features/focus`** contém o motor temporal, singleton `FocusStore`, schema,
  persistência e `FocusRuntime`; o Dashboard consome `FocusCard`.
- **`shared`** contém infraestrutura usada por consumidores reais: persistência
  validada e migrações, recuperação, `DataResult`, Bottom Sheet, feedback e
  gerenciamento de camadas/foco.

O grafo intencional é `dashboard -> domínios que apresenta` e
`features -> shared` quando necessário. Domínios não devem depender de
componentes, stores ou composição de `dashboard`. `shared` frontend não deve
importar features. A auditoria anterior não encontrou ciclos runtime no grafo
frontend analisado; isso é um resultado daquela inspeção, não uma garantia
estática contínua.

`App.tsx` carrega Login, Dashboard, DashboardLayout e FocusRuntime por
`React.lazy`/`Suspense`. `AuthProvider` é global; `ProtectedRoute` envolve
`FocusRuntime` e o layout. O runtime continua montado enquanto a árvore
autenticada existe, mesmo se o widget de foco estiver oculto.

TanStack Query está declarado como dependência, mas **não está integrado como
fonte de dados dos domínios**. A API de produtividade não existe ainda; não se
deve acrescentar chamadas HTTP fictícias.

Detalhes de pacotes e convenções frontend: [arquitetura dos módulos frontend](../nexus-frontend/docs/architecture/frontend-modules.md).

## Comunicação, identidade e autenticação

As rotas existentes usam `/api/v1`; os contratos e status estão em
[API.md](../nexus-backend/docs/API.md). O cliente frontend valida respostas de
autenticação com Zod, envia cookies com credenciais e obtém token CSRF antes de
requisições mutáveis. O access JWT é mantido em memória no frontend; o refresh
token é cookie `HttpOnly` e é armazenado pelo backend somente como hash.

```mermaid
sequenceDiagram
  participant UI as Frontend
  participant API as Spring API
  participant DB as PostgreSQL
  UI->>API: GET /api/v1/auth/csrf
  API-->>UI: token CSRF + cookie CSRF
  UI->>API: POST /api/v1/auth/login + CSRF
  API->>DB: validar usuário e salvar hash do refresh
  API-->>UI: access JWT + cookie refresh HttpOnly
  UI->>API: GET /api/v1/users/me + Bearer JWT
  API->>DB: consultar e validar estado da conta
  API-->>UI: perfil
  Note over UI,API: Requisições mutáveis também enviam CSRF
  UI->>API: POST /api/v1/auth/refresh + cookie + CSRF
  API->>DB: bloquear, revogar token anterior e salvar o novo
  API-->>UI: novo access JWT + cookie rotacionado
  UI->>API: POST /api/v1/auth/logout + CSRF
  API->>DB: revogar refresh apresentado
  API-->>UI: 204 + remoção do cookie
```

Na inicialização, `AuthProvider` tenta restaurar a sessão usando refresh; se
restauração retornar 401, limpa o estado em memória e as rotas protegidas levam
ao login. Logout revoga o refresh apresentado e limpa o estado do frontend. Um
access JWT emitido pode permanecer válido até expirar (atualmente 15 minutos).
Não há famílias de refresh tokens nem revogação imediata de access JWTs.

**Limite de publicação:** a conta única é provisionada por endpoint público
`POST /api/v1/users/setup`, protegido por CSRF e pela regra que só permite uma
conta. O primeiro cadastro válido pode reivindicar essa conta; endpoint não tem
segredo de bootstrap nem rate limit próprio. O provisionamento seguro precisa
ser implementado e validado antes de expor a aplicação publicamente. O rate
limiter atual é em memória, por processo, com capacidade limitada; não coordena
instâncias distribuídas. Ver [política de segurança](../nexus-backend/docs/SECURITY.md).

## Persistência e fonte de verdade

### Backend

PostgreSQL guarda usuários e refresh tokens. Flyway é a autoridade de schema;
migrations aplicadas são imutáveis e mudanças futuras devem ser incrementais.
As convenções de UUID, propriedade por usuário, transações, timestamps e
isolamento estão detalhadas em [arquitetura backend](../nexus-backend/docs/ARCHITECTURE.md).

### Frontend local

Stores Zustand por domínio são a fonte de verdade das coleções locais. O ponto
`dashboardDataSource` conecta widgets aos stores por contratos assíncronos e
`DataResult`; não mantém uma cópia paralela dos registros. `validatedPersistStorage`
e `persistenceMigrations` validam e versionam os dados, preservam dados legados,
arquivam/rejeitam coleções inválidas para recuperação e retornam falhas de
persistência para a interface. Se uma gravação falha, os stores restauram o
estado anterior e retornam um resultado de erro; o formulário pode manter o
rascunho. Dados incompatíveis, incluindo versões futuras, não devem ser
sobrescritos como se fossem estado válido. As coleções usam as chaves existentes
`nexus_tasks`, `nexus_habits`, `nexus_agenda`, `nexus_notes` e
`nexus_projects`; preferências usam `nexus_dashboard_preferences`. Seus stores
preservam versões e compatibilidade legada. Preferências visuais permanecem
separadas das coleções de domínio.

```mermaid
flowchart LR
  UI[Widget / formulário]
  Source[dashboardDataSource]
  Store[Store Zustand do domínio]
  Schema[Schema Zod + migração]
  Storage[validatedPersistStorage]
  LS[(localStorage)]
  Recovery[recuperação local de dados inválidos]

  UI --> Source --> Store --> Schema --> Storage --> LS
  Storage --> Recovery
  LS -. hidratação validada .-> Storage
  Store --> Source --> UI
```

Uma falha de persistência não deve ser apresentada como sucesso; os contratos
`DataResult` permitem manter o formulário/rascunho e mostrar feedback. A
capacidade e a confiabilidade do armazenamento dependem do navegador; não há
backup remoto. Os dados de produtividade **não são isolados por usuário** e
persistem no perfil local do navegador. Logout não os apaga; múltiplos usuários
no mesmo perfil podem ver os mesmos dados locais.

A migração para API é planejada por domínio, só após contratos backend reais:
um adaptador HTTP substituiria o adaptador local para aquele domínio, as
respostas seriam validadas e mapeadas, e existiria uma única fonte ativa de
registros. Antes de importar local, será preciso aprovar política de conflitos,
idempotência, propriedade/usuário, retries e retenção do original. TanStack
Query pode ser avaliado junto do primeiro fluxo remoto, evitando duplicação com
Zustand.

## Motor global do Pomodoro

`features/focus/focusTimer.ts` mantém um estado ocioso, executando ou pausado e
uma deadline absoluta. O tempo é calculado contra a deadline, não pela contagem
de callbacks. Durações existentes: foco 25 min, pausa curta 5 min, longa 15 min.
O `FocusRuntime`, na árvore autenticada, hidrata/sincroniza o singleton
`FocusStore`; `FocusCard` apenas seleciona estado e dispara comandos.

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> running: iniciar / retomar
  running --> paused: pausar
  paused --> running: retomar
  running --> idle: deadline vencida / concluir
  idle --> idle: reiniciar ou trocar modo
  paused --> idle: reiniciar ou trocar modo
```

Timer e histórico são persistidos em `nexus_focus_timer_v1` e
`nexus_focus_sessions`, em chaves locais separadas. A fila durável de conclusões
é gravada antes do histórico; UUID e deduplicação permitem retry após falha, e
conclusões registram o instante da deadline. O histórico preserva registros
legados e somente sessões de foco contam como sessões de foco.

Abas usam Web Locks para coordenar runtime e comandos quando disponível; sem
suporte ou se a aquisição falhar, usam lease em localStorage. O fallback não é
CAS/lock transacional: disputa inicial, comandos simultâneos entre abas e
gravações separadas podem apresentar corrida/last-write-wins. localStorage não
faz commit atômico entre timer e histórico. Deduplicação/outbox reduzem
duplicação e preservam retry, mas não oferecem garantias transacionais
distribuídas. Consulte [documentação do runtime](../nexus-frontend/docs/architecture/focus-runtime.md).

O runtime é desmontado no logout sem apagar timer ou histórico. Após novo
login, o estado é hidratado e um prazo vencido é reconciliado. Como timer e
histórico não são por usuário, esse comportamento compartilha o perfil local.

## Acessibilidade como infraestrutura

`shared/hooks/useModalFocus`, `useDismissibleLayer` e o registro de camadas
compartilham comportamento de foco inicial, contenção/restauração, Escape e
interação de overlays; `BottomSheet` utiliza a infraestrutura compartilhada.
Os componentes mantêm semântica, rótulos e estados acessíveis; a busca, diálogos
e runtime de foco usam navegação/anúncios específicos. `MotionConfig` respeita
preferência de movimento reduzido. Testes axe cobrem estados selecionados; eles
não provam conformidade integral com WCAG.

Novos módulos devem preferir HTML semântico, labels persistentes, teclado e foco
visível, contraste de tokens, mensagens acessíveis, áreas de toque adequadas,
reflow e movimento reduzido. Reutilizar infraestrutura compartilhada apenas
quando compatível com o comportamento do componente. Achados e evidências:
[baseline de acessibilidade](ACCESSIBILITY_BASELINE.md).

## Diretrizes para módulos futuros

Anotações, tarefas, hábitos, agenda, projetos, foco, metas, biblioteca e
notificações não devem ser tratados como módulos backend implementados (no
frontend, vários domínios já têm apenas armazenamento/composição local). Quando
um domínio backend for aprovado, implementar um pacote próprio no monólito e
um recurso `/api/v1` com DTOs, validação, serviço transacional, repositório
próprio e migrations Flyway quando necessárias. Privacidade requer owner
derivado do usuário autenticado e consultas sempre filtradas por owner; não
aceitar proprietário confiado a partir do corpo. Usar UUID, testes de contrato,
integração isolada em `nexus_test_db`, casos de autorização e acessibilidade.

No frontend, adicionar página e adaptação ao módulo de domínio, respeitar os
contratos de dados e stores existentes e substituir o adaptador local somente
quando a API real existir. Não criar endpoint placeholder, segunda store da
mesma coleção ou scaffold vazio.

O backend mantém convenções mais detalhadas e critérios de aceite em
[nexus-backend/docs/ARCHITECTURE.md](../nexus-backend/docs/ARCHITECTURE.md); o
frontend mantém estrutura e dependências em
[frontend-modules.md](../nexus-frontend/docs/architecture/frontend-modules.md).

## Evolução e decisões

Decisões estruturais e trade-offs estão indexados em [docs/adr](adr/README.md).
Os ADRs são registros retrospectivos feitos a partir da implementação e dos
documentos disponíveis em 12/12/2026; não representam uma ata histórica de
aprovação. Assuntos operacionais de sessão permanecem em `SECURITY.md`, API em
`API.md`, e medições por etapa em `PERFORMANCE_BASELINE.md`. Snapshots de
testes/cobertura nesses documentos pertencem à etapa/data indicada, não são
contagens atuais garantidas.

## Fontes especializadas

- [Roadmap e pendências](ROADMAP.md)
- [Estado técnico atual](PROJECT_STATUS.md)
- [Contribuição e versionamento](../CONTRIBUTING.md)
- [Desenvolvimento local](DEVELOPMENT.md)
- [Estratégia de testes](TESTING.md)
- [Padrões de engenharia](ENGINEERING_STANDARDS.md)
- [Contratos REST](../nexus-backend/docs/API.md)
- [Segurança](../nexus-backend/docs/SECURITY.md)
- [Arquitetura backend e critérios de módulo](../nexus-backend/docs/ARCHITECTURE.md)
- [Arquitetura frontend](../nexus-frontend/docs/architecture/frontend-modules.md)
- [Runtime do Pomodoro](../nexus-frontend/docs/architecture/focus-runtime.md)
- [Performance](PERFORMANCE_BASELINE.md)
- [Acessibilidade](ACCESSIBILITY_BASELINE.md)
