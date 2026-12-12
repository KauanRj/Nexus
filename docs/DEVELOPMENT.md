# Configuração e desenvolvimento local do NEXUS

Este guia é a referência principal para pré-requisitos, variáveis, execução
local e solução de problemas. O [README principal](../README.md) apresenta o
produto; os READMEs do [frontend](../nexus-frontend/README.md) e do
[backend](../nexus-backend/README.md) mantêm referências específicas dos
módulos. Nenhum passo abaixo foi executado contra os bancos durante a etapa 9.3.

## Pré-requisitos e versões

| Ferramenta | Requisito mínimo/compatibilidade | Versão observada no ambiente desta auditoria | Notas |
| --- | --- | --- | --- |
| Git | Necessário para clonar e acompanhar alterações. | Git 2.56.1 nesta sessão. | A versão mínima não é fixada pelo projeto. |
| Java JDK | Java 21, exigido pelo `pom.xml` e Maven Enforcer. | OpenJDK 21.0.2 foi usado em validações backend anteriores; Java não foi encontrado no `PATH` desta sessão. | Configure JDK, não apenas JRE; o Wrapper precisa de `java` e `javac`. |
| Maven | Distribuição Maven 3.10.2 exigida pelo Maven Enforcer e fixada pelo Wrapper. | O arquivo fixa 3.10.2; o comando de versão do Wrapper não concluiu nesta sessão, então não confirmamos runtime disponível. | Não confundir com Maven Wrapper 3.3.4 (`wrapperVersion`). Use `mvnw.cmd` no Windows ou `sh ./mvnw` no Unix, sem exigir bit executável do checkout. |
| Node.js | >=22.12 para instalar/executar a suíte completa com `@axe-core/playwright`. | Node 26.14.0 nesta sessão. | O Vite e outras ferramentas podem aceitar intervalos diferentes; este mínimo atende a dependência de teste mais restritiva. |
| npm | Versão compatível com Node requerido e `package-lock.json` lockfile v3. | npm 11.21.3 nesta sessão. | Não há campo `engines` no `package.json`; use `npm ci` para respeitar o lockfile. |
| PostgreSQL | O projeto não fixa versão mínima do servidor; escolha uma release suportada pela versão Flyway gerenciada pelo Spring Boot. | PostgreSQL 19.0 foi usado em testes anteriores, não consultado nesta etapa. | A compatibilidade Flyway foi verificada até PostgreSQL 18. PG19 passou em testes anteriores, mas está fora da faixa verificada. Prefira uma versão até 18; PG19 não é requisito. |
| Chromium | Necessário aos testes Playwright E2E e axe. | Playwright 1.65.2 e Chromium instalado nesta sessão. | Em um checkout novo, instale com `npx playwright install chromium`; não é necessário para rodar a aplicação. |

Vite 8.4.x, React 19.3.x, TypeScript 6.0.x, Vitest 5.1.x e
`@axe-core/playwright` 4.14.x estão declarados no frontend. Backend usa Spring
Boot 4.2.0, Java 21, Springdoc 3.2.1 e JaCoCo 0.8.16. As versões de uso desta
etapa devem ser confirmadas pelos comandos de versão abaixo; os requisitos são
os definidos nos manifestos e wrappers.

### Verificar as instalações no Windows

Em PowerShell:

```powershell
git --version
java -version
javac -version
node --version
npm --version
npx playwright --version
```

O comando Playwright verifica o pacote instalado. Para consultar se o navegador
Chromium já está disponível, use `npx playwright install --list`; para instalá-lo
se estiver ausente, veja a seção de testes. Não é necessário instalar Docker.

## Clonar e conhecer o repositório

```powershell
$repoUrl = Read-Host 'URL do repositório'
git clone $repoUrl Nexus
Set-Location Nexus
```

Diretórios principais:

```text
docs/             guias, auditorias e baselines transversais
nexus-frontend/   aplicação React/Vite, módulos por feature e E2E
nexus-backend/    aplicação Spring Boot, migrations Flyway e testes
```

Execute comandos frontend dentro de `nexus-frontend` e comandos backend dentro
de `nexus-backend`. `node_modules/`, `dist/`, `coverage/`, `playwright-report/`,
`test-results/`, `target/`, `.env`, `.env.local` e propriedades locais são
ignorados pelo Git. O `.env.example` do backend é versionado intencionalmente e
contém placeholders; não o substitua por credenciais reais.

## Variáveis de ambiente

Os nomes abaixo foram conferidos em `application*.properties`, código, scripts,
manifestos e Wrapper. Maiúsculas/minúsculas importam conforme o ambiente.

### Aplicação Spring

| Variável | Obrigatória e ambiente | Formato / valor padrão seguro |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | Sim para iniciar a aplicação local/produção; testes de integração ativam `test` por anotação. | `dev` local, `prod` para configuração produtiva. Não defina `test` globalmente para iniciar a aplicação. |
| `NEXUS_DB_URL` | `dev`: opcional; `prod`: obrigatória. Não use para os testes PostgreSQL. | JDBC `jdbc:postgresql://host:5432/nexus_db`; em dev esse é o padrão local. |
| `NEXUS_DB_USERNAME` | Obrigatória em `dev` e `prod`. | Nome do role local/prod; não há valor padrão. |
| `NEXUS_DB_PASSWORD` | Obrigatória em `dev` e `prod`. | Senha do role; não há valor padrão. |
| `NEXUS_JWT_SECRET` | Obrigatória em `dev` e `prod`. | Base64 representando pelo menos 32 bytes aleatórios para HS256; não há valor padrão. |
| `NEXUS_CORS_ALLOWED_ORIGINS` | `dev`: opcional; `prod`: obrigatória. | Uma ou mais origens exatas separadas por vírgula. Dev usa `http://localhost:5173`; prod exige origens HTTPS sem wildcard. |
| `NEXUS_OPENAPI_ENABLED` | Opcional em `dev`; não habilita documentação em `prod`. | Booleano. Base default `false`, dev default `true`; produção força OpenAPI/Swagger desligados. |
| `NEXUS_TEST_DB_URL` | Opcional nas integrações; só para perfil `test`. | JDBC; default `jdbc:postgresql://localhost:5432/nexus_test_db`. O initializer valida o nome efetivo e interrompe a inicialização se não for exatamente `nexus_test_db`. |
| `NEXUS_TEST_DB_USERNAME` | Obrigatória para executar integrações PostgreSQL; somente teste. | Role dedicado ao banco de teste; sem default. Sem usuário ou senha, a extensão de integração desabilita esses testes. |
| `NEXUS_TEST_DB_PASSWORD` | Obrigatória para executar integrações PostgreSQL; somente teste. | Senha do role de teste; sem default. |
| `NEXUS_TEST_JWT_SECRET` | Opcional; somente teste. | Base64 para assinatura em testes; existe fallback determinístico exclusivo de `application-test.properties`. Nunca reutilize em dev/prod. |

`NEXUS_TEST_DB_URL` é opcional porque o arquivo de perfil já aponta para
`nexus_test_db`; `NEXUS_TEST_DB_USERNAME` e `NEXUS_TEST_DB_PASSWORD` são
necessárias para habilitar as integrações. Mesmo sem URL fornecida, o
`TestDatabaseSafetyInitializer` valida a URL efetiva antes de iniciar o
contexto e antes de Flyway. Não substitua nem contorne essa proteção.

### Frontend, testes e ferramentas

| Variável | Obrigatória e ambiente | Formato / valor padrão seguro |
| --- | --- | --- |
| `VITE_API_URL` | Opcional no frontend. | Origem da API, por exemplo `http://localhost:8080`; valor padrão no cliente. Só valores públicos podem usar prefixo `VITE_`. |
| `PLAYWRIGHT_BASE_URL` | Opcional para E2E. | URL de um servidor Vite já iniciado. Sem ela, `npm run test:e2e` inicia e encerra servidor isolado em `http://127.0.0.1:4173`. |
| `CI` | Opcional, definido pelo ambiente CI. | Se presente, Playwright proíbe `test.only`, tenta uma vez novamente e não reutiliza servidor existente. |
| `JAVA_HOME` | Necessária para o Wrapper se Java não estiver corretamente no `PATH`; recomendada no IntelliJ. | Caminho para a raiz do JDK 21, a pasta que contém `bin`, não para o executável `java`. |
| `MAVEN_USER_HOME` | Opcional. | Diretório gravável para cache e distribuições do Wrapper; padrão é `~/.m2` (no Windows, sob o perfil do usuário). |
| `MVNW_REPOURL` | Opcional/avançada. | Espelho base para baixar a distribuição Maven, quando a rede da organização exige mirror. Deixe sem definir no uso normal. |

### Propriedades, não variáveis dedicadas

As expirações e comportamento dos cookies vêm de propriedades/código, não de
variáveis de ambiente específicas no projeto:

- `nexus.jwt.access-expiration=900000`: access token de 15 minutos.
- Refresh token e cookie têm validade de 30 dias.
- `nexus.security.cookie-secure=false` em dev/test; `true` em prod. O validador
  rejeita `false` com perfil `prod`.
- `nexus.security.cors.allowed-origins` recebe a configuração CORS acima.
- `spring.flyway.enabled=true`; Flyway controla as migrations e
  `spring.jpa.hibernate.ddl-auto=none` impede Hibernate de alterar o schema.

### Arquivos `.env` e propriedades Spring

`nexus-backend/.env.example` é só um modelo de referência para variáveis de
desenvolvimento. **Spring Boot não carrega `.env` automaticamente** no projeto.
Configure os valores na Run Configuration do IntelliJ ou no ambiente do
processo PowerShell.

Vite carrega arquivos `.env` no frontend segundo seu modo; use, por exemplo,
`nexus-frontend/.env.local` para `VITE_API_URL`. Arquivos locais são ignorados
pelo Git. Todo valor `VITE_*` pode ser lido no navegador depois do build: jamais
coloque senha, JWT secret, refresh token ou credenciais nesses arquivos.

Para uso efêmero em uma sessão PowerShell, as variáveis são definidas como
`$env:NOME = 'valor'`. Elas não passam automaticamente a uma instância do
IntelliJ já aberta; configure-as na Run Configuration se iniciar a aplicação
por lá. Variáveis do processo encerram com a sessão/processo.

### Gerar o segredo JWT de desenvolvimento

O backend decodifica o segredo como Base64 e exige chave HMAC de pelo menos 256
bits. Gere 32 bytes aleatórios localmente e configure a saída como
`NEXUS_JWT_SECRET` apenas no perfil dev local:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$jwtSecret = [Convert]::ToBase64String($bytes)
$rng.Dispose()
$jwtSecret
```

Copie o valor diretamente para o ambiente local do IntelliJ ou defina-o no
processo que iniciará o backend. Não o coloque no README, `.env.example`, Git,
ticket, screenshot ou log. Use segredos distintos em cada ambiente. O segredo
de teste, se definido, também deve ser exclusivo de teste; o fallback existente
não é adequado para qualquer ambiente real.

## PostgreSQL local e migrations

### Dois bancos distintos

- `nexus_db`: desenvolvimento local do backend.
- `nexus_test_db`: exclusivamente integrações automatizadas PostgreSQL.

Não use `nexus_db` nos testes nem configure o perfil `test` para apontar a ele.
Os testes PostgreSQL limpam registros de refresh tokens e criam dados de teste;
trate `nexus_test_db` como banco descartável sem dados pessoais. A proteção valida
o nome efetivo do banco antes de migrations e inicialização do contexto.

### Criar roles e bancos (instruções; não executadas nesta etapa)

Crie cada role e banco localmente pelo pgAdmin ou em `psql` conectado ao banco
administrativo `postgres`. Use roles separados e sem privilégios `SUPERUSER` ou
`CREATEDB`; o administrador cria os bancos e os roles da aplicação recebem
conexão e permissões de schema necessárias ao Flyway. Em `psql`, um fluxo
ilustrativo é:

```sql
CREATE ROLE nexus_dev LOGIN;
\password nexus_dev
CREATE DATABASE nexus_db;
GRANT CONNECT ON DATABASE nexus_db TO nexus_dev;
\connect nexus_db
GRANT USAGE, CREATE ON SCHEMA public TO nexus_dev;

\connect postgres
CREATE ROLE nexus_test LOGIN;
\password nexus_test
CREATE DATABASE nexus_test_db;
GRANT CONNECT ON DATABASE nexus_test_db TO nexus_test;
\connect nexus_test_db
GRANT USAGE, CREATE ON SCHEMA public TO nexus_test;
```

O cliente solicita as senhas em modo interativo; não inclua senhas nos comandos.
Se a política local do PostgreSQL usar outro nome de schema ou configuração de
permissões, conceda somente os privilégios equivalentes necessários para o
Flyway criar/atualizar as tabelas e para a aplicação executar suas operações.
Não conceda privilégios administrativos à aplicação.

Configure as credenciais dos dois roles separadamente. Em dev, use `NEXUS_DB_*`
e URL terminada em `/nexus_db`; nas integrações, use `NEXUS_TEST_DB_USERNAME`,
`NEXUS_TEST_DB_PASSWORD` e opcionalmente `NEXUS_TEST_DB_URL` terminada em
`/nexus_test_db`. Não copie credenciais de um perfil para o outro.

Uma verificação somente de leitura, para o desenvolvedor executar manualmente,
é consultar `current_database()` com o role correto antes de usar o banco.
Nenhuma conexão ou consulta foi executada nesta etapa.

Flyway é a única autoridade do schema (`ddl-auto=none`). Na primeira inicialização
dev ele aplica as migrations em `nexus_db`; os testes de integração aplicam as
mesmas migrations em `nexus_test_db`. As migrations versionadas não devem ser
editadas após aplicação: novas mudanças usam migrations incrementais.

## Backend: configuração e execução

### Java e Wrapper no Windows

Configure o `JAVA_HOME` para a raiz do JDK 21 e inclua `%JAVA_HOME%\bin` no
`PATH`. Para uma sessão PowerShell temporária:

```powershell
$env:JAVA_HOME = Read-Host 'Caminho da raiz do JDK 21'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
javac -version
```

No IntelliJ, use Java 21 como Project SDK, Maven Runner JRE e JDK do Maven
importer. O Enforcer rejeita Java ou Maven fora das versões fixadas.

### Iniciar perfil dev

1. Crie/configure somente o banco local `nexus_db` e role de desenvolvimento.
2. No IntelliJ, abra `nexus-backend`; crie Run Configuration Spring Boot para
   `com.nexus_backend.NexusBackendApplication`, módulo `nexus-backend`, profile
   `dev`; defina `NEXUS_DB_USERNAME`, `NEXUS_DB_PASSWORD`, `NEXUS_JWT_SECRET` e,
   se necessário, `NEXUS_DB_URL`/`NEXUS_CORS_ALLOWED_ORIGINS`.
3. Inicie a configuração. Flyway pode criar/atualizar o schema em `nexus_db`.

Alternativa no PowerShell, após configurar as variáveis do processo:

```powershell
Set-Location nexus-backend
$env:SPRING_PROFILES_ACTIVE = 'dev'
.\mvnw.cmd -ntp spring-boot:run
```

Este comando inicia a aplicação e conecta ao banco dev; ele não foi executado
nesta auditoria. Porta padrão da API: `8080`. Em dev, Swagger UI fica em
`http://localhost:8080/swagger-ui.html` e OpenAPI em
`http://localhost:8080/v3/api-docs`, salvo desativação por
`NEXUS_OPENAPI_ENABLED=false`. Para um sinal HTTP simples, um cliente pode
consultar `GET /api/v1/auth/csrf` (200); não há actuator/health endpoint
documentado. Contratos estão em [API.md](../nexus-backend/docs/API.md).

Para gerar o JAR sem executar a aplicação ou os testes:

```powershell
Set-Location nexus-backend
.\mvnw.cmd -ntp -DskipTests package
```

O artefato fica em `nexus-backend/target/nexus-backend-0.0.1-SNAPSHOT.jar`.
Este comando é uma instrução de build e não foi executado na etapa documental.

### Testes backend

Unitários e HTTP podem ser executados sem conexão PostgreSQL:

```powershell
Set-Location nexus-backend
.\mvnw.cmd -ntp test
```

Os testes de integração são habilitados quando `NEXUS_TEST_DB_USERNAME` e
`NEXUS_TEST_DB_PASSWORD` estão configuradas. A URL `NEXUS_TEST_DB_URL` é
opcional; se omitida, a configuração usa `localhost:5432/nexus_test_db`. Para
uma suíte completa com Flyway, integração PostgreSQL, cobertura e empacotamento:

```powershell
.\mvnw.cmd -ntp verify
```

Antes de rodar, confirme que o banco existe e que a URL efetiva termina em
`nexus_test_db`. O initializer aborta antes de migrations se o nome for outro.
Nunca use `NEXUS_DB_URL` para os testes. Relatórios ficam em
`target/surefire-reports/` e `target/site/jacoco/`.

## Primeiro acesso local

O backend implementa uma conta única. O endpoint `POST /api/v1/users/setup`
aceita cadastro somente enquanto não houver conta; o request contém nome, email
e senha conforme os limites em [API.md](../nexus-backend/docs/API.md). Ele exige
CSRF: primeiro obtenha `GET /api/v1/auth/csrf`, preserve o cookie CSRF na mesma
sessão HTTP e envie o token no header indicado na resposta. O endpoint responde
`201`; uma segunda tentativa responde conflito. Após cadastro, use o email e
senha definidos para entrar pelo frontend.

Não há formulário de cadastro inicial no frontend: use um cliente HTTP local
que mantenha os cookies, ou o Swagger de desenvolvimento respeitando CSRF.
Execute este provisionamento somente contra seu banco local `nexus_db` isolado.

> **Bloqueador de publicação:** setup inicial é público, limitado pela regra de
> conta única, mas ainda não tem rate limit próprio nem segredo de bootstrap de
> uso único. A primeira solicitação válida pode reivindicar a conta. Não exponha
> o backend à internet nem a uma rede pública antes de implementar e validar
> provisionamento seguro. Consulte [SECURITY.md](../nexus-backend/docs/SECURITY.md).

## Frontend: instalação e execução

Em outro PowerShell:

```powershell
Set-Location nexus-frontend
npm ci
$env:VITE_API_URL = 'http://localhost:8080' # opcional; esse é o default
npm run dev
```

Vite usa `http://localhost:5173` por padrão (porta 5173). Se estiver ocupada,
ele pode escolher outra; ajuste `NEXUS_CORS_ALLOWED_ORIGINS` para a origem exata
apresentada pelo Vite e reinicie o backend. `VITE_API_URL` deve apontar para a
origem backend, e cookies/CSRF exigem CORS com credenciais. Em dev, `Secure=false`
permite o cookie local HTTP; produção exige HTTPS e `Secure=true`.

O frontend usa a API atual para autenticação/perfil. Tarefas, hábitos, agenda,
anotações, projetos e foco continuam persistidos em `localStorage` por Zustand;
não são armazenados no PostgreSQL nem isolados por conta neste momento.

Build e preview locais:

```powershell
npm run build
npm run preview
```

`preview` serve o build, por padrão em `http://localhost:4173`. Não é o servidor
de desenvolvimento nem substitui o backend.

Verificações frontend e E2E, executadas dentro de `nexus-frontend`:

```powershell
npm run typecheck
npm run lint
npm test
npm run test:coverage
npm run test:e2e:typecheck
npm run test:e2e
```

Os testes E2E atuais simulam as respostas HTTP de autenticação e não são testes
de integração com o backend. O comando E2E sobe seu próprio Vite quando
`PLAYWRIGHT_BASE_URL` não está definida; instale o Chromium com
`npx playwright install chromium` caso o navegador necessário esteja ausente.
O relatório HTML fica em `playwright-report/` e os resultados/screenshots de
falha em `test-results/`.

## Perfis e comportamento

| Ambiente | Banco | Cookies e CORS | OpenAPI / comportamento |
| --- | --- | --- | --- |
| Desenvolvimento (`dev`) | `nexus_db`; URL default local. | Cookie refresh `HttpOnly`, `SameSite=Lax`, `Secure=false`; CORS default `http://localhost:5173`, configurável. | Swagger ativo por padrão. Flyway roda ao iniciar; logs não exibem SQL detalhado. Uso local somente. |
| Testes (`test`) | Exclusivamente `nexus_test_db`; URL default local; username/password obrigatórios para executar integração. | Cookie `Secure=false`; CORS de teste local. | Flyway obrigatório. Guard valida URL efetiva antes da inicialização. Integração é pulada quando credenciais não estão presentes. |
| Produção (`prod`) | URL e credenciais externas obrigatórias. | Cookie `Secure=true`; CORS exige origem HTTPS exata, não vazia e sem wildcard. | Swagger/OpenAPI desativados; SQL detalhado desativado. O profile foi configurado, mas a infraestrutura de produção não foi validada. O bloqueador de setup inicial continua. |

Refresh cookie é limitado a `/api/v1/auth`, HttpOnly e SameSite=Lax; access JWT
dura 15 minutos e refresh 30 dias. `nexus_test_db` nunca deve guardar dados
importantes; `nexus_db` não deve ser usado em testes.

## Solução de problemas

### Java incorreto ou `JAVA_HOME` inválido

Use `java -version`, `javac -version` e `.\mvnw.cmd -version`. Se apontar
para Java diferente de 21, configure `JAVA_HOME` para a raiz do JDK e reabra o
terminal/IntelliJ. Não aponte para `bin` ou para `java.exe`.

### Maven Wrapper ou `.m2`

O Wrapper baixa Maven 3.10.2 na primeira execução e usa cache em `~/.m2` (em
Windows, sob o perfil do usuário). Se houver erro de escrita, confirme que o
usuário atual pode gravar no diretório; opcionalmente configure
`MAVEN_USER_HOME` para um diretório local gravável. Não é necessário executar o
terminal como administrador nem apagar todo o cache. Em rede corporativa, use
`MVNW_REPOURL` somente se houver mirror Maven aprovado.

### JWT secret ausente ou inválido

Confira que `NEXUS_JWT_SECRET` existe no ambiente do processo que realmente
inicia a aplicação, está em Base64 e decodifica para pelo menos 32 bytes. Gere
um valor novo por ambiente; não reutilize o fallback de testes nem coloque o
valor em variável `VITE_*`.

### PostgreSQL indisponível ou credenciais incorretas

Confirme serviço local, host, porta 5432, nome do banco e role dedicado. Uma
falha de conexão não se resolve alterando migrations. Dev deve usar
`nexus_db`; integração, `nexus_test_db`. Se a execução de integração abortar
por nome de banco, não contorne o guard: corrija `NEXUS_TEST_DB_URL` para
terminar em `/nexus_test_db` e mantenha as credenciais de teste separadas.

### Aviso de compatibilidade PostgreSQL 19 / Flyway

O aviso significa que PostgreSQL 19 ainda está além da versão oficialmente
verificada pelo Flyway atual (até 18), mesmo que os testes locais anteriores
tenham passado. Não o suprima como se fosse compatibilidade certificada; use
uma versão coberta ou aguarde suporte validado.

### HTTP 401, 403 ou 429

- `401`: confirme credenciais, sessão/expiração e que o backend está ativo.
- `403`: chamadas mutáveis precisam do cookie CSRF e do header recebido em
  `GET /api/v1/auth/csrf`; confirme também a origem CORS exata e os cookies.
- `429`: limite temporário por IP; aguarde o `Retry-After`. Não repita login ou
  refresh em loop nem desative filtros de segurança.

### CORS ou cookie no frontend local

Verifique a origem exata de Vite em `NEXUS_CORS_ALLOWED_ORIGINS`, inclusive
porta e esquema. Não use wildcard com credenciais. Em desenvolvimento use HTTP
local e perfil `dev`; em produção `Secure=true`, HTTPS e origens HTTPS exatas
são obrigatórios. `SameSite=Lax` pressupõe frontend e API no mesmo site.

### PowerShell bloqueia `npm.ps1`

Se a Execution Policy impedir o shim `npm`, use `npm.cmd ci`, `npm.cmd run dev`
ou `npm.cmd run test:e2e`. Não altere permanentemente a política do Windows
para contornar o shim.

### Porta já ocupada ou Vite remanescente

API usa 8080, Vite dev 5173, preview/E2E 4173 e PostgreSQL 5432. Identifique
qual processo seu está usando a porta antes de encerrá-lo; não finalize processos
desconhecidos. Vite dev pode selecionar porta seguinte, exigindo atualização
de CORS. O E2E gerencia seu servidor 4173 e o encerra; caso use
`PLAYWRIGHT_BASE_URL`, você é responsável pelo servidor externo. Não mate um
Vite que pertence a outra sessão.

### Chromium ausente

No diretório `nexus-frontend`, verifique `npx playwright install --list` e
instale somente o navegador usado pela suíte com `npx playwright install
chromium`. Isso baixa browser de teste; não é necessário para `npm run dev`.

## Fluxo diário resumido

1. Na branch de trabalho, verifique `git status --short` e atualize com
   `git pull --ff-only` quando houver upstream configurado.
2. Instale dependências apenas ao mudar o lockfile ou preparar checkout limpo:
   `npm ci` no frontend; Maven Wrapper resolve a distribuição/dependências.
3. Inicie PostgreSQL local, backend `dev` e frontend em terminais separados.
4. Faça a alteração e execute verificações pertinentes; para mudanças amplas,
   use os comandos frontend e `mvnw verify` documentados nos READMEs.
5. Revise `git diff --check`, `git status --short` e `git diff` antes de criar
   commits. Não versionar `.env`, credenciais, relatórios ou dados de usuário.
6. Envie alterações remotas somente quando explicitamente desejado; este guia
   não faz push automaticamente.

## Sistemas Unix-like

Os scripts npm e Node do projeto são multiplataforma. O repositório contém
`nexus-backend/mvnw`, mas está versionado sem bit executável; em Linux/macOS use
`sh ./mvnw -ntp verify` (em vez de presumir `./mvnw` executável). Esses sistemas
não foram usados para validar os passos desta etapa. No Windows, prefira as
instruções PowerShell acima.

## Fontes de verdade relacionadas

- Visão e funcionalidades do produto: [README principal](../README.md).
- Snapshot técnico e indicadores: [PROJECT_STATUS.md](PROJECT_STATUS.md).
- Direção planejada e limites do escopo: [ROADMAP.md](ROADMAP.md).
- Fluxo de contribuição e commits: [CONTRIBUTING.md](../CONTRIBUTING.md).
- Visão arquitetural conjunta: [ARCHITECTURE.md](ARCHITECTURE.md).
- Estratégia de testes e comandos: [TESTING.md](TESTING.md).
- Padrões de desenvolvimento: [ENGINEERING_STANDARDS.md](ENGINEERING_STANDARDS.md).
- Contratos/status/CSRF: [API.md](../nexus-backend/docs/API.md).
- Política de sessão e riscos: [SECURITY.md](../nexus-backend/docs/SECURITY.md).
- Arquitetura backend: [ARCHITECTURE.md](../nexus-backend/docs/ARCHITECTURE.md).
- Arquitetura frontend: [frontend-modules.md](../nexus-frontend/docs/architecture/frontend-modules.md).
- Testes E2E e isolamento de mocks: [README E2E](../nexus-frontend/e2e/README.md).
- Baselines de [performance](PERFORMANCE_BASELINE.md) e [acessibilidade](ACCESSIBILITY_BASELINE.md).
