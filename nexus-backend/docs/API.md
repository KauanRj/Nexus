# Contratos REST atuais do NEXUS

Este documento é a fonte de verdade para rotas, DTOs, status e erros da API. A
arquitetura geral e o fluxo entre frontend e backend estão em
[docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md).

Versão atual: `/api/v1`. JSON usa nomes `camelCase`; os nomes em português
dos campos existentes são mantidos por compatibilidade. Respostas com corpo
usam `application/json`, salvo erros, que usam `application/problem+json`.

## Convenções

- Identificadores de usuário são UUIDs serializados como strings.
- `criadoEm` e `atualizadoEm` são `LocalDateTime`, serializados em ISO-8601
  sem offset. Esse formato permanece por compatibilidade; novos contratos
  devem preferir timestamps ISO-8601 com offset explícito/UTC.
- `expiresIn` representa segundos.
- Não há endpoints de coleção paginada atualmente. Para futuras listas,
  adotar `page` baseado em zero, `size` com limite máximo, filtros por query
  params e `sort=campo,asc|desc`; documentar valores padrão e limites em cada
  operação. Não introduzir paginação em respostas atuais.
- O backend não expõe entidades JPA. Respostas de usuário usam `UsuarioResponse`.

## Autenticação

| Método e rota | Acesso | Entrada | Sucesso | Erros principais |
|---|---|---|---|---|
| `GET /api/v1/auth/csrf` | Público | Sem corpo | `200` `{ "token": "…", "headerName": "X-CSRF-TOKEN" }` e cookie `XSRF-TOKEN` | — |
| `POST /api/v1/auth/login` | Público + CSRF | `LoginRequest` | `200` `TokenResponse` e cookie HttpOnly `nexus_refresh` | `400` validação/JSON; `401` credenciais inválidas; `429` limite por IP |
| `POST /api/v1/auth/refresh` | Cookie + CSRF | Cookie `nexus_refresh`, sem corpo | `200` `TokenResponse` e cookie rotacionado | `401` sem corpo e cookie removido quando ausente/inválido; `429` limite por IP |
| `POST /api/v1/auth/logout` | Público + CSRF | Cookie opcional `nexus_refresh`, sem corpo | `204` sem corpo; revoga quando encontrado e remove o cookie | `403` CSRF/autorização |

`LoginRequest` requer `email` válido (máximo 255 caracteres) e `senha` não
vazia (máximo 72). Exemplo:

```json
{"email":"usuario@example.test","senha":"senha-de-exemplo"}
```

`TokenResponse` contém `accessToken`, `tokenType` (`Bearer`) e `expiresIn`.
O refresh token não é retornado no JSON.

## Usuário e perfil

| Método e rota | Acesso | Entrada | Sucesso | Erros principais |
|---|---|---|---|---|
| `POST /api/v1/users/setup` | Público + CSRF | `UsuarioCadastroRequest` | `201` `UsuarioResponse` | `400` validação/JSON; `409` setup já realizado ou conflito de email |
| `GET /api/v1/users/me` | JWT Bearer | Sem corpo | `200` `UsuarioResponse` | `401` ProblemDetail para JWT inválido/expirado ou autenticação ausente; `403`; `404` |
| `PUT /api/v1/users/me` | JWT Bearer + CSRF | `UsuarioAtualizacaoRequest` | `200` `UsuarioResponse` | `400`, `401`, `403`, `404`, `409` |
| `DELETE /api/v1/users/me` | JWT Bearer + CSRF | Sem corpo | `204` sem corpo; desativação lógica | `401`, `403`, `404` |

Cadastro requer `nome` (1–120 caracteres), `email` válido (até 180) e `senha`
de 8–72 caracteres. Atualização requer `nome` e `email` com os mesmos limites;
`fotoPerfil` é opcional/nulo e aceita até 500 caracteres. `UsuarioResponse`
contém `id`, `nome`, `email`, `fotoPerfil`, `ativo`, `criadoEm` e `atualizadoEm`;
não inclui senha nem refresh token.

## Erros

Erros padronizados usam Problem Details: `type`, `title`, `status`, `detail` e
`instance`, com extensões `success: false`, `code`, `message` e `fieldErrors`.
`fieldErrors` associa o nome do campo a uma lista de mensagens em português.
O campo `message` permanece para compatibilidade com o cliente web atual.

Códigos estáveis: `AUTHENTICATION_FAILED`, `AUTHENTICATION_REQUIRED`,
`ACCESS_DENIED`, `REFRESH_TOKEN_INVALID`, `INITIAL_SETUP_COMPLETED`,
`EMAIL_ALREADY_IN_USE`, `RESOURCE_NOT_FOUND`, `ACCOUNT_DISABLED`,
`VALIDATION_ERROR`, `MALFORMED_JSON`, `CONTENT_INVALID`, `DATA_CONFLICT`,
`NOTE_STATE_CONFLICT`, `PRECONDITION_REQUIRED`, `PRECONDITION_FAILED`,
`RATE_LIMITED` e `INTERNAL_ERROR`.
Erro interno não inclui mensagens de exceção, SQL ou stack trace.
Falhas de autenticação na cadeia de segurança, incluindo JWT inválido ou
expirado em rota privada, usam `401 application/problem+json` com o código
`AUTHENTICATION_REQUIRED`. A exceção contratual é refresh inválido/ausente,
que permanece `401` sem corpo e remove o cookie de refresh.

## OpenAPI / Swagger UI

Com perfil `dev`, `/v3/api-docs` e `/swagger-ui.html` ficam disponíveis por
padrão. `NEXUS_OPENAPI_ENABLED=false` os desativa no desenvolvimento. No perfil
`prod`, geração OpenAPI e Swagger UI ficam desligadas, e as rotas de documentação
não são liberadas publicamente pela cadeia de segurança. Para usar operações
protegidas no Swagger UI local, obtenha um JWT pelo login e informe-o em
**Authorize**; para operações mutáveis, chame primeiro `GET /api/v1/auth/csrf` e
copie `token` para o parâmetro `X-CSRF-TOKEN`. O cookie CSRF é enviado pelo
navegador. O refresh token permanece HttpOnly e nunca precisa ser copiado para
uma resposta JSON.

Futuros contratos devem continuar versionados sob `/api/v1`, usar DTOs de
entrada/saída distintos das entidades e documentar status, validações, erros,
paginação, filtros e ordenação sem alterar respostas existentes sem uma
migração coordenada de consumidores.

### Anotações

A API autenticada de anotações, pastas e tags foi implementada na AN.5. Seus
endpoints, parâmetros de listagem, exemplos, DTOs, validação do documento
JSONB, limites, `ETag`/`If-Match`, estados de arquivo/lixeira e erros estão
descritos na [referência do módulo](../../docs/modules/notes/API_CONTRACT.md).
Todas as operações derivam o proprietário do principal autenticado; ausência
de propriedade ou recurso retorna o mesmo `404`. Mutação de nota exige
`If-Match`, com `428` se ausente e `412` se desatualizado. CSRF segue a política
global para operações mutáveis.
