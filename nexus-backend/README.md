# NEXUS Backend

Backend Spring Boot com PostgreSQL local, Spring Security, JWT e migrations Flyway.
O projeto usa Java 21 e pode ser executado pelo IntelliJ no Windows, sem Docker.

Consulte primeiro o [README principal](../README.md) para a visão geral e o
início rápido. O [guia de desenvolvimento](../docs/DEVELOPMENT.md) é a fonte
principal para pré-requisitos, variáveis e configuração local; este documento
mantém referências e comandos específicos do backend.

A visão arquitetural conjunta está em
[docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md); este módulo mantém as
convenções internas detalhadas em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Consulte também [docs/SECURITY.md](docs/SECURITY.md) para a política de
autenticação, revogação de sessões, CORS, CSRF e rate limiting.
O parecer, métricas, limitações e comparação com a auditoria 6.1 estão em
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#validacao-arquitetural-final-etapa-67).

## Configuração local

1. Instale um JDK 21 e PostgreSQL e abra `nexus-backend` no IntelliJ.
2. Crie localmente o banco `nexus_db` (não é necessário alterar as migrations).
3. Abra **Run > Edit Configurations...**, crie uma configuração **Spring Boot** para
   `com.nexus_backend.NexusBackendApplication` e selecione o módulo `nexus-backend`.
4. Em **Active profiles**, informe `dev`. O perfil deve ser explícito para evitar
   que um ambiente sem configuração inicie silenciosamente com opções locais.
5. Em **Environment variables**, configure as variáveis indicadas em
   [`.env.example`](.env.example). Esse arquivo é apenas um modelo de referência;
   o Spring Boot não o carrega automaticamente. Não coloque valores reais nele.
6. Inicie a configuração pelo IntelliJ. O Flyway aplicará as migrations existentes
   na inicialização, como já ocorria antes da separação de perfis.

### Java 21, PowerShell e IntelliJ

O projeto exige JDK 21 e a distribuição Maven 3.10.2, iniciada pelo Maven
Wrapper (wrapperVersion 3.3.4). Configure `JAVA_HOME` para a raiz do JDK (a
pasta que contém `bin`) e inclua `%JAVA_HOME%\bin` no `PATH` do usuário.
No PowerShell, a configuração temporária para a janela atual é:

```powershell
$env:JAVA_HOME = 'C:\caminho\para\jdk-21'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
javac -version
.\mvnw.cmd -version
```

No IntelliJ, defina **Project SDK** como JDK 21, **Maven > Runner > JRE** como
**Project SDK** e o JDK do Maven importer também como **Project SDK**. Depois de
alterar variáveis de ambiente do Windows, abra um terminal novo.

O Maven Enforcer interrompe o build se o processo usar Java diferente de 21 ou
Maven diferente da versão fixada pelo Wrapper. O `mvnw.cmd` também foi ajustado
para resolver o diretório `.m2` normal do Windows sem tratar a ausência de um
link simbólico como erro.

`NEXUS_DB_URL` tem um valor local padrão para PostgreSQL em `localhost:5432`.
Configure o usuário em `NEXUS_DB_USERNAME` e a senha local em
`NEXUS_DB_PASSWORD`. `NEXUS_JWT_SECRET` é obrigatório e deve ser uma chave em
Base64 que represente pelo menos 32 bytes aleatórios, compatível com HS256.

Para gerar uma chave no PowerShell sem instalar ferramentas adicionais:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Guarde o resultado somente na configuração de ambiente do IntelliJ ou em um
gerenciador de segredos. Não o registre no repositório nem em logs.

As origens CORS aceitam uma lista separada por vírgulas. Em desenvolvimento, o
padrão é `http://localhost:5173`; ajuste `NEXUS_CORS_ALLOWED_ORIGINS` se o frontend
local usar outra origem.

## Perfil de produção

> **Não exponha o backend publicamente ainda.** O endpoint de configuração
> inicial permanece público e não possui segredo de bootstrap nem rate limit
> próprio; controle o provisionamento inicial em ambiente isolado. Veja a
> [política de segurança](docs/SECURITY.md#protecao-contra-excesso-de-tentativas).

Ative explicitamente `prod` com `SPRING_PROFILES_ACTIVE=prod` e configure
`NEXUS_DB_URL`, `NEXUS_DB_USERNAME`, `NEXUS_DB_PASSWORD`, `NEXUS_JWT_SECRET` e
`NEXUS_CORS_ALLOWED_ORIGINS` no ambiente de execução. Não use valores locais de
desenvolvimento em produção.

O perfil de produção define o cookie de refresh como `Secure`, desliga a exibição
de SQL e mantém os logs de Spring Security em `INFO`. A aplicação falha ao iniciar
se `nexus.security.cookie-secure` for sobrescrito como `false` no perfil `prod`.
Sirva a API por HTTPS para que o navegador envie o cookie seguro.

## Compilação

No terminal do IntelliJ ou no PowerShell, execute `.\mvnw.cmd -DskipTests compile`.
Isso compila o backend sem iniciar a aplicação ou conectar ao PostgreSQL.

## Testes automatizados

O guia central [docs/TESTING.md](../docs/TESTING.md) é a referência principal
para categorias, comandos específicos, relatórios, cobertura e limitações.

Execute a suíte completa com `.\mvnw.cmd test` no PowerShell a partir de
`nexus-backend`. Os testes unitários e de camada HTTP usam mocks e não conectam
ao PostgreSQL. Os testes de integração de persistência usam o perfil `test`,
Flyway e PostgreSQL local exclusivamente quando username e password de teste
estão configurados. A URL tem fallback para `nexus_test_db`:

- `NEXUS_TEST_DB_URL` — URL JDBC opcional; quando definida, o banco final deve
  ser `nexus_test_db`.
- `NEXUS_TEST_DB_USERNAME` — usuário do banco de testes.
- `NEXUS_TEST_DB_PASSWORD` — senha do banco de testes.

Antes de iniciar o contexto do Spring, `TestDatabaseSafetyInitializer` valida a
URL e interrompe migrations e testes se o banco não for exatamente
`nexus_test_db`; ele também exige Flyway habilitado e credenciais presentes.
Não use `NEXUS_DB_URL` para a suíte de integração. Os relatórios Surefire são
gerados em `target/surefire-reports/`.

O relatório de cobertura é gerado por `.\mvnw.cmd verify` em
`target/site/jacoco/` (HTML por pacote, XML e CSV). `.\mvnw.cmd test` gera os
dados do agente em `target/jacoco.exec`; se desejar somente o relatório depois,
execute `.\mvnw.cmd jacoco:report`. Todos esses arquivos ficam sob `target/`,
já ignorado pelo Git.

## Contrato de erros REST

Erros retornados pela API usam `application/problem+json` (Problem Details) e
incluem `type`, `title`, `status`, `detail` e `instance`. Para compatibilidade
com o cliente atual, também incluem `success: false` e `message`. O campo `code`
é estável para tratamento programático; erros de validação incluem
`fieldErrors`, um objeto de nomes de campos para listas de mensagens em
português. Respostas de autenticação inválida no refresh continuam sendo `401`
sem corpo e removem o cookie de refresh, como no contrato existente.

Códigos atualmente definidos: `AUTHENTICATION_FAILED`,
`AUTHENTICATION_REQUIRED`, `ACCESS_DENIED`, `REFRESH_TOKEN_INVALID`,
`INITIAL_SETUP_COMPLETED`, `EMAIL_ALREADY_IN_USE`, `RESOURCE_NOT_FOUND`,
`ACCOUNT_DISABLED`, `VALIDATION_ERROR`, `MALFORMED_JSON`, `CONTENT_INVALID`,
`DATA_CONFLICT`, `NOTE_STATE_CONFLICT`, `PRECONDITION_REQUIRED`,
`PRECONDITION_FAILED`, `RATE_LIMITED` e `INTERNAL_ERROR`. Erros inesperados usam mensagem genérica e
não incluem stack trace, SQL ou detalhes internos.

Os contratos dos endpoints atuais, campos, respostas, status e convenções para
futuras APIs estão documentados em `docs/API.md`. Em `dev`, OpenAPI e Swagger UI
ficam disponíveis por padrão; em `prod`, permanecem desativados e suas rotas
não são liberadas anonimamente. A dependência `springdoc-openapi` utiliza a
linha estável compatível com Spring Boot 4.2.

O Surefire carrega Mockito como agente explícito, evitando a autoanexação
dinâmica e os avisos correspondentes no JDK. O banco local disponível nesta
máquina é PostgreSQL 19; os testes de integração o executam somente em
`nexus_test_db`. A versão do Flyway gerenciada pelo Spring Boot foi verificada
até PostgreSQL 18. PostgreSQL 19 executa os testes atuais, mas está acima da
versão oficialmente verificada; o aviso permanece visível e não é suprimido.

Os contratos REST do módulo de Anotações (AN.5), incluindo paginação, filtros,
validação do documento, `ETag`/`If-Match` e erros ProblemDetail, estão em
[`docs/modules/notes/API_CONTRACT.md`](../docs/modules/notes/API_CONTRACT.md).
