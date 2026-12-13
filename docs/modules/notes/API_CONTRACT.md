# Contrato REST de Anotações

**Estado:** implementação inicial da AN.5. Todos os endpoints exigem JWT e
derivam `usuarioId` do principal autenticado; o cliente não envia proprietário.
CSRF continua exigido nas operações mutáveis conforme a configuração global.

## Anotações

Base: `/api/v1/notes`.

| Método e caminho | Comportamento | Respostas principais |
| --- | --- | --- |
| `GET /api/v1/notes` | Lista resumos paginados. Query: `q`, `folderId`, `tagId`, `favorite`, `pinned`, `state=active\|archived\|trash`, `page` (0+), `size` (1–100), `sort=title\|createdAt\|updatedAt`, `direction=asc\|desc`. Fixadas têm prioridade. | `200` com `items`, `page`, `size`, `totalItems`, `totalPages`. |
| `POST /api/v1/notes` | Cria nota; `title` pode ser vazio/omitido, `document` e `formatVersion` são opcionais; padrão `{ "blocks": [] }`, versão 1. `folderId` e `tagIds` opcionais. | `201`, `Location`, `ETag`. |
| `GET /api/v1/notes/{id}` | Lê documento completo e metadados. | `200`, `ETag`. |
| `PATCH /api/v1/notes/{id}` | Atualiza `title`, `favorite`, `pinned`, `folderId`. Propriedades omitidas não mudam. `folderId: null` remove a pasta; UUID vincula uma pasta própria. | `200`, `ETag`. |
| `PUT /api/v1/notes/{id}/content` | Substitui o documento completo: `formatVersion` e `document`. | `200`, `ETag`. |
| `PUT /api/v1/notes/{id}/tags` | Substitui a associação pelo conjunto `tagIds`. | `200`, `ETag`. |
| `POST /api/v1/notes/{id}/archive` / `unarchive` | Arquiva ou desarquiva uma nota fora da lixeira. | `200`, `ETag`. |
| `DELETE /api/v1/notes/{id}` | Move para lixeira (soft delete). | `200`, `ETag`. |
| `POST /api/v1/notes/{id}/restore` | Restaura da lixeira; preserva eventual arquivamento anterior. | `200`, `ETag`. |
| `POST /api/v1/notes/{id}/duplicate` | Cria cópia do conteúdo e tags com UUID novo; não copia favorito, fixação ou origem local. Título não vazio recebe prefixo “Cópia de ”. | `201`, `ETag`. |
| `DELETE /api/v1/notes/{id}/permanent` | Exclui permanentemente somente se já estiver na lixeira. | `204`. |

Listagem retorna projeções sem JSONB, com prévia textual. O padrão é estado
ativo, página zero, 20 itens, ordenação por atualização decrescente e UUID
ascendente como desempate. Pesquisa inicial usa `lower`/`LIKE` em título e
texto derivado; não normaliza acentos nem garante busca eficiente em grande
volume. Atributo `search_text` não é aceito do cliente.

## Pastas e tags

| Método e caminho | Operação | Respostas |
| --- | --- | --- |
| `GET /api/v1/notes/folders` | Lista pastas próprias. | `200` |
| `POST /api/v1/notes/folders` | Cria `{ "name": "..." }`. | `201`, `Location` |
| `PATCH /api/v1/notes/folders/{id}` | Renomeia `{ "name": "..." }`. | `200` |
| `DELETE /api/v1/notes/folders/{id}` | Desvincula notas do proprietário na mesma transação e exclui pasta. | `204` |
| `GET /api/v1/notes/tags` | Lista tags próprias. | `200` |
| `POST /api/v1/notes/tags` | Cria `{ "name": "..." }`. | `201`, `Location` |
| `PATCH /api/v1/notes/tags/{id}` | Renomeia `{ "name": "..." }`. | `200` |
| `DELETE /api/v1/notes/tags/{id}` | Remove vínculos, preservando notas. | `204` |

Nomes são aparados, não vazios, até 100 caracteres e únicos sem distinção de
caixa por proprietário (garantia também no banco). IDs de terceiros e IDs
inexistentes produzem o mesmo `404`.

## Documento versionado

Formato atual: `{ "blocks": [...] }`, `formatVersion: 1`. Cada bloco permite
`id` único, `type`, `content`, `properties` e, somente em listas, `children`.
Tipos aceitos: `paragraph`, `heading` (níveis 1–3), `bulletList`,
`numberedList`, `checklist`, `code`, `quote`, `divider`, `callout`. Conteúdo é
texto ou trechos `{ "text": "...", "marks": [...] }`; marcas são `bold`,
`italic`, `underline`, `strike`, `code` e `link`. Links aceitam somente
`http`, `https`, `mailto` ou caminho relativo seguro. Texto semelhante a HTML é
armazenado como texto, nunca interpretado como HTML pelo backend.

Limites iniciais: 1 MiB serializado UTF-8, 1.000 blocos, profundidade 8,
500.000 caracteres textuais, IDs de até 128 caracteres e URL de até 2.048.
São limites de contrato do MVP; devem ser revistos com dados de uso antes de
serem ampliados. Versões desconhecidas ou propriedades/tipos não permitidos são
rejeitados, sem conversão silenciosa. A API não aceita HTML como documento.

## Concorrência e erros

Leitura/resposta de mutação inclui `version` e cabeçalho `ETag: "N"`. Toda
mutação de anotação exige `If-Match: "N"`; ausência retorna `428`, versão
desatualizada retorna `412` (`PRECONDITION_FAILED`). Não se aplica `If-Match`
a criação nem às operações de pasta/tag. Operações efetivamente sem mudança
preservam `updatedAt` e versão.

Erros usam `application/problem+json`, com `code`, `message` e `fieldErrors`
compatíveis com o contrato comum. Códigos relevantes: `RESOURCE_NOT_FOUND`,
`VALIDATION_ERROR`, `CONTENT_INVALID`, `DATA_CONFLICT`,
`NOTE_STATE_CONFLICT`, `PRECONDITION_REQUIRED`, `PRECONDITION_FAILED`,
`AUTHENTICATION_REQUIRED`. Erros de propriedade não revelam se o ID existe.

```json
{
  "type": "about:blank", "title": "Recurso não encontrado", "status": 404,
  "detail": "O recurso solicitado não foi encontrado.",
  "success": false, "code": "RESOURCE_NOT_FOUND", "message": "...",
  "fieldErrors": {}
}
```

OpenAPI e Swagger UI continuam sujeitos aos perfis existentes; esta API não
altera a exposição pública do catálogo. O cliente frontend futuro deve usar o
cliente HTTP autenticado/CSRF existente, validar respostas com Zod, conservar
ETag por anotação e não tratar caches locais como confirmação de persistência.

## Limitações da primeira implementação

- Importação, autosave frontend, rascunhos e sincronização ainda não estão
  implementados.
- Não há suíte E2E frontend com backend real nesta etapa.
- A busca é simples e sensível a acentos; medição e índices especializados
  dependem de volume real.
- Associação cruzada não é exercitável com dois usuários reais na configuração
  atual de conta única; as FKs compostas continuam sendo a defesa no banco.
- Atualizações concorrentes recebem `412`; o cliente ainda precisa apresentar
  recuperação de conflito sem sobrescrita silenciosa.

## Referências

- [Requisitos](REQUIREMENTS.md)
- [Arquitetura](ARCHITECTURE.md)
- [Modelo de dados](DATA_MODEL.md)
- [Guia de testes](../../TESTING.md)
