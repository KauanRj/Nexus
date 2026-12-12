# Testes do NEXUS

Este é o guia central da estratégia e dos comandos de teste. É uma referência
documental, não um relatório de execução atual. O último snapshot consolidado
foi revalidado na etapa 10.7 (12/12/2026): 72 testes backend, 167 Vitest e 34
Playwright, totalizando 273; os seis testes axe fazem parte dos 34 E2E. A
execução e as ressalvas estão em [FINAL_VALIDATION.md](FINAL_VALIDATION.md).
Para configuração local, consulte
[DEVELOPMENT.md](DEVELOPMENT.md); convenções de implementação estão em
[ENGINEERING_STANDARDS.md](ENGINEERING_STANDARDS.md).

## Objetivos e o que cada suíte comprova

| Categoria | Ferramenta e escopo | Evidência que oferece | Limitações principais |
| --- | --- | --- | --- |
| Unitário backend | JUnit 6 e Mockito; serviços, JWT, validação de limites e rate limiter com dependências isoladas | Regras da unidade sob cenários controlados e verificações de interações com mocks | Não prova integração com Spring completo, PostgreSQL, rede ou navegador |
| HTTP / segurança backend | Spring Boot Test, `@WebMvcTest`, MockMvc, Spring Security Test e mocks de serviços | Rotas, filtros, CSRF, JWT, cookies, CORS, headers, status e contratos HTTP sob a cadeia configurada | Serviços/repos podem estar mockados; não prova migrations nem consultas reais ao banco |
| Integração PostgreSQL | `@SpringBootTest`, perfil `test`, PostgreSQL real dedicado e Flyway | Inicialização Spring, schema/migrations, persistência, restrições, transações, locks e concorrência implementados | Depende de PostgreSQL local e de configuração explícita; não representa carga ou produção |
| Store / função frontend | Vitest em `jsdom`; Zustand, Zod, persistência e funções puras | Regras de estado, validação, migração, recuperação, rollback e cálculos determinísticos | `jsdom` não é navegador completo; storage é isolado/memória e não mede performance do browser |
| Componente frontend | Vitest, React Testing Library, `jest-dom` e `user-event` | Comportamento observável por roles, labels, teclado, ações e feedback, com mocks necessários | Não substitui layout/viewport/browser real; asserts internos ou de classes são menos resistentes |
| E2E frontend | Playwright em Chromium | Fluxos integrados no frontend no navegador real, incluindo navegação, modal, teclado, toque emulado e layout | Todas as rotas `/api/v1/**` são interceptadas; não integra React com Spring nem com PostgreSQL |
| Acessibilidade automatizada | `@axe-core/playwright` dentro de seis testes E2E | Violações de regras axe selecionadas nos estados efetivamente analisados | Não prova conformidade WCAG, não cobre todas combinações e não substitui leitores de tela/revisão humana |

Um teste verde só sustenta o comportamento, camada e ambiente que realmente
exercitou. Não descrever E2E com HTTP simulado como integração backend, nem
MockMvc com services mockados como persistência PostgreSQL.

## Backend

### Infraestrutura

- **JUnit 6** executa os testes; **Mockito** isola dependências nos testes
  unitários e services nos testes HTTP.
- **Spring Boot Test** inicia contextos selecionados. `@WebMvcTest` com
  **MockMvc** testa HTTP sem servidor externo; **Spring Security Test** fornece
  apoio aos testes da cadeia de segurança.
- A anotação `@PostgresIntegrationTest` ativa `@SpringBootTest`, perfil `test`,
  `TestDatabaseSafetyInitializer` e a condição que exige credenciais de teste.
- **Flyway** aplica migrations existentes ao banco de teste no contexto de
  integração. Não se desabilita Flyway para fazer o contexto passar.
- **Maven Wrapper** seleciona Maven 3.10.2; Maven Enforcer exige Java 21 e essa
  versão. Use `mvnw.cmd` no Windows e siga
  [DEVELOPMENT.md](DEVELOPMENT.md) para JAVA_HOME e execução local.
- **JaCoCo 0.8.16** anexa o agente à execução e gera relatório na fase Maven
  `verify`.

### Banco e isolamento obrigatório

Testes PostgreSQL usam **somente `nexus_test_db`**. Eles aplicam migrations e
escrevem/limpam dados de teste. Nunca aponte essa suíte ao banco `nexus_db`,
que é reservado à execução local de desenvolvimento. Este guia não conecta a
nenhum dos bancos.

| Variável | Obrigatoriedade | Uso |
| --- | --- | --- |
| `NEXUS_TEST_DB_USERNAME` | Obrigatória para habilitar as integrações | Role dedicado de `nexus_test_db` |
| `NEXUS_TEST_DB_PASSWORD` | Obrigatória para habilitar as integrações | Senha desse role |
| `NEXUS_TEST_DB_URL` | Opcional | JDBC; omissão usa `jdbc:postgresql://localhost:5432/nexus_test_db` |
| `NEXUS_TEST_JWT_SECRET` | Opcional, somente testes | Segredo de teste; configuração tem fallback exclusivo de teste |

Quando username ou password não estiver configurado, a condição JUnit desabilita
os testes anotados com `@PostgresIntegrationTest`; Maven pode terminar sem falha,
mas essa execução **não comprova a suíte completa de integração**. Consulte o
resumo Surefire para `skipped`/ignorados. Com credenciais presentes, o initializer
verifica a URL JDBC efetiva, exige nome exato `nexus_test_db` e Flyway habilitado
antes da inicialização do contexto. Não contorne essa proteção nem use
`NEXUS_DB_URL`, `NEXUS_DB_USERNAME` ou `NEXUS_DB_PASSWORD` na configuração de
teste. Detalhes dos perfis e variáveis: [DEVELOPMENT.md](DEVELOPMENT.md).

### Comandos PowerShell

Execute dentro de `nexus-backend`:

```powershell
# Suíte Maven; integrações dependem das duas credenciais NEXUS_TEST_DB_*.
.\mvnw.cmd -ntp test

# Uma classe unitária/HTTP específica.
.\mvnw.cmd -ntp '-Dtest=AuthServiceTest' test

# Um método unitário específico (seleção Surefire/JUnit).
.\mvnw.cmd -ntp '-Dtest=AuthServiceTest#loginComCredenciaisValidasDeveEmitirTokensECriarRefreshToken' test

# Classe de persistência — requer configuração segura para nexus_test_db.
.\mvnw.cmd -ntp '-Dtest=PostgresPersistenceIntegrationTest' test

# Testes, JaCoCo e empacotamento do JAR.
.\mvnw.cmd -ntp verify

# Recriar relatório após uma execução que produziu target/jacoco.exec.
.\mvnw.cmd -ntp jacoco:report
```

`verify` é o comando indicado para validação backend completa: passa pelo
Enforcer, executa testes, gera JaCoCo e empacota o JAR. `test` não inicia a
aplicação de desenvolvimento, mas pode iniciar contextos `test` para integração
quando as credenciais estiverem disponíveis. Não use `spring-boot:run` como
comando de teste.

Classes exemplificativas conferidas no source tree: `AuthServiceTest`,
`JwtServiceTest`, `UsuarioServiceTest`, `AuthAndUserHttpSecurityTest`,
`PostgresPersistenceIntegrationTest`, `OpenApiSecurityIntegrationTest` e
`NexusBackendApplicationTests`. `-Dtest=Classe#metodo` é seleção do Surefire;
os nomes são sensíveis a maiúsculas/minúsculas. O comando de método acima foi
conferido com o nome existente, mas não executado nesta etapa documental.

### Relatórios

- Surefire: `nexus-backend/target/surefire-reports/` — XML e texto por classe;
  consulte totais, incluindo testes ignorados.
- Agente JaCoCo: `nexus-backend/target/jacoco.exec`.
- Relatório HTML: `nexus-backend/target/site/jacoco/index.html`.
- XML/CSV: `nexus-backend/target/site/jacoco/jacoco.xml` e `jacoco.csv`.
- JAR: `nexus-backend/target/nexus-backend-0.0.1-SNAPSHOT.jar`.

Artefatos sob `target/` são locais e ignorados pelo Git. Cobertura mede linhas,
instruções e branches visitados, mas não garante asserts completos, cenários
importantes ou adequação do produto. Não existe gate mínimo de cobertura.

## Frontend: Vitest e Testing Library

### Infraestrutura e isolamento

`nexus-frontend/vitest.config.ts` usa Vitest 5.1.x, ambiente `jsdom`,
`src/test/setup.ts` e exclui `e2e/**`. O setup fornece `jest-dom`, cleanup após
cada teste, `localStorage` em memória e `matchMedia` controlado. Helpers em
`src/test/` limpam stores Zustand e preparam storage isolado; fixtures e mocks
devem usar dados sintéticos. Não ler dados do navegador pessoal, API real ou
PostgreSQL.

**Testing Library**, **jest-dom** e **user-event** suportam testes de
componentes baseados no comportamento acessível. Stores Zustand e funções puras
são testados diretamente para criação/atualização/remoção, regras, migrações,
hidratação, recuperação, falha de leitura/escrita e integridade temporal. Schemas
Zod cobrem payloads válidos, inválidos e legados. Mocks da API de auth isolam
autenticação sem remover a segurança do produto.

### Comandos

Execute dentro de `nexus-frontend`:

```powershell
npm test
npm test -- src/features/tasks/stores/taskStore.test.ts
npm run test:watch
npm run test:coverage
npm run lint
npm run typecheck
npm run build
npm run test:e2e:typecheck
```

Vitest recebe caminho de arquivo após `--` para restringir a execução. Não há
script de cobertura para impor thresholds. `build` também executa verificação
TypeScript; `typecheck` é independente para app e configuração. Typecheck E2E é
separado.

Relatórios V8: texto no terminal, HTML em `coverage/index.html` e LCOV em
`coverage/lcov.info`. `coverage/` é artefato gerado e ignorado pelo Git. Os
resultados de teste permanecem separados do relatório de cobertura.

### Limites

`jsdom` não mede layout, viewport, navegador, animações, teclado virtual ou
leitor de tela. Um teste de componente prova apenas os elementos renderizados e
interações simuladas por ele. Para layout/browser use E2E; para API real use
testes backend apropriados, nunca respostas Playwright simuladas.

## Playwright e E2E

### Escopo e isolamento

`playwright.config.ts` executa Chromium com Playwright 1.65.2, dois workers,
reporter de lista e HTML, viewport padrão de 1366×768, screenshot e trace/vídeo
retidos em falha. `test:e2e` encaminha argumentos ao CLI e inicia Vite isolado em
`127.0.0.1:4173` quando `PLAYWRIGHT_BASE_URL` não é definida; com URL externa, o
script não administra esse servidor.

`e2e/helpers.ts` intercepta todas as chamadas `/api/v1/**`, cria usuário, senha e
tokens sintéticos em memória e simula respostas HTTP. Os fluxos validam UI e
navegação frontend com uma API simulada. **Não são integração React–Spring–
PostgreSQL**. A integração de persistência real é uma suíte backend separada que
usa `nexus_test_db`.

Os cenários cobrem autenticação simulada, tarefas, hábitos, agenda, notas,
projetos, Command Palette/Ctrl+K, personalização, timer, logout/login, Bottom
Sheets, layout, teclado, toque emulado e movimento reduzido. Viewports usados
incluem 1366×768, 320×568, 360×800 e 360×844, 390×844, 568×320 e 768×1024.
Testes mobile específicos usam Chromium com `isMobile`, `hasTouch` e DPR 1; são
emulação, não aparelhos físicos. `reducedMotion: 'reduce'` é exercitado em um
fluxo específico.

### Acessibilidade com axe

`@axe-core/playwright` 4.14.1 está instalado como dependência de desenvolvimento.
`e2e/accessibility-axe.spec.ts` tem seis testes e analisa 14 estados com as tags
`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` e `wcag22aa`. Inclui Login,
Dashboard/mega menu, busca desktop/mobile, formulários em Bottom Sheets,
confirmação de exclusão, personalização e Dashboard em 320 CSS px. A
configuração não desativa regras nem inclui exceções por seletor no snapshot 8.7.

Snapshot 8.7 registrou zero violações axe nos estados analisados. Isso não prova
conformidade integral WCAG 2.2 AA: outros estados, navegadores, zoom real,
teclado virtual, dispositivos e leitores de tela permanecem fora da cobertura.
NVDA, TalkBack e VoiceOver em aparelhos reais continuam pendentes; roteiro em
[ACCESSIBILITY_BASELINE.md](ACCESSIBILITY_BASELINE.md).

### Comandos e diagnóstico

Execute dentro de `nexus-frontend`:

```powershell
npx playwright install chromium
npm run test:e2e
npm run test:e2e -- e2e/auth.spec.ts
npm run test:e2e -- --grep "axe: Login"
npm run test:e2e -- --headed
npm run test:e2e:report
npx playwright show-trace "CAMINHO_DO_TRACE.zip"
```

Instale Chromium uma vez por ambiente, caso ausente. O wrapper encaminha o
caminho, `--grep` e `--headed` ao Playwright. HTML vai para
`playwright-report/`; `test-results/` guarda resultados, screenshots, vídeos e
traces configurados para falhas. As opções concretas são
`screenshot: only-on-failure`, `trace: retain-on-failure` e
`video: retain-on-failure`. Esses diretórios são ignorados pelo Git.

Teste específico, `--grep` ou headed é um subconjunto, não equivale à suíte
completa. Com `PLAYWRIGHT_BASE_URL`, confirme o servidor externo; mesmo assim as
APIs permanecem simuladas.

## Baseline registrado de testes e cobertura

Última execução completa: etapa **10.7**, em 12/12/2026. O histórico das
execuções anteriores e as condições de cada ambiente estão em
[FINAL_VALIDATION.md](FINAL_VALIDATION.md):

| Área | Testes | Linhas | Instruções/statements | Branches | Funções |
| --- | ---: | ---: | ---: | ---: | ---: |
| Backend (JaCoCo) | 72 | 96,33% | 94,71% | 77,18% | — |
| Frontend Vitest (V8) | 167 | 88,55% | 86,07% | 80,84% | 84,77% |
| Playwright Chromium | 34 | — | — | — | — |
| Axe (incluído nos E2E) | 6 testes / 14 estados | — | — | — | — |

Total na execução: **273 testes**. Os seis axe estão dentro dos 34 Playwright,
não são uma suíte adicional. Cobertura quantifica execução de código, não
assertivas, cenários ausentes ou qualidade do produto. Quedas devem ser
analisadas conforme linhas e arquivos incluídos; não criar meta de 100% nem
alterar expectativas apenas para melhorar percentuais.

Fontes históricas e metodologia: [performance](PERFORMANCE_BASELINE.md) e
[acessibilidade](ACCESSIBILITY_BASELINE.md). Segurança backend:
[SECURITY.md](../nexus-backend/docs/SECURITY.md).
O índice do estado e indicadores registrados está em
[PROJECT_STATUS.md](PROJECT_STATUS.md).
