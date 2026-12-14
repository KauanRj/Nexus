# NEXUS

**Um espaço pessoal para produtividade, organização e conhecimento.**

O NEXUS reúne tarefas, hábitos, agenda, foco, anotações e projetos em uma
experiência de trabalho pessoal. O Dashboard oferece uma visão resumida e
personalizável para ajudar a organizar o dia sem alternar entre ferramentas.

> **Estado do projeto:** em desenvolvimento. Os módulos de produtividade já
> possuem operações locais no Dashboard; suas páginas completas e a integração
> dessas operações com a API ainda não foram implementadas.

## Visão do produto

O projeto busca reduzir a fragmentação entre planejamento diário, hábitos,
sessões de foco, compromissos, ideias e projetos. Seu público-alvo são pessoas
que querem organizar atividades pessoais em um ambiente único, responsivo e
adaptável.

A interface segue a identidade **Dark Emerald**, com princípios de **Friendly
UI**, **Bento Grid** e **Clean Design**. A acessibilidade é tratada como requisito
de desenvolvimento: semântica, teclado, foco, contraste, movimento reduzido e
reflow fazem parte das revisões e dos testes. O sistema ainda não possui
declaração de conformidade WCAG.

## Funcionalidades

### Implementadas

- Autenticação de usuário com access token JWT, refresh token em cookie HttpOnly
  (`Secure` no perfil de produção), rotação, logout, CSRF e proteção de rotas.
- Dashboard responsivo para desktop e mobile, com widgets reorganizáveis e
  visibilidade personalizável.
- Tarefas no Dashboard: criar, concluir e excluir; hábitos: criar, registrar
  dias e excluir; agenda: criar e excluir eventos; ainda não há edição completa
  de tarefas, hábitos ou eventos.
- Anotações recentes do Dashboard: captura, visualização, edição e exclusão
  locais. A rota `/notes` oferece a primeira biblioteca somente leitura dos
  registros locais; há um protótipo independente do editor por blocos, ainda sem
  persistência. Integração da API e edição persistente seguem planejadas.
  Projetos:
  criação, edição, exclusão e atualização manual do progresso.
- Essas experiências são widgets e formulários do Dashboard, não páginas
  completas de cada domínio. Busca, captura rápida e criação também têm acesso
  por controles compartilhados quando o widget está oculto.
- Pomodoro global com foco, pausa curta e pausa longa; a sessão continua ao
  ocultar o widget ou navegar no shell autenticado.
- Busca global com Command Palette, atalhos e resultados dos dados disponíveis
  no Dashboard.
- Captura rápida de anotações e visualização, edição e exclusão das anotações
  recentes.
- Persistência local validada e versionada com Zustand, Zod e `localStorage`,
  incluindo compatibilidade e recuperação de dados legados.
- API Spring Boot para autenticação e perfil de usuário. Os dados de
  produtividade ainda não são persistidos na API.

### Planejadas, ainda não implementadas

- Páginas completas para tarefas, hábitos, agenda, anotações, projetos e foco.
- Migração progressiva dos dados de produtividade local para módulos REST do
  backend, com isolamento por usuário.
- Biblioteca de conhecimento.
- Funcionalidades com inteligência artificial.
- Experiência PWA e publicação do produto.

Biblioteca, inteligência artificial, PWA e publicação aparecem como ideias nos
blueprints DOCX locais não versionados; os documentos não são fonte normativa
do estado atual. A direção proposta e as dependências verificadas estão em
[docs/ROADMAP.md](docs/ROADMAP.md); ele não estabelece cronograma nem datas.

## Tecnologias

### Frontend

| Tecnologia | Uso |
| --- | --- |
| React 19.3.1 e TypeScript 6.0.x | Interface tipada; TypeScript strict está habilitado. |
| Vite 8.4.x | Desenvolvimento e build. |
| Tailwind CSS 4.3.x | Estilos da interface. |
| Zustand 5.1.x | Estado compartilhado dos domínios e do Dashboard. |
| Zod 4.6.x | Schemas e validação de dados/contratos. |
| React Hook Form 7.93.x | Gerenciamento de formulários. |
| Motion 15.x | Transições e animações. |
| Lucide React 1.89.x | Ícones. |
| Vitest 5.1.x | Testes unitários e de componentes. |
| Playwright 1.65.2 e `@axe-core/playwright` 4.14.1 | Testes E2E em Chromium e auditorias axe em estados selecionados. |

`@tanstack/react-query` está instalado como preparação para a integração remota,
mas ainda não é utilizado para fornecer dados dos módulos de produtividade.
axe é dependência de teste e não faz parte do bundle de produção.

### Backend

| Tecnologia | Uso |
| --- | --- |
| Java 21 e Spring Boot 4.2.0 | Aplicação backend em monólito modular. |
| Spring Security | Autenticação, autorização, CSRF e segurança HTTP. |
| Spring Data JPA e Hibernate | Acesso relacional aos dados implementados. |
| PostgreSQL e Flyway | Persistência de usuários/sessões e migrations versionadas. |
| JWT (JJWT 0.13.0) | Access tokens. Refresh tokens são mantidos em cookie e persistidos por hash. |
| Maven 3.10.2 via Maven Wrapper | Build e execução reproduzíveis do backend. |
| JaCoCo 0.8.16 | Relatórios de cobertura backend. |

As versões são as declaradas em `package.json`, `package-lock.json`, `pom.xml` e
`.mvn/wrapper/maven-wrapper.properties`. Versões transitivas do Spring, do
Hibernate e do driver PostgreSQL são gerenciadas pelo Spring Boot. O TanStack
Query está listado, mas não é apresentado como funcionalidade integrada.

## Arquitetura atual

O backend é um monólito modular: os módulos `auth` e `user` têm implementação
de produção; os endpoints atuais são de autenticação e perfil. Os módulos de
produtividade ainda não possuem endpoints REST implementados.

O frontend é organizado por funcionalidades. Os stores Zustand são a fonte
única de dados locais dos módulos de produtividade; schemas Zod e uma camada de
persistência validada tratam versões, registros legados e recuperação. A
integração remota poderá substituir os adaptadores locais no ponto de composição
sem manter dois estados de domínio concorrentes.

```mermaid
flowchart LR
  subgraph Browser[Frontend no navegador]
    UI[React e rotas protegidas]
    AuthClient[Cliente REST de autenticação]
    Stores[Stores Zustand por funcionalidade]
    Local[(localStorage validado)]
    UI --> AuthClient
    UI --> Stores
    Stores --> Local
  end

  AuthClient -->|/api/v1: login, sessão e perfil| API[Spring Boot: monólito modular]
  API --> DB[(PostgreSQL: usuários e refresh tokens)]
```

A API usa `/api/v1`; access tokens são enviados pelo cliente e o refresh token
permanece em cookie HttpOnly. O backend protege operações mutáveis com CSRF.
Detalhes e limitações estão na documentação de [API](nexus-backend/docs/API.md)
e [segurança](nexus-backend/docs/SECURITY.md).

## Estrutura do repositório

```text
.
├── README.md
├── docs/                         # Baselines e auditorias do projeto
├── nexus-frontend/
│   ├── src/features/             # auth, dashboard e domínios de produtividade
│   ├── src/shared/               # persistência, UI e infraestrutura compartilhadas
│   ├── e2e/                      # Playwright e documentação E2E
│   ├── package.json
│   ├── vite.config.ts
│   └── vitest.config.ts
└── nexus-backend/
    ├── src/main/java/            # auth, user e infraestrutura compartilhada
    ├── src/main/resources/db/    # migrations Flyway
    ├── src/test/                 # testes unitários, HTTP e PostgreSQL
    ├── docs/                     # API, arquitetura e segurança
    ├── pom.xml
    └── mvnw.cmd
```

Os diretórios gerados, como `node_modules`, `dist`, `coverage`, `target` e
relatórios Playwright, são ignorados pelo Git.

## Início rápido

### Pré-requisitos

- Git.
- Node.js **22.12 ou superior** e npm (o pacote de auditoria axe exige essa
  versão mínima; o lockfile usa versão 3).
- JDK 21.
- PostgreSQL local.
- IntelliJ IDEA ou PowerShell para iniciar o backend no Windows.

O repositório não requer Docker para o fluxo local documentado. A versão
PostgreSQL 19 passou nos testes existentes, mas excede a versão 18 até a qual a
versão atual do Flyway declara compatibilidade verificada.

### Clonar

Substitua o marcador pela URL fornecida para este repositório:

```powershell
$repoUrl = Read-Host 'URL do repositório'
git clone $repoUrl
Set-Location Nexus
```

### Backend local

Para os detalhes completos de pré-requisitos, criação local de roles/bancos e
troubleshooting, consulte o [guia de desenvolvimento](docs/DEVELOPMENT.md).

1. Crie o banco de desenvolvimento `nexus_db` no PostgreSQL local.
2. Abra `nexus-backend` no IntelliJ e configure JDK 21 como Project SDK e Maven
   Runner.
3. Crie uma configuração Spring Boot para
   `com.nexus_backend.NexusBackendApplication`, selecione o perfil `dev` e
   configure no ambiente de execução as variáveis do
   [`nexus-backend/.env.example`](nexus-backend/.env.example):
   `NEXUS_DB_URL`, `NEXUS_DB_USERNAME`, `NEXUS_DB_PASSWORD`, `NEXUS_JWT_SECRET`
   e `NEXUS_CORS_ALLOWED_ORIGINS`.
4. O arquivo `.env.example` é apenas referência e **não é carregado pelo
   Spring**. Gere uma chave JWT própria e mantenha valores reais fora do Git.
5. Inicie a configuração pelo IntelliJ. O Flyway executará as migrations
   existentes no banco configurado.

O endpoint `POST /api/v1/users/setup` é público e a conta única pode ser
reivindicada pela primeira solicitação válida. **Não exponha a aplicação
publicamente antes de planejar e controlar o provisionamento inicial**; ainda
não há um segredo de bootstrap implementado. Não use `nexus_test_db` como banco
da aplicação local.

> **Aviso de segurança:** o backend ainda não deve ser exposto publicamente. O
> setup inicial sem proteção de bootstrap é um bloqueador conhecido; veja
> [`SECURITY.md`](nexus-backend/docs/SECURITY.md).

### Frontend local

Em outro terminal PowerShell:

```powershell
Set-Location nexus-frontend
npm ci
$env:VITE_API_URL = 'http://localhost:8080'
npm run dev
```

`VITE_API_URL` é opcional e, sem definição, o cliente usa `http://localhost:8080`.
Abra a URL local indicada pelo Vite. Para os detalhes de IntelliJ, perfis e
variáveis backend, consulte o [README do backend](nexus-backend/README.md).

### Bancos e testes backend

O banco `nexus_db` é para execução local da aplicação. A suíte de integração
PostgreSQL usa **exclusivamente `nexus_test_db`**; exige as credenciais
`NEXUS_TEST_DB_USERNAME` e `NEXUS_TEST_DB_PASSWORD`, enquanto
`NEXUS_TEST_DB_URL` é opcional e tem fallback seguro para esse banco. O
inicializador interrompe a execução antes de migrations se a URL efetiva não
apontar para o banco de teste. Nunca use credenciais de teste no banco de
desenvolvimento.

## Qualidade e testes

Os comandos, limites de cada suíte, isolamento do PostgreSQL e relatórios estão
no [guia central de testes](docs/TESTING.md). Os resultados abaixo foram
verificados novamente na etapa 10.7, em **12/12/2026**; as evidências e
limitações estão em [FINAL_VALIDATION.md](docs/FINAL_VALIDATION.md).

| Suíte | Resultado registrado | Escopo |
| --- | ---: | --- |
| Backend / Maven Wrapper | 72 aprovados | `verify` com Java 21 e PostgreSQL de teste `nexus_test_db`; 0 falhas, erros ou ignorados. |
| Vitest | 167 aprovados | 35 arquivos; stores, validação, persistência, componentes e funções frontend. |
| Playwright | 34 aprovados | Chromium no build servido localmente; APIs `/api/v1/**` simuladas, sem conexão real com o backend nesta suíte. |
| axe | 6 dos testes Playwright | 14 estados avaliados sem violações detectadas; não comprova conformidade integral. |

Cobertura: backend **96,33% linhas, 94,71% instruções e 77,18% branches**;
frontend **88,55% linhas, 86,07% statements, 80,84% branches e 84,77%
funções**. Cobertura não equivale a ausência de defeitos.

Comandos a partir de `nexus-frontend`:

```powershell
npm run lint
npm run typecheck
npm run build
npm test
npm run test:coverage
npm run test:e2e:typecheck
npx playwright install chromium  # uma vez, caso o navegador não esteja instalado
npm run test:e2e
```

Comandos a partir de `nexus-backend` (PowerShell):

```powershell
.\mvnw.cmd -ntp verify
```

Para a suíte completa de integração, configure antes as três variáveis
`NEXUS_TEST_DB_*` descritas acima. Relatórios JaCoCo são gerados em
`nexus-backend/target/site/jacoco/`; cobertura frontend fica em
`nexus-frontend/coverage/`.

## Performance e acessibilidade

- Login e Dashboard são carregados sob demanda por rota.
- Etapa 10.7 confirmou maior chunk de 353,60 kB bruto / 109,65 kB gzip
  estimado; CSS de 55,86 kB / 10,25 kB gzip estimado. O maior chunk é cerca de
  46,7% menor que os 663,94 kB medidos na etapa 7.1; isso não demonstra por si
  só menor latência percebida.
- Foram aplicados isolamento de renderização e redução de operações redundantes
  de persistência, preservando validação e recuperação.
- A experiência inclui navegação por teclado, gerenciamento de foco,
  indicadores de contraste revisados e suporte a `prefers-reduced-motion`.
- Na execução 10.7, seis testes axe avaliaram 14 estados sem reportar violações;
  leitores de tela em dispositivos reais, zoom real e outras combinações
  continuam pendentes.

Consulte os métodos e limitações da medição em
[`PERFORMANCE_BASELINE.md`](docs/PERFORMANCE_BASELINE.md) e da auditoria em
[`ACCESSIBILITY_BASELINE.md`](docs/ACCESSIBILITY_BASELINE.md). Esses resultados
não declaram conformidade integral com WCAG nem prontidão para produção.

## Documentação

- [Arquitetura geral do NEXUS](docs/ARCHITECTURE.md)
- [Guia de instalação, configuração e execução local](docs/DEVELOPMENT.md)
- [Estratégia e comandos de teste](docs/TESTING.md)
- [Padrões de engenharia e checklist](docs/ENGINEERING_STANDARDS.md)
- [Roadmap e pendências](docs/ROADMAP.md)
- [Requisitos do módulo de Anotações (AN.1)](docs/modules/notes/REQUIREMENTS.md)
- [Design e experiência do módulo de Anotações (AN.2)](docs/modules/notes/UX_DESIGN.md)
- [Arquitetura do módulo de Anotações (AN.3–AN.6.1)](docs/modules/notes/ARCHITECTURE.md)
- [Avaliação das bibliotecas de edição (AN.3)](docs/modules/notes/EDITOR_EVALUATION.md)
- [Modelo de dados do módulo de Anotações (AN.4)](docs/modules/notes/DATA_MODEL.md)
- [Contrato REST do módulo de Anotações (AN.5)](docs/modules/notes/API_CONTRACT.md)
- [Implementação do editor por blocos (AN.7)](docs/modules/notes/EDITOR_IMPLEMENTATION.md)
- [Comparação prática BlockNote/Tiptap (AN.7.2)](docs/modules/notes/EDITOR_COMPARISON.md)
- [Estado técnico atual e indicadores](docs/PROJECT_STATUS.md)
- [Validação final progressiva](docs/FINAL_VALIDATION.md)
- [Guia de contribuição](CONTRIBUTING.md)
- [Guia E2E Playwright](nexus-frontend/e2e/README.md)
- [Índice de decisões arquiteturais (ADRs)](docs/adr/README.md)
- [Auditoria e inventário documental](docs/DOCUMENTATION_AUDIT.md)
- [Arquitetura do backend](nexus-backend/docs/ARCHITECTURE.md)
- [Contratos da API REST](nexus-backend/docs/API.md)
- [Política de segurança](nexus-backend/docs/SECURITY.md)
- [README e instalação do backend](nexus-backend/README.md)
- [README do frontend](nexus-frontend/README.md)
- [Arquitetura dos módulos frontend](nexus-frontend/docs/architecture/frontend-modules.md)
- [Runtime do Pomodoro](nexus-frontend/docs/architecture/focus-runtime.md)
- [Execução e isolamento dos testes E2E](nexus-frontend/e2e/README.md)
- [Baseline de performance](docs/PERFORMANCE_BASELINE.md)
- [Baseline de acessibilidade](docs/ACCESSIBILITY_BASELINE.md)

## Escopo e limitações

O backend implementa atualmente autenticação e usuário, não a persistência dos
domínios de produtividade. Os dados locais ainda não são isolados por conta e
a integração com futuras APIs exige uma estratégia de migração por usuário. O
limite de tentativas do backend é em memória e não coordena várias instâncias.
O suporte do Flyway ao PostgreSQL 19 permanece sem confirmação formal. Estas
limitações, além da proteção pendente do setup inicial, impedem tratar o NEXUS
como pronto para publicação.

Não há uma licença definida em arquivo neste repositório. O uso e a
redistribuição devem respeitar os direitos dos responsáveis pelo projeto e das
dependências; este README não concede uma licença.
