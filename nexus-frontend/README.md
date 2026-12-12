# NEXUS Frontend

Aplicação web do NEXUS, uma plataforma pessoal de produtividade e organização.
Este módulo entrega o Dashboard responsivo e a interface de autenticação; os
widgets de produtividade mantêm os dados localmente enquanto os endpoints dos
domínios ainda não existem no backend.

O guia principal de setup e configuração é o
[guia de desenvolvimento](../docs/DEVELOPMENT.md); esta página resume o módulo
frontend e seus comandos.

A visão conjunta dos módulos está em
[arquitetura geral](../docs/ARCHITECTURE.md); a estrutura interna do frontend
está em [frontend-modules.md](docs/architecture/frontend-modules.md), e o
comportamento temporal do foco em [focus-runtime.md](docs/architecture/focus-runtime.md).

## Pré-requisitos

- Node.js **22.12 ou superior** e npm. `@axe-core/playwright` exige Node >=22.12.
- Chromium instalado para executar Playwright (`npx playwright install chromium`).
- Backend local disponível em `http://localhost:8080` para autenticação. Os
  testes E2E interceptam as chamadas API e não precisam do backend.

## Instalação e execução

```powershell
npm ci
$env:VITE_API_URL = 'http://localhost:8080' # opcional; este é o padrão
npm run dev
```

Use o endereço local indicado pelo Vite. A variável `VITE_API_URL` aponta para
a origem da API; o cliente acrescenta as rotas `/api/v1/...`. Não coloque
segredos em variáveis `VITE_*`, pois elas são incorporadas ao bundle do
navegador.

## Verificações

Para a estratégia, limitações e critérios para escolher cada suíte, consulte
[docs/TESTING.md](../docs/TESTING.md). Padrões de implementação estão em
[ENGINEERING_STANDARDS.md](../docs/ENGINEERING_STANDARDS.md).

```powershell
npm run lint
npm run typecheck
npm run build
npm test
npm run test:coverage
npm run test:e2e:typecheck
npx playwright install chromium # uma vez, caso necessário
npm run test:e2e
```

Vitest cobre stores, schemas, persistência e componentes em jsdom. A cobertura
V8 é escrita em `coverage/`. Playwright usa Chromium real e respostas HTTP
simuladas; não acessa o backend ou qualquer banco. A suíte inclui seis scans
axe (`@axe-core/playwright`) em estados representativos da aplicação. Capturas,
traces de falhas e relatórios ficam em `test-results/` e `playwright-report/`.

## Estrutura resumida

- `src/features/auth`: login, estado de sessão e cliente HTTP com CSRF.
- `src/features/dashboard`: shell, widgets, busca e composição do Dashboard.
- `src/features/tasks`, `habits`, `agenda`, `notes`, `projects`, `focus`:
  componentes, schemas e stores de cada domínio.
- `src/shared`: persistência validada, recuperação, Bottom Sheet e infraestrutura
  compartilhada.
- `src/test`: setup e auxiliares de teste.
- `e2e`: fluxos Playwright e verificações axe.

Os stores Zustand são a fonte única de dados locais. A persistência usa schemas
Zod, versões, compatibilidade legada e recuperação no `localStorage`. A API
remota atual é usada para autenticação/perfil; os dados de produtividade ainda
não são sincronizados com ela.

## Documentação

- [README principal e visão do projeto](../README.md)
- [Instalação e execução local](../docs/DEVELOPMENT.md)
- [Inventário documental](../docs/DOCUMENTATION_AUDIT.md)
- [Arquitetura de módulos frontend](docs/architecture/frontend-modules.md)
- [Runtime global do Pomodoro](docs/architecture/focus-runtime.md)
- [Guia de execução E2E](e2e/README.md)
- [Baseline de performance](../docs/PERFORMANCE_BASELINE.md)
- [Baseline de acessibilidade](../docs/ACCESSIBILITY_BASELINE.md)
- [Contratos REST](../nexus-backend/docs/API.md)
- [Configuração backend](../nexus-backend/README.md)

Para iniciar backend e PostgreSQL, consulte o [guia do backend](../nexus-backend/README.md).
