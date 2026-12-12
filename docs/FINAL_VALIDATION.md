# Validação final do NEXUS

Este documento registra progressivamente a etapa 10. Cada seção indica o que
foi efetivamente verificado; snapshots anteriores, inspeções e execuções não
são intercambiáveis. A validação ambiental abaixo não substitui as suítes de
teste nem representa uma declaração de prontidão para produção.

## Etapa 10.1 — ambiente e reprodutibilidade

**Data:** 12/12/2026
**Commit de referência no início da etapa:** `cf9a080b5ef26826aad07995b37b985a2cdaafbf`
**Branch:** `main`; referência `origin/main`; 34 commits locais à frente no
início. Working tree, índice staged e arquivos não versionados estavam limpos
antes desta atualização.

### Ambiente efetivamente verificado

| Ferramenta/área | Resultado observado |
| --- | --- |
| Sistema | Windows, PowerShell; comandos desta subetapa executados nesse ambiente. A versão exata do Windows não foi confirmada por falta de acesso à consulta do sistema. |
| Java | OpenJDK 21.0.2 disponível em instalação local sob `USERPROFILE\.jdks`; `java` e `javac` 21.0.2 foram invocados usando `JAVA_HOME`/`PATH` temporários no processo. |
| IntelliJ Runtime | JBR 25.0.4 também existe, mas não atende o Enforcer do projeto, que exige Java `[21,22)`. Selecionar JDK 21 como SDK/Runner. |
| Maven Wrapper | Script Windows existe; `maven-wrapper.properties` usa Wrapper 3.3.4 e distribuição Maven 3.10.2. `mvnw.cmd -version` confirmou Maven 3.10.2 sob Java 21.0.2. |
| Maven Enforcer | `mvnw.cmd -ntp -o validate` passou; as regras `requireJavaVersion` `[21,22)` e `requireMavenVersion` `[3.10.2]` foram aprovadas. Não executou testes nem iniciou a aplicação. |
| Dependências Maven | `mvnw.cmd -ntp -o dependency:resolve` passou usando o cache `.m2` existente. É resolução offline a partir do cache, não uma instalação limpa pela rede. |
| Node/npm | Node.js 26.14.0 e npm 11.21.3. O mínimo documentado de Node é 22.12, exigido pelas dependências mais restritivas (Vitest e axe); as faixas registradas de Vite e Playwright também aceitam a versão instalada. |
| Lockfile frontend | `package-lock.json` usa lockfileVersion 3. `npm ci --offline --no-audit --no-fund` instalou 264 pacotes numa pasta temporária isolada usando cache local; a pasta foi removida após a verificação. Não foi uma resolução pela rede nem instalação em checkout sem cache. |
| Dependências instaladas no workspace | `npm ls --depth=0` não reportou pacotes ausentes ou inválidos. Versões resolvidas incluem Vite 8.4.2, Vitest 5.1.2, TypeScript 6.0.3, Playwright 1.65.2 e `@axe-core/playwright` 4.14.1. |
| Scripts frontend | Scripts `dev`, `build`, `typecheck`, `lint`, `test`, `test:watch`, `test:coverage`, `test:e2e`, `test:e2e:typecheck` e `test:e2e:report` conferem com `package.json`. Os scripts foram inspecionados; não foram executados nesta subetapa. |
| TypeScript/ESLint/Vite/Vitest/Playwright | Configurações existem; strict está ativo para aplicação, configuração e E2E. Vite usa a porta 5173; o Playwright isolado usa Vite em 4173. |
| Chromium/axe | Playwright 1.65.2 lista Chromium 1255 e o headless shell instalados. Configuração E2E declara projeto Chromium desktop; os testes incluem emulação móvel com toque e movimento reduzido. `@axe-core/playwright` está instalado. Não executei a suíte. |
| PostgreSQL | PostgreSQL 19.0 instalado como serviço local ativo. `psql` e `pg_config` 19.0 existem no diretório de instalação, mas não estão no PATH. Nenhuma conexão, consulta SQL ou migration foi executada. |

### Maven e repositório `.m2`

Sem `JAVA_HOME` no PATH desta sessão, `mvnw.cmd -version` não era inicialmente
invocável pelo nome; o Wrapper foi executado com o JDK local. A primeira
validação offline tentou criar o repositório Maven derivado de `user.home` na
raiz do disco e falhou. Foi necessário definir `MAVEN_OPTS` apenas no processo
da sessão para apontar `-Dmaven.repo.local` ao cache `.m2` existente. Em seguida,
o acesso ao arquivo de lock do cache foi liberado para o comando Maven
autorizado; `validate` e `dependency:resolve` terminaram com sucesso offline.

Nenhuma variável de ambiente permanente foi alterada. Para reproduzir em outro
terminal PowerShell, ajuste os caminhos à instalação local de Java 21:

```powershell
$jdkPath = Join-Path $env:USERPROFILE '.jdks\openjdk-21.0.2'
$env:JAVA_HOME = $jdkPath
$env:PATH = (Join-Path $jdkPath 'bin') + ';' + $env:PATH
$env:MAVEN_OPTS = '-Dmaven.repo.local=' + (Join-Path $env:USERPROFILE '.m2\repository')
```

O ajuste de `MAVEN_OPTS` é uma solução de sessão para esta instalação, não uma
mudança do projeto ou uma instrução global obrigatória. Se a execução voltar a
falhar em outro ambiente, registrar o erro e rever o `user.home`/cache efetivo;
não alterar o `pom.xml` para contornar o ambiente.

### PostgreSQL, perfis e variáveis

A versão identificada é PostgreSQL 19.0. A documentação do projeto registra
compatibilidade Flyway verificada até PostgreSQL 18; a instalação encontrada
está acima dessa faixa formalmente verificada, ainda que execuções locais
anteriores tenham passado. Esta subetapa apenas verificou versão e serviço.

A URL presente no ambiente de testes foi inspecionada sem imprimir host,
credenciais ou URL: o nome do banco configurado é `nexus_test_db`. As variáveis
`NEXUS_TEST_DB_USERNAME` e `NEXUS_TEST_DB_PASSWORD` também estão presentes na
sessão. Isso confirma configuração nominal, **não** conectividade, identidade
do servidor ou estado do banco; esses itens ficam para 10.2, sob as proteções
existentes. `nexus_db` não foi acessado.

| Nome | Estado nesta sessão | Observação |
| --- | --- | --- |
| `NEXUS_JWT_SECRET` | Presente | Valor não exibido nem copiado para documentação. |
| `NEXUS_DB_URL` | Ausente | Perfil dev tem fallback local; credenciais de usuário/senha do dev estão ausentes nesta sessão. Uma configuração própria do IntelliJ pode ter outro ambiente. |
| `NEXUS_DB_USERNAME`, `NEXUS_DB_PASSWORD` | Ausentes | Necessárias para iniciar backend dev com configuração própria. |
| `NEXUS_CORS_ALLOWED_ORIGINS` | Ausente | Perfil dev tem origem local padrão; produção exige configuração explícita. |
| `NEXUS_OPENAPI_ENABLED` | Ausente | Opcional; o comportamento padrão depende do perfil. |
| `SPRING_PROFILES_ACTIVE` | Ausente | Selecionar `dev` localmente; integrações usam `test` conforme configuração de teste. |
| `NEXUS_TEST_DB_URL` | Presente | O segmento do nome do banco foi validado como `nexus_test_db`; valor completo não exibido. |
| `NEXUS_TEST_DB_USERNAME`, `NEXUS_TEST_DB_PASSWORD` | Presentes | Valores não exibidos. Presença não valida permissões/conexão. |
| `NEXUS_TEST_JWT_SECRET` | Ausente | Opcional; `application-test.properties` define fallback exclusivo de teste. |
| `VITE_API_URL` | Ausente | Opcional; o frontend usa `http://localhost:8080` como padrão. |
| `PLAYWRIGHT_BASE_URL` | Ausente | Opcional; o script E2E inicia Vite isolado em `127.0.0.1:4173`. |

O `.env.example` versionado lista variáveis para desenvolvimento. Ele não é
carregado automaticamente pelo Spring Boot; `.env` não deve ser tratado como
fonte de configuração sem mecanismo explícito. As variáveis `NEXUS_TEST_DB_*`
são exclusivas da integração PostgreSQL e não substituem as credenciais do
perfil dev. O initializer de teste rejeita qualquer database diferente de
`nexus_test_db` e exige Flyway habilitado antes do contexto aplicar migrations.

### Comandos executados e não executados

Executados nesta subetapa:

- Consultas de estado do Git (`status`, `diff`, `branch`, `log`, upstream e
  contagem de commits à frente).
- `java -version`, `javac -version` e `mvnw.cmd -version` sob Java 21.
- `mvnw.cmd -ntp -o validate` — sucesso; Maven Enforcer passou.
- `mvnw.cmd -ntp -o dependency:resolve` — sucesso offline a partir do cache.
- `node --version`, `npm --version`, `npm ls --depth=0` e leitura de engines,
  scripts e lockfile.
- `npm ci --offline --no-audit --no-fund` em cópia temporária dos manifestos —
  sucesso, 264 pacotes adicionados; não altera o workspace principal.
- Versões dos executáveis locais `psql`/`pg_config`, inspeção do serviço
  PostgreSQL e `playwright install --list`.
- Inspeção estática das variáveis de ambiente (somente presença), perfis,
  scripts e proteções do banco.
- `git diff --check`.

Não executados: testes backend/frontend, build, lint, testes Playwright,
`npm ci` com rede, instalação de dependências, inicialização de serviços,
conexões PostgreSQL, SQL ou migrations. Comandos Unix foram apenas inspecionados
na documentação; nenhuma validação Linux/macOS foi realizada.

### Pendências e preparação das próximas subetapas

- **10.2 — backend:** JDK 21, Wrapper 3.10.2 e cache de dependências foram
  validados. As variáveis do banco de teste estão presentes e o nome configurado
  foi identificado, mas a conexão e a execução real de testes ainda não foram
  verificadas. Usar exclusivamente `nexus_test_db`; considerar o aviso de
  compatibilidade formal do Flyway/PostgreSQL 19.
- **10.3 — frontend:** Node/npm, lockfile, instalação offline, scripts e
  Chromium disponíveis. Executar typecheck, lint, build, Vitest, cobertura e
  Playwright conforme o escopo.
- **10.4 — integração real:** exige subir os componentes em ambiente autorizado
  e usar conta/dados sintéticos; Playwright atual simula `/api/v1/**` e não
  substitui integração real.
- **10.5 — segurança/integridade:** revisar sessão, CSRF, CORS, persistência e
  dados sem acessar `nexus_db`; documentar limites e evidências.
- **10.6 — funcional:** percorrer fluxos de produto em ambiente controlado,
  distinguindo mocks, estado local e backend real.
- **10.7 — encerramento:** consolidar resultados, pendências, diffs e estado
  Git; não inferir prontidão pública a partir de testes locais.

Não há impedimento ambiental para prosseguir com 10.2: JDK 21 e Maven
compatíveis foram encontrados e o cache resolveu dependências offline. A
conexão PostgreSQL ainda não foi testada e a compatibilidade oficial de
PostgreSQL 19 permanece ressalvada. O ambiente verificado é Windows; suporte
Linux/macOS não foi executado.

## Etapa 10.2 — validação completa do backend

**Data:** 12/12/2026

**Commit de referência:** `a08ba034640ba2ce622f82cba61beb5b8d4cb37d`

**Execução:** `nexus-backend`, PowerShell, OpenJDK 21.0.2 e Maven 3.10.2 pelo
Wrapper 3.3.4. A working tree estava limpa no início desta subetapa.

### Segurança e identidade do banco

Antes dos testes, confirmei a presença de `NEXUS_TEST_DB_URL`,
`NEXUS_TEST_DB_USERNAME` e `NEXUS_TEST_DB_PASSWORD`, sem mostrar seus valores.
A URL efetiva indicava `localhost`, porta 5432 e o nome esperado. Uma conexão
somente de leitura consultou a identidade do servidor: `current_database()` foi
`nexus_test_db`, o endereço do servidor era loopback e a porta efetiva era 5432.
O servidor reportou PostgreSQL 19.0. Não houve acesso a `nexus_db`.

As integrações usam `@ActiveProfiles("test")` e
`TestDatabaseSafetyInitializer`, que valida o nome do banco e exige Flyway
antes da criação do contexto. O script de limpeza das classes de integração
remove dados somente das tabelas `refresh_tokens` e `usuarios` no banco de
teste. Não foram executados `Flyway clean` ou `repair`.

### Migrations e estrutura PostgreSQL

Flyway validou três migrations sem divergência de checksum; o schema estava na
versão 3 e não precisava de nova migration. Os valores abaixo são os checksums
reportados pelo histórico Flyway do banco de teste:

| Versão | Arquivo | Descrição registrada | Checksum | Sucesso |
| --- | --- | --- | ---: | --- |
| 1 | `V1__create_usuarios.sql` | `create usuarios` | `1332935516` | Sim |
| 2 | `V2__create_refresh_tokens.sql` | `create refresh tokens` | `160922646` | Sim |
| 3 | `V3__garantir_conta_unica.sql` | `garantir conta unica` | `1909659084` | Sim |

As consultas read-only confirmaram as chaves primárias, unicidade de email e
token, índice único de conta única, chave estrangeira de refresh token para
usuário com `ON DELETE CASCADE` e os índices de usuário/expiração de tokens e
estado ativo do usuário. Os testes de integração também exercitaram a
unicidade de conta/email e a rotação concorrente. As migrations versionadas
não foram alteradas.

O Flyway emitiu o aviso conhecido: PostgreSQL 19 é mais recente que a versão
18 até a qual essa versão do Flyway foi formalmente verificada. As migrations
foram validadas no servidor local 19.0, mas isso não amplia a compatibilidade
oficialmente verificada.

### Suíte Maven e artefato

Comandos de versão e validação ambiental foram repetidos com JDK 21.0.2 e
`MAVEN_OPTS` restrito ao processo para apontar o cache ao repositório Maven
local existente. A primeira tentativa de `mvnw.cmd -ntp verify` parou antes da
compilação por bloqueio de acesso ao arquivo `.locks` do cache no ambiente
isolado. A repetição autorizada do mesmo comando concluiu:

```text
Tests run: 72, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
Total time: 01:13 min
```

O log confirmou Maven Enforcer para Java/Maven, compilação de 35 fontes de
produção e 13 fontes de teste, suíte unitária e HTTP, contextos de integração
Spring, teste de segurança OpenAPI, persistência PostgreSQL, relatório JaCoCo
e reempacotamento Spring Boot. Os 72 testes se distribuíram assim:

| Classe/camada | Testes | Resultado |
| --- | ---: | --- |
| `AuthAndUserHttpSecurityTest` (HTTP/Spring Security) | 23 | 23 aprovados |
| `AuthRateLimitFilterTest` | 5 | 5 aprovados |
| `AuthServiceTest` | 11 | 11 aprovados |
| `JwtServiceTest` | 4 | 4 aprovados |
| `UsuarioServiceTest` | 7 | 7 aprovados |
| `ProductionSecurityConfigurationValidatorTest` | 7 | 7 aprovados |
| `TestDatabaseSafetyInitializerTest` | 4 | 4 aprovados |
| `OpenApiSecurityIntegrationTest` (Spring + PostgreSQL de teste) | 3 | 3 aprovados |
| `PostgresPersistenceIntegrationTest` (PostgreSQL de teste) | 7 | 7 aprovados |
| `NexusBackendApplicationTests` (contexto completo/Flyway) | 1 | 1 aprovado |
| **Total** | **72** | **72 aprovados; 0 falhas, erros ou ignorados** |

No momento da inspeção, `target/surefire-reports/` continha XMLs de três classes
de benchmark não executadas nesta invocação; o comando foi `verify`, sem
`clean`. A contagem acima vem do resumo da execução atual do Maven; não se deve
somar indiscriminadamente todos os XMLs preexistentes nessa pasta.

O JAR executável foi gerado em
`nexus-backend/target/nexus-backend-0.0.1-SNAPSHOT.jar`, com 64.852.467 bytes
(aprox. 61,85 MiB). O manifesto identifica
`com.nexus_backend.NexusBackendApplication` como `Start-Class`, usa o launcher
Spring Boot e contém classes em `BOOT-INF/classes` e dependências em
`BOOT-INF/lib`. O JAR não foi iniciado e permanece em diretório ignorado pelo
Git.

### Cobertura JaCoCo

Relatório gerado por `verify` em `nexus-backend/target/site/jacoco/`:

| Métrica | Etapa 8.7 | Etapa 10.2 | Variação considerando arredondamento |
| --- | ---: | ---: | --- |
| Linhas | 96,3% | 96,33% | Estável |
| Instruções | 94,7% | 94,71% | Estável |
| Branches | 77,2% | 77,18% | Estável |

Cobertura de linhas agregada por pacote funcional: `auth` 96,55%, `user`
96,15% e `shared` 97,14%. O pacote raiz da classe de inicialização tem 1 de 3
linhas cobertas; é código de bootstrap e não deve ser interpretado isoladamente
como cobertura de domínio. Permanecem ramos não cobertos, sobretudo em
condições excepcionais; percentuais não substituem revisão da qualidade e do
alcance dos testes.

### Contratos, segurança e avisos

Os controllers continuam em `/api/v1`: `auth` expõe CSRF, login, refresh e
logout; `users` expõe setup, perfil atual e desativação. O código e os testes
permanecem coerentes com `nexus-backend/docs/API.md` quanto a métodos, DTOs,
ProblemDetail, `fieldErrors`, cookies e status. Em particular, refresh inválido
continua respondendo 401 sem corpo e removendo o cookie. Os testes executados
cobrem autenticação, JWT, rotas protegidas, CSRF, cookies, OpenAPI protegido,
limites 429, contas desativadas, unicidade, transações e refresh concorrente.
Não foram alteradas regras, filtros ou contratos.

Avisos observados, sem falha de build:

- Flyway informa que PostgreSQL 19 excede sua última versão formalmente
  verificada (18).
- Spring Security avisa que há um `AuthenticationProvider` explícito e que o
  `UserDetailsService` não será usado na configuração automática. O login e os
  testes passaram; esta etapa não alterou a configuração.
- Maven recebeu HTTP 401 ao consultar metadados de prefixos de dois repositórios
  privados opcionais; a execução continuou e concluiu. A resolução em cache
  não prova que um ambiente limpo, sem cache e sem essas credenciais, consiga
  resolver qualquer artefato que dependa exclusivamente desses repositórios.
- Hibernate registrou avisos de violação de unicidade nos testes concorrentes,
  nos casos perdedores esperados. O teste confirmou uma única conta persistida.
- A JVM apresentou aviso de compartilhamento de classes relacionado ao agente
  de instrumentação; não houve falha nem aviso de autoanexação dinâmica do
  Mockito nesta execução.

### Limitações e parecer da subetapa

Não houve regressão comprovada e nenhum código de produto foi alterado. A
validação de Flyway e persistência foi feita exclusivamente em
`nexus_test_db`. O teste confirmou o schema já migrado, não testou a aplicação
em execução e não acessou bancos de desenvolvimento. A conclusão da suíte
backend é positiva para o ambiente local verificado, com a ressalva de
compatibilidade formal PostgreSQL/Flyway e os avisos acima. Esta evidência não
resolve os bloqueadores de publicação registrados em `PROJECT_STATUS.md` nem
declara o produto pronto para produção.

**Etapas seguintes:** 10.3 (frontend), 10.4 (integração real), 10.5
(segurança/integridade), 10.6 (validação funcional) e 10.7 (encerramento)
continuam pendentes.

## Etapa 10.3 — validação completa do frontend

**Data:** 12/12/2026

**Commit de referência:** `d3df03e1dddb6a35d5413a40f4b437bb37b4dd7e`

**Ambiente:** Windows/PowerShell, Node.js 26.14.0, npm 11.21.3, Vite 8.4.2,
Vitest 5.1.2, TypeScript 6.0.3, ESLint 10.16.0, Playwright 1.65.2 e
`@axe-core/playwright` 4.14.1. O pacote Chromium 1255/headless shell estava
instalado. `npm ls --depth=0` não reportou dependências ausentes ou inválidas.
Não atualizei dependências nem alterei o lockfile.

### Verificações executadas

| Verificação | Resultado desta execução |
| --- | --- |
| `npm run lint` | Passou, sem erros ou avisos ESLint. |
| `npm run typecheck` | Passou para `tsconfig.app.json` e `tsconfig.node.json`. |
| `npm run test:e2e:typecheck` | Passou para `tsconfig.e2e.json`. |
| `npm test` | 35 arquivos, 167 testes aprovados, sem falhas ou skips; duração reportada 47,65 s. |
| `npm run test:coverage` | Repetiu os 35 arquivos e 167 testes; duração reportada 46,85 s. |
| `npm run build` | Passou; TypeScript project build e Vite 8.4.2 transformaram 2.854 módulos. |
| `npm run test:e2e` | 34 testes Chromium aprovados; sem falhas, skips ou retries nesta execução local; duração aproximada 2,5 min. |
| `git diff --check` | Passou. |

O Vitest registrou um aviso informativo: jsdom foi criado uma vez por arquivo
(35 vezes, aproximadamente 70,91 s agregados de ambiente na execução normal).
Não é falha de teste. O Playwright exibiu um aviso do processo sobre `NO_COLOR`
com `FORCE_COLOR` e avisos do Vite `Couldn't load preload assets` durante
navegações; as páginas e fluxos correspondentes passaram, mas a origem desse
aviso de preload não foi isolada nesta etapa. Em um caso, Motion avisou que o
dispositivo de teste estava com movimento reduzido — configuração esperada do
cenário, que também passou.

### Cobertura frontend

Os valores atuais coincidem com o snapshot da etapa 8.7; não houve variação nas
quatro métricas globais:

| Métrica | Etapa 8.7 | Etapa 10.3 | Variação |
| --- | ---: | ---: | ---: |
| Linhas | 88,55% | 88,55% (1.161/1.311) | 0 |
| Statements | 86,07% | 86,07% (1.348/1.566) | 0 |
| Branches | 80,84% | 80,84% (785/971) | 0 |
| Funções | 84,77% | 84,77% (440/519) | 0 |

Áreas com menor cobertura que merecem testes comportamentais proporcionais,
sem serem evidência automática de defeito: `authService.ts` 20% de linhas,
`ProjectForm.tsx` 33,33%, `RouteChunkBoundary.tsx` e
`RouteLoadingState.tsx` sem linhas cobertas, e `BottomSheet.tsx` 54,54%.
Stores de tarefas, hábitos, notas e projetos atingiram 100% de linhas nesta
execução; os percentuais de branches continuam abaixo de 100% em vários
módulos. Não foram adicionados testes apenas para elevar métricas.

### Build e bundle

O build gerou `dist/index.html`, 14 chunks JavaScript e um arquivo CSS. A soma
das linhas de tamanho por chunk apresentadas pelo Vite foi aproximadamente
**733,18 kB bruto / 230,81 kB gzip estimado** para todo o JavaScript. A
agregação foi feita sobre valores individuais arredondados pelo Vite. A soma
exata dos bytes dos arquivos JS no `dist` é 733,25 kB; recálculos gzip com
ferramentas e níveis de compressão diferentes variam, por isso o gzip agregado
é indicativo.

| Medida | Etapa 7.7 | Etapa 10.3 | Diferença indicativa |
| --- | ---: | ---: | ---: |
| JavaScript total bruto | 725,15 kB | 733,18 kB | +8,03 kB (+1,1%) |
| JavaScript total gzip estimado | 228,78 kB | 230,81 kB | +2,03 kB (+0,9%) |
| Maior chunk bruto | 353,54 kB | 353,60 kB | +0,06 kB |
| Maior chunk gzip estimado | 109,63 kB | 109,65 kB | +0,02 kB |
| CSS bruto | 55,86 kB | 55,86 kB | Estável |
| CSS gzip estimado | 10,25 kB | 10,25 kB | Estável |

Os valores desta execução vêm do build de produção; os da etapa 7.7 são um
snapshot local anterior, não uma medição repetida em conjunto. A soma total
cresceu levemente, enquanto o maior chunk e o CSS permaneceram estáveis dentro
do arredondamento. Isso não comprova melhora ou regressão de latência. O scan
dos assets produzidos não encontrou código identificável de Playwright, axe,
Vitest ou Testing Library. TanStack Query continua declarado como dependência
para integração futura, mas não é importado pelo código de produção e não foi
identificado nos chunks gerados.

O teste E2E que acompanha as requisições confirmou que Login não solicita os
chunks `DashboardPage`, `DashboardLayout` e `FocusRuntime` antes da autenticação;
após o login, esses módulos são carregados. O Dashboard mantém o runtime de foco
acima de seu layout na árvore protegida. Não medi bytes por rota nesta etapa.

### Arquitetura, autenticação e persistência

A inspeção de `App.tsx` e dos módulos confirmou `React.lazy`/`Suspense` para
Login, Dashboard, layout e FocusRuntime; `RouteChunkBoundary` e um estado
acessível de carregamento estão na árvore. O runtime permanece no shell
autenticado, independente da visibilidade ou montagem de `FocusCard`. Os testes
Vitest e E2E passaram para recuperação do timer, mudanças de rota, widget
oculto, logout/login e coordenação entre abas.

A verificação de imports de produção não encontrou domínios importando
Dashboard. Um teste de componente de notas importa o `dashboardDataSource` para
exercitar integração, mas isso não aparece como dependência de produção. Não há
uma ferramenta de detecção de ciclos instalada; a revisão estática de limites
não encontrou ciclos óbvios, mas não equivale a uma análise automatizada
completa do grafo de módulos.

Os testes Vitest usam jsdom, `MemoryStorage` e reset dos stores/armazenamento;
Playwright usa contextos isolados por teste. Os testes E2E interceptam
`/api/v1/**` por `page.route` e usam respostas sintéticas. Portanto, os 34 E2E
não são integração real com Spring Boot/PostgreSQL; nenhuma API backend nem
banco foi acessado nesta etapa.

O access token permanece no store em memória; o cliente envia Bearer, inclui
cookies e obtém CSRF conforme os contratos existentes. A inspeção estática não
encontrou tokens de autenticação gravados em `localStorage`. Os dados de
produtividade e o timer ainda persistem no perfil local do navegador e não são
isolados por usuário; isso continua como risco conhecido para perfis
compartilhados e futura integração remota.

### Fluxos funcionais, acessibilidade e responsividade

Os 28 testes de regressão passaram em login/logout, sessão protegida, respostas
401/429 simuladas, tarefas, hábitos, agenda, notas, projetos, busca, atalhos,
preferências persistidas, Pomodoro ativo/pausado, comandos entre abas, FAB,
Bottom Sheets e navegação. As APIs foram simuladas em todos esses fluxos.

Os seis testes axe passaram cobrindo os 14 estados já definidos, sem violações
detectadas nessas avaliações e sem regras axe desativadas. Os testes de layout
passaram em 320×568, 360×800, 390×844, 768×1024, 1366×768 e orientação
horizontal 568×320. Também passaram verificações de movimento reduzido, foco,
áreas de toque e ampliação/espaçamento de texto previstos na suíte. Isso não
substitui testes com leitores de tela, teclados virtuais, zoom real ou
dispositivos físicos, nem estabelece conformidade WCAG integral.

### Segurança, limitações e parecer

Não houve alteração de backend, contratos, regras de negócio, dependências ou
dados. O frontend passou em lint, typecheck, cobertura, build e Playwright no
ambiente local. Permanecem sem validação: integração real com a API, desempenho
por rota em dispositivo real, origem do aviso de preload, ciclos por ferramenta
automatizada, leitores de tela, dispositivos físicos, zoom real e isolamento
dos dados locais por usuário. Os bloqueadores de publicação do
`PROJECT_STATUS.md` permanecem vigentes.

A subetapa 10.3 está concluída para a validação automatizada local registrada.
Isso não declara o produto pronto para produção. As etapas 10.4 (integração
real), 10.5 (segurança/integridade), 10.6 (validação funcional) e 10.7
(encerramento) continuam pendentes.

## Etapa 10.4 — integração real frontend, backend e PostgreSQL

**Data:** 12/12/2026

**Commit de referência:** `1761e9a1eb2fda43949b8c71026c7215e7594d81`
**Escopo:** autenticação real em navegador Chromium local, Spring Boot e
PostgreSQL de testes. Esta etapa não conectou produtividade ao backend.

### Isolamento e serviços

- Antes da inicialização, a conexão de inspeção confirmou banco
  `nexus_test_db`, host loopback, porta 5432, PostgreSQL 19.0, schema Flyway na
  versão 3, três migrations válidas, zero usuários e zero refresh tokens.
  `nexus_db` não foi consultado. As variáveis `NEXUS_DB_*` foram removidas do
  ambiente do processo.
- Backend executado com OpenJDK 21.0.2, Maven Wrapper/Maven 3.10.2, perfil
  `test`, em `127.0.0.1:18080`. JWT de teste aleatório e efêmero foi definido
  apenas no processo. O Swagger permaneceu desabilitado.
- Frontend Vite 8.4.2 executado em `127.0.0.1:5173`, com a URL da API real
  apontada para a porta 18080. O navegador abriu `localhost:5173`, origem
  autorizada pelo perfil de teste. Nenhuma resposta API foi interceptada ou
  simulada no roteiro real.
- Uma conta sintética foi criada pelo endpoint de setup. Antes de removê-la,
  uma consulta limitada ao seu UUID/email confirmou apenas o formato BCrypt da
  senha, sem recuperar nem exibir o hash. A conta foi removida por UUID e email
  exatos; a verificação final retornou zero usuários e zero refresh tokens em
  `nexus_test_db`. Não houve limpeza geral nem alteração de migrations.
- Os dois servidores iniciados nesta etapa foram encerrados. A suíte backend
  posterior voltou a validar apenas `nexus_test_db`.

### Cenários realmente exercitados

Um roteiro temporário de Playwright com Chromium headless e contexto isolado
exercitou a UI e os serviços reais. O roteiro não foi adicionado à suíte
permanente porque o setup admite uma única conta e não há banco descartável
independente configurado; isso evita que E2E permanente concorra com outros
testes ou retenha dados de conta. Resultados:

| Cenário | Resultado observado |
| --- | --- |
| Acesso direto sem autenticação a `/dashboard` | Redirecionamento para `/login`; `GET /api/v1/users/me` respondeu 401. |
| `GET /api/v1/auth/csrf` | 200 JSON; emitiu cookie `XSRF-TOKEN` não HttpOnly e header `X-CSRF-TOKEN`; token não foi registrado. |
| Setup inicial | 201 JSON; formulário não foi usado para bootstrap, pois o produto não oferece essa tela. |
| Segunda tentativa de setup | 409; a restrição de conta única foi respeitada. |
| Login inválido pela tela | 401 e feedback de erro visível, sem autenticação. |
| Login válido pela tela | 200, refresh cookie recebido e Dashboard aberto; `GET /api/v1/users/me` respondeu 200. |
| CORS no navegador | Resposta real incluiu `Access-Control-Allow-Origin: http://localhost:5173` e `Access-Control-Allow-Credentials: true`. |
| Cookie de refresh | `HttpOnly`, `SameSite=Lax`, `Path=/api/v1/auth`; `Secure=false` no perfil HTTP de teste. |
| Reload/restauração | A aplicação restaurou perfil e Dashboard pelo refresh cookie; refresh respondeu 200 e rotacionou o cookie. |
| Replay do refresh anterior | 401 com corpo vazio, confirmando invalidação do token rotacionado. |
| Operação sem CSRF | `POST /api/v1/auth/logout` sem o header respondeu 403. |
| Logout pela interface | 204, cookie removido e redirecionamento para login. O replay do refresh revogado respondeu 401 com corpo vazio. |
| Rota protegida após logout | Novo acesso direto a `/dashboard` retornou à tela de login. |
| Widgets de produtividade | O widget Agenda foi exibido na sessão autenticada; seus dados continuam locais e nenhuma API de produtividade foi chamada. |

Não foi provocado HTTP 429 para evitar consumir o limite em memória do processo
sem necessidade. O access token emitido antes do logout não foi tratado como
revogado imediatamente; permanece a limitação documentada de validade até
expirar.

O header de CSRF é enviado pela aplicação após consultar o endpoint; o cookie
CSRF é legível pelo navegador, enquanto o refresh permanece HttpOnly. CORS e
credenciais foram verificados nos headers de rede do Chromium. `Secure=false`
foi observado somente no perfil de teste HTTP local e não representa a
configuração HTTPS requerida para produção.

### Suítes de regressão após o roteiro real

- `mvnw.cmd -ntp verify`, Java 21.0.2: **72 testes**, 72 aprovados, 0 falhas,
  0 erros, 0 ignorados; JaCoCo gerado e JAR empacotado. Flyway validou três
  migrations e schema versão 3 sem aplicar migration. A cobertura permanece
  comparável ao último snapshot backend registrado; não foi feita nova
  consolidação numérica dos percentuais nesta subetapa.
- Frontend: ESLint, typecheck de aplicação, typecheck E2E e build de produção
  passaram. Bundle do build: chunk máximo 353,60 kB (109,65 kB gzip estimado),
  CSS 55,86 kB (10,25 kB gzip estimado).
- Vitest: **167/167**, em 35 arquivos.
- Playwright existente: **34/34**, incluindo seis checks axe, sem retries ou
  falhas reportadas. Essa suíte usa APIs simuladas e não deve ser confundida
  com o roteiro real acima.
- Avisos conhecidos durante a execução: Flyway ainda só declara verificação
  formal até PostgreSQL 18; houve avisos de metadados 401 de repositórios
  Maven auxiliares, warning de AuthenticationProvider explícito, aviso do
  agente dinâmico Mockito/OpenJDK e avisos de preload no runner Playwright.
  Nenhum impediu as verificações. O aviso de preload também ocorreu em testes
  aprovados e não foi investigado nesta etapa.

### Limitações e parecer

Não existe uma suíte permanente E2E de API real: para criá-la com segurança é
necessário provisionar um banco descartável separado, controlar a conta única
e garantir limpeza isolada. Setup, login e demais cenários foram exercitados
uma vez no perfil de teste local, sem dados pessoais. A integração de tarefas,
hábitos, agenda, anotações, projetos e foco com PostgreSQL não existe; os dados
continuam locais e não isolados por usuário.

Esta subetapa está concluída para o fluxo de autenticação real verificado no
ambiente local. Não comprova o sistema completo, a integração de produtividade,
segurança operacional de produção ou prontidão de publicação. Permanecem os
bloqueadores de publicação descritos em `PROJECT_STATUS.md`, e as etapas 10.5,
10.6 e 10.7 continuam pendentes.

## Etapa 10.5 — auditoria final de segurança e integridade

**Data:** 12/12/2026

**Commit de referência:** `cdd0869b7905562f3a5eb51dec7f9ac3ffab3e65`

**Metodologia:** revisão estática de código, configurações, migrations e
documentação; análise dirigida de advisories oficiais para algumas dependências;
reutilização identificada das evidências das etapas 10.2 e 10.4. Nenhum banco,
servidor, dado pessoal de navegador ou segredo foi acessado nesta subetapa.

### Resultado por área

- **Autenticação e autorização:** configuração de conta única, BCrypt fator 12,
  JWT HS256 de 15 minutos, refresh de 30 dias armazenado somente como SHA-256,
  rotação em transação, lock pessimista no refresh e verificação de conta ativa
  por requisição continuam no código. Rotas privadas exigem usuário autenticado;
  OpenAPI permanece desligado em produção.
- **Cookies, CORS e CSRF:** inspeção confirmou refresh HttpOnly, SameSite Lax,
  path limitado e cookie Secure exigido em produção; origens de produção devem
  ser explícitas HTTPS. Login, refresh e logout continuam protegidos por CSRF.
  Na integração real 10.4, o perfil de teste local usou HTTP e Secure=false;
  headers CORS/credentials, CSRF 403 sem header e remoção do cookie no logout
  foram observados. Isso não é teste de HTTPS ou ambiente de produção.
- **Tokens/sessões:** validade residual de access JWT após logout (até 15 min),
  ausência de famílias/revogação por reuse e corrida entre logout e refresh
  seguem limitações. A corrida logout/refresh é plausível pela diferença entre
  `findByToken` sem lock no logout e o lookup com lock no refresh, mas não foi
  reproduzida. Não foi implementada alteração de autenticação.
- **Abuso:** limites confirmados de 10 logins/min e 30 refresh/min, respostas
  429 e Retry-After, armazenamento limitado a 10.000 buckets em mapa LRU por
  processo. Evicção de bucket ativo sob alta cardinalidade, reinício, múltiplas
  instâncias, proxies e IPs compartilhados limitam a garantia. Setup não está
  incluído nesse rate limiter.
- **Validação e persistência:** validação backend permanece independente dos
  formulários frontend. Erros REST usam ProblemDetail sem detalhe interno. A
  persistência local tem validação Zod, versão, recuperação, rollback e
  compatibilidade legada; não fornece transação entre chaves nem isolamento de
  produtividade por usuário.
- **PostgreSQL:** evidência da etapa 10.2/10.4 registra três migrations Flyway
  válidas, checksums consistentes, unicidade da conta e hash do refresh token,
  FK e índice de expiração; refresh e setup têm transação. PostgreSQL 19 passou
  localmente, mas excede a faixa formal Flyway conhecida até 18. Nenhuma
  verificação de banco foi repetida nesta subetapa.
- **Segredos:** `.gitignore` exclui `.env` e propriedades locais, mantendo
  `.env.example`. A varredura heurística do estado versionado cobriu 244
  arquivos de texto e não encontrou padrões de alta confiança de chaves
  privadas, JWT compacto ou URL de banco com credenciais. Não imprime valores,
  não cobre histórico integral, backups, cópias locais ou logs. Rotação da
  credencial PostgreSQL historicamente exposta não está comprovada.
- **Frontend:** access token fica em memória; requests incluem cookies e token
  CSRF conforme o contrato. Não foram encontrados sinks HTML/JavaScript
  potencialmente inseguros na busca estática indicada em
  `nexus-backend/docs/SECURITY.md`; isso não equivale a análise dinâmica ou
  garantia de ausência de XSS.

### Auditoria de dependências

Em 12/12/2026, `npm audit` foi tentado mas o endpoint de advisories do registry
npm estava inacessível neste ambiente. Não foi obtido inventário completo de
vulnerabilidades; Maven SCA também não foi executado. A inspeção do lockfile
mostrou React Router 7.18.7 e Vite 8.4.2. Consulta seletiva às advisories
oficiais verificou que os intervalos revisados do React Router são corrigidos
antes de 7.18.7 e os intervalos listados para as advisories Vite consultadas não
incluem 8.4.2. O uso no NEXUS é BrowserRouter declarativo e não há dependências
React Server Components no lockfile. Essa avaliação dirigida não certifica o
conjunto de dependências.

### Riscos e classificação

Os riscos SEC-01 a SEC-09, evidências, condições, mitigação atual e próximos
passos estão catalogados em
[`nexus-backend/docs/SECURITY.md`](../nexus-backend/docs/SECURITY.md#auditoria-consolidada-da-etapa-105).
Permanecem bloqueadores P0: setup público sem bootstrap seguro, rotação da
credencial antiga não comprovada e controles de backups não verificados. A
licença segue indefinida conforme decisão do proprietário. Outros riscos
incluem validade residual do JWT, coordenação de refresh, rate limit local,
dados locais sem isolamento por usuário e suporte formal PostgreSQL/Flyway.

### Verificações desta subetapa

- `git status`, `git diff` e inspeção do último commit: working tree inicialmente
  limpa na `main`, 38 commits locais à frente de `origin/main`; nenhuma operação
  remota foi executada.
- Inspeção estática dos controllers, services, security filters, repositories,
  entidades, migrations, perfis, storage local, `.gitignore` e dependências.
- `npm ls --depth=0` e `npm ls react-server-dom-*`: inventário local executado;
  nenhum pacote React Server Components foi listado.
- `npm audit`: bloqueado por indisponibilidade de rede do endpoint npm.
- Verificação heurística de segredos no estado versionado: 244 arquivos de texto,
  zero padrões de alta confiança detectados; resultado não abrange backups nem
  comprova rotação histórica.
- Nenhum teste automatizado foi executado nesta subetapa porque não houve
  alteração de código. As evidências de testes reutilizadas são: etapa 10.2,
  Maven/Java 21 e 72 testes backend com PostgreSQL de teste; etapa 10.4, 72
  testes backend e 167 Vitest mais 34 Playwright simulados após integração real
  temporária de autenticação. Não são novas execuções da etapa 10.5.

**Parecer:** a auditoria 10.5 está documentada, mas a segurança operacional não
está validada para publicação. Os três bloqueadores P0 permanecem abertos; há
risco concorrente de sessão ainda não reproduzido e a auditoria automatizada de
dependências ficou incompleta. A etapa 10.6 permanece pendente. Não declarar
conformidade integral OWASP, ausência absoluta de vulnerabilidades ou prontidão
de produção.

## Etapa 10.6 — validação funcional e regressões

**Data:** 12/12/2026

**Commit de referência:** `beecd44098cde99537bf7d7c6525e155cc4c884d`

**Ambiente:** Node.js 26.14.0, npm 11.21.3, Playwright 1.65.2 e Chromium
headless. Foi gerado um build de produção e servido por `vite preview` somente
em `127.0.0.1:4173`; o processo iniciado nesta etapa foi encerrado ao final.
Playwright usou dois workers e contextos isolados por teste; os cenários de
autenticação interceptam `/api/v1/**` com respostas sintéticas e armazenamentos
de navegador novos. Portanto, esses testes são regressão do frontend no build
de produção, não integração real com Spring/PostgreSQL. A única integração real
continua sendo o roteiro temporário de autenticação da etapa 10.4.

### Matriz funcional

| ID | Funcionalidade / operação | Tipo de evidência | Resultado observado | Status / limite |
| --- | --- | --- | --- | --- |
| F-01 | Login: renderização, campos, credenciais recusadas, HTTP 429, sessão simulada e logout | Playwright e Vitest, API simulada | 401 apresenta erro; 429 orienta aguardar; login/logout navegam conforme esperado. Login real registrado na 10.4. | **Aprovado** para os fluxos cobertos; falha de rede e duplicidade de envio não foram repetidas nesta etapa. |
| F-02 | Rota protegida e carregamento sob demanda | Playwright, API simulada | Dashboard sem sessão retorna ao login; chunks do Dashboard/FocusRuntime são solicitados depois da autenticação. | **Aprovado** no Chromium, com API simulada. |
| F-03 | Dashboard, widgets, personalização e reload | Playwright e testes de componente/store | Personalização oculta e reordena widgets; preferência continua após reload. Layout é verificado nos viewports da suíte. | **Aprovado** para estados exercitados; resumo diário foi verificado por testes unitários com dados controlados, não por uma sessão real nesta etapa. |
| F-04 | Tarefas: criar, concluir e excluir independentemente | Playwright e Vitest | Checkbox e exclusão são controles separados; excluir remove a tarefa e a suíte Vitest cobre estado/persistência do store. | **Aprovado**; reload da coleção de tarefas não foi exercitado pelo E2E desta execução. |
| F-05 | Hábitos: criar, registrar e excluir; progresso e sequências | Playwright, Vitest com datas controladas | Ação diária e remoção funcionam; store evita dias duplicados; cálculos de sequências/progresso têm testes. | **Aprovado** nos fluxos e regras cobertos. |
| F-06 | Agenda: validação, criação, listagem e exclusão | Playwright e Vitest | Envio inválido foca o primeiro campo obrigatório; criação e exclusão atualizam o estado vazio. Ordenação tem teste unitário. | **Aprovado** para criação/exclusão; edição não está disponível e não foi considerada. |
| F-07 | Anotações: captura, edição, exclusão e data de atualização | Playwright e Vitest | Captura rápida, Ctrl+Enter, edição e exclusão funcionam; testes do store cobrem timestamp e operações sem alteração. | **Aprovado** para operações existentes; busca de notas em página própria não se aplica, pois a página não existe. |
| F-08 | Projetos: criar, editar, cancelar/aprovar exclusão e foco do diálogo | Playwright e Vitest | Cancelar preserva projeto; confirmar remove; foco inicial e contenção são testados no Chromium. | **Aprovado** para o fluxo existente. |
| F-09 | Pomodoro: início, pausa, retomada, reload, ocultação, anúncio e abas | Playwright e testes FocusStore | Estado pausado sobrevive reload; runtime conclui com widget oculto e anuncia uma vez; duas páginas refletem comandos e testam transferência do runtime. | **Aprovado** para cenários cobertos; duração dos modos e relógio/prazo são cobertos por Vitest, não aguardando sessões completas no navegador. |
| F-10 | Busca: Ctrl+K, busca sem acento e navegação por teclado | Playwright e Vitest | Busca localiza tarefa criada com consulta sem acento; setas/Enter navegam; Ctrl+K abre ações rápidas. | **Aprovado** para consultas exercitadas; preservação de Ctrl+K em campo editável tem teste Vitest. |
| F-11 | Captura rápida: criar, cancelar e tratar erro preservando rascunho | Playwright e Vitest | Criação via captura é exercitada no E2E; testes de componente confirmam rascunho e mensagem quando a persistência falha. | **Parcialmente validado** no navegador; falha de armazenamento é simulada em Vitest. |
| F-12 | Persistência local: reload, legados, corrupção, versão futura, rollback e deduplicação | Playwright de preferências; Vitest/store/storage | Preferências passam por reload no navegador; testes isolados verificam snapshots, versão futura, falha de escrita, rollback, IDs legados e sessão de foco idempotente. | **Aprovado** pelos testes aplicáveis; não foram lidos nem alterados dados do perfil pessoal do navegador. |
| F-13 | Navegação desktop/mobile, mega menu, FAB e Bottom Sheet | Playwright Chromium | Teclado, skip link, disclosures, Escape, toque emulado, redução de movimento, orientação horizontal e larguras solicitadas passaram. | **Aprovado** em emulação; sem dispositivos físicos/teclados virtuais. |
| F-14 | Acessibilidade axe e contraste/reflow | Seis testes axe e regressões Chromium | Seis testes axe cobriram 14 estados sem violações reportadas; testes de contraste, foco, zoom CSS e reflow passaram. | **Aprovado** somente nos estados e regras testados; não é conformidade WCAG integral. |
| F-15 | Falhas de armazenamento, dados corrompidos e rascunhos | Vitest e componentes | Falha local é simulada; snapshots/rollback e preservação de rascunho têm cobertura. | **Aprovado** em ambiente de teste isolado; não houve falha artificial no perfil real. |
| F-16 | Falha de comunicação, sessão expirada e falha ao carregar chunk | Inspeção/testes existentes | API 401/429 é simulada; não foi exercitada falha de rede real nem erro de download de chunk nesta execução. | **Não executado** para falha de rede e chunk; estados relacionados permanecem sem confirmação funcional atual. |
| F-17 | Integração real de login, CSRF, refresh, cookies e logout | Roteiro temporário da etapa 10.4, contra serviços locais reais | Login e refresh reais, reload, replay inválido, logout e proteção de rota foram observados com `nexus_test_db`. | **Evidência histórica aprovada**; não foi repetida e não cobre produção/HTTPS. |

### Suítes e artefatos executados nesta etapa

| Verificação | Resultado |
| --- | --- |
| ESLint | Aprovado. |
| Typecheck da aplicação | Aprovado. |
| Typecheck E2E | Aprovado. |
| Build de produção | Aprovado; React/Vite geraram `dist` e chunks por rota. |
| Vitest | 35 arquivos, **167 aprovados**, 0 falhas. Duração reportada 74,89 s; ambiente jsdom reportou 120,19 s acumulados de worker. |
| Cobertura Vitest | 88,55% linhas; 86,07% statements; 80,84% branches; 84,77% funções. Igual à baseline da etapa 8.7. Destaques: FocusCard 100% linhas; authService 20%; ProjectForm 33,33%; RouteChunkBoundary e RouteLoadingState não exercitados por Vitest. |
| Playwright | **34 aprovados**, 0 falhas, 0 ignorados; dois workers, duração 2,1 min, sem retries (configuração local). Execução contra `vite preview` do build de produção; todas as APIs foram simuladas. |
| axe | 6 testes dentro dos 34 Playwright; 14 estados, zero violações relatadas; nenhuma regra foi desativada. |
| Bundle | JavaScript: maior chunk 353,60 kB / 109,65 kB gzip estimado; CSS 55,86 kB / 10,25 kB gzip estimado. Sem diferença relevante em relação à etapa 8.7. |
| Backend / PostgreSQL | Não executados nesta etapa: nenhuma alteração backend e nenhum acesso a banco. Resultados recentes permanecem os das etapas 10.2/10.4, não são novas execuções. |

Vitest emitiu apenas o aviso de custo acumulado da criação de 35 ambientes jsdom;
a suíte terminou aprovada. Playwright mostrou aviso de ambiente `NO_COLOR` junto
com `FORCE_COLOR`, sem falha. O servidor preview escutou somente em loopback e
foi encerrado. Nenhum arquivo de artefato gerado foi incluído no Git.

### Regressões e limitações

Não foram encontradas regressões nas funcionalidades exercitadas. Não houve
correção de produto nem teste novo nesta etapa: a validação usou as suítes
existentes e atualizou somente documentação. Os testes com APIs simuladas não
comprovam persistência no PostgreSQL nem integração REST real. A autenticação
real está limitada ao roteiro isolado da etapa 10.4; 429 real, HTTPS de
produção, falha de rede/chunk, dispositivos físicos, leitores de tela e troca
entre contas com dados locais não foram repetidos. Dados de produtividade
continuam no `localStorage` e sem isolamento por usuário.

**Parecer:** a etapa 10.6 está concluída para os cenários automatizados e
evidências explicitamente classificados nesta matriz. O resultado não valida
cenários marcados parcial/não executado, não altera os bloqueadores de segurança
da etapa 10.5 e não atesta prontidão para produção. A etapa 10.7 permanece
pendente.

## Etapa 10.7 — auditoria final e encerramento da revisão técnica

**Data:** 12/12/2026

**Commit de referência da validação:** `4cf3c004d47adcd34c9ee608162d611500f5e4e7`
**Ambiente:** Windows, OpenJDK 21.0.2, Maven Wrapper 3.3.4/Maven 3.10.2,
Node.js 26.14.0, npm 11.21.3, Playwright 1.65.2 e Chromium headless. O
`JAVA_HOME`, `PATH`, `MAVEN_OPTS` e o perfil `test` foram definidos apenas nos
processos desta validação. Maven usou o cache existente em `.m2`; não foi uma
instalação limpa de dependências. A primeira tentativa parou ao não conseguir
abrir um lock do cache; após liberar acesso ao cache existente, a execução final
completou. O PostgreSQL local era 19.0. Antes do Maven,
uma consulta de identidade confirmou banco `nexus_test_db`, loopback e porta
5432; as variáveis de conexão de desenvolvimento estavam ausentes. `nexus_db`
não foi acessado. O frontend foi servido pelo build de produção em
`127.0.0.1:4173`, sem exposição pública; o processo foi encerrado ao fim.

### Consolidação das dez etapas

| Etapa | Objetivo e resultado consolidado | Evidência e limite restante |
| --- | --- | --- |
| 1 — segurança e configuração | Revisão e correções de configuração e segurança da aplicação. | Histórico técnico e [política backend](../nexus-backend/docs/SECURITY.md); riscos operacionais e de publicação continuam abertos. |
| 2 — testes automatizados | Estruturação e expansão das suítes frontend e backend. | Resultado mais recente desta etapa final: 72 backend, 167 Vitest e 34 Playwright; ver abaixo. |
| 3 — persistência e tipagem | Persistência local validada/versionada, compatibilidade legada, recuperação e TypeScript estrito. | Testes atuais exercitam essas garantias; dados locais de produtividade ainda não são isolados por usuário. |
| 4 — arquitetura frontend | Organização por features, stores/adaptadores e composição do Dashboard. | Revisão estática e testes; páginas completas dos domínios e API de produtividade não existem. |
| 5 — Pomodoro | Runtime global baseado em deadline, sincronização entre abas e recuperação. | Vitest e Playwright cobrem ticks, fallback, deduplicação e widget oculto; limitações de storage/coordenação permanecem. |
| 6 — arquitetura backend | Revisão e padronização de módulos, erros, REST, segurança e documentação. | `auth`, `user` e `shared` implementados como monólito modular; integração de produtividade planejada. |
| 7 — performance | Baselines, code splitting e otimizações sustentadas por medições. | Bundle atual conferido nesta etapa; medições são locais, não indicam latência ou fluidez em produção. |
| 8 — acessibilidade | Correções e testes de semântica, teclado, foco, contraste, formulários e mobile. | Seis testes axe cobrem 14 estados sem violações; não há validação física, de leitores de tela ou conformidade WCAG integral. |
| 9 — documentação | Inventário, guias de desenvolvimento/testes/engenharia, roadmap e ADRs. | 27 documentos Markdown versionados e seis ADRs; indicadores agora são consolidados neste documento e no índice técnico. |
| 10 — validação final | Ambiente, backend, frontend, integração real, segurança, funcionalidade e fechamento. | 10.1–10.7 registrados neste relatório. Auditoria/testes aprovados não resolvem automaticamente riscos nem validam produção. |

O registro da etapa 1–9 descreve objetivos e resultados de revisão sem atribuir
métricas retroativas que não foram coletadas. As limitações de cada escopo
continuam listadas nas seções e documentos de origem.

### Execuções completas realizadas nesta etapa

**Backend — `nexus-backend`, `mvnw.cmd -ntp verify`:** executado com Java
21.0.2, Maven Enforcer e perfil `test`; compilação, testes, JaCoCo e
empacotamento passaram. Foram **72 testes aprovados, zero falhas, zero erros e
zero ignorados**. Distribuição: autenticação/segurança HTTP 23; rate limiter 5;
AuthService 11; JWT 4; OpenAPI 3; integração PostgreSQL 7; proteção do banco de
teste 4; contexto da aplicação 1; validação de segurança de produção 7; serviço
de usuário 7. Flyway validou três migrations e checksums, com schema na versão
3 e sem aplicar migration. O log identificou PostgreSQL 19.0 em
`nexus_test_db`. JaCoCo reportou **96,33% linhas (551/572), 94,71% instruções
(2025/2138) e 77,18% branches (115/149)**. O JAR Spring Boot foi gerado em
`nexus-backend/target/nexus-backend-0.0.1-SNAPSHOT.jar`, com 64.852.467 bytes;
manifesto e estrutura `BOOT-INF` foram conferidos, sem iniciar o artefato.

**Frontend — `nexus-frontend`:** ESLint, typecheck da aplicação (incluindo
configurações Node/Vite), typecheck E2E, build de produção, Vitest com cobertura
e Playwright passaram, em sequência. Vitest: **35 arquivos, 167 aprovados, zero
falhas**; rodada comum 61,76 s e rodada de cobertura 67,63 s. Cobertura: **88,55%
linhas, 86,07% statements, 80,84% branches e 84,77% funções**, sem variação
frente à baseline 8.7. Playwright: **34/34**, dois workers, 2,1 minutos, zero
falhas reportadas; os seis testes axe incluídos cobriram 14 estados sem
violações e sem regras desativadas. As APIs foram simuladas nesta suíte; ela não
é integração real com o backend. Não houve retries configurados para a execução
local. Os testes não foram adicionados ao total novamente: 72 + 167 + 34 =
**273 testes automatizados**.

Avisos observados: o Maven informou que a compatibilidade Flyway verificada
formalmente termina no PostgreSQL 18; produziu avisos de resolução de metadados
401 de repositórios auxiliares, configuração explícita de
`AuthenticationProvider`, agente dinâmico do Mockito e compartilhamento de
classes do JDK. Vitest reportou custo acumulado de criação dos ambientes jsdom;
Chromium emitiu aviso de variáveis `NO_COLOR` e `FORCE_COLOR` coexistentes.
Esses avisos não falharam as suítes. A compatibilidade PostgreSQL/Flyway e a
auditoria completa de dependências continuam pendentes; o fato de o build/teste
passar não os elimina.

O build contou 14 assets JavaScript: **733,25 kB total** e aproximadamente
**230,81 kB gzip** (soma dos valores por arquivo informados pelo Vite); CSS:
**55,86 kB / 10,25 kB gzip**. O maior chunk foi **353,60 kB / 109,65 kB gzip**.
O total foi calculado somando os assets emitidos e o gzip por arquivo, sem
transferência HTTP. A baseline da etapa 7.1 registra JavaScript total de 717,95
kB / 220,04 kB gzip estimado e chunk máximo de 663,94 / 202,01 kB. A redução
do maior chunk é comprovada; o total atual é maior que a baseline. Não se
conclui daí melhoria de LCP, INP, TBT ou fluidez. A baseline recente de chunk e
CSS foi mantida. A medição de SQL da etapa 7.5, consolidada em
`PERFORMANCE_BASELINE.md`, demonstrou um comando a menos por login e cadastro
(3→2); não demonstrou redução confiável de latência. O FocusRuntime e a
persistência local preservam as otimizações medidas em 7.3/7.4; não houve novo
benchmark dessas áreas nesta etapa.

### Revisão funcional, arquitetura e acessibilidade consolidadas

A matriz da etapa 10.6 continua sendo a evidência funcional de interface:
estados parciais e não executados permanecem assim classificados. Em especial,
as respostas Playwright são simuladas; autenticação real (setup, login, perfil,
CSRF, cookies, refresh/rotação, restauração, logout e rotas protegidas) é
evidência histórica do roteiro temporário isolado da etapa 10.4, e não suíte
permanente. Não foi necessário repetir esse roteiro nesta etapa.

A arquitetura verificada permanece: backend Spring Boot em monólito modular
(`auth`, `user`, `shared`), PostgreSQL/Flyway para identidade/sessões e contratos
`/api/v1`; frontend React organizado por features, Zustand, Zod, TypeScript
estrito, adaptadores locais, rotas sob demanda, Dashboard responsivo e
`FocusRuntime` independente do widget. Domínios de produtividade não têm API ou
persistência PostgreSQL implementada. Páginas completas são planejadas, não
implementadas.

Os testes automatizados e as inspeções anteriores sustentam correções de
semântica, foco, contraste, labels, feedback e reflow nos cenários cobertos.
Permanecem pendentes NVDA, TalkBack, VoiceOver, dispositivos físicos, zoom real,
teclado virtual e safe areas físicas. Zero violações axe nos estados avaliados
não é certificação nem demonstra conformidade integral com WCAG 2.2 AA.

### Limitações, riscos e decisões ainda abertas

Permanecem os bloqueadores de publicação registrados na
[`política de segurança`](../nexus-backend/docs/SECURITY.md):
setup inicial público sem provisionamento seguro; rotação da credencial
PostgreSQL historicamente exposta não comprovada; e acesso, retenção,
criptografia e cópias de backups sensíveis sem verificação suficiente. A licença
do projeto também segue indefinida, bloqueando distribuição pública até decisão
do proprietário. A conclusão da revisão não reduz essas prioridades.

Outras limitações conhecidas: access JWT pode permanecer válido até expirar
após logout; não há famílias de refresh tokens; coordenação de refresh entre
abas é limitada e uma corrida logout/refresh plausível não foi reproduzida; o
rate limiter é local ao processo; dados de produtividade não são isolados por
usuário; não há suíte E2E permanente com backend real; compatibilidade formal
Flyway/PostgreSQL 19 segue pendente (Flyway informa suporte verificado até
PostgreSQL 18); auditoria completa de dependências permaneceu bloqueada pela
indisponibilidade do registry npm e não houve Maven SCA; a análise estática não
substitui validação operacional. Não há versão oficial do produto, tags ou
releases. Fontes locais licenciadas e verificáveis, ArchUnit, políticas de
cache/offline, observabilidade, recuperação de backup e validação de produção
continuam pendentes conforme [`ROADMAP.md`](ROADMAP.md) e a
[`política de segurança`](../nexus-backend/docs/SECURITY.md).

### Parecer de encerramento

A etapa 10.7 conclui a revisão técnica **dentro do escopo de auditoria e
validação definido**: as verificações completas requeridas nesta etapa
passaram, não foi identificada regressão impeditiva nas suítes e o relatório
consolida evidências, cenários não cobertos e riscos remanescentes. Isso não
significa que o produto esteja completo, que todos os riscos tenham sido
resolvidos, que todos os fluxos tenham sido exercitados, nem que o NEXUS esteja
pronto para produção.

O próximo módulo completo proposto no roadmap é **Anotações**, sujeito à revisão
da ordem e dos requisitos antes de começar. Esta auditoria não define seus
requisitos detalhados nem inicia sua implementação.
