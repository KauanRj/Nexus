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
