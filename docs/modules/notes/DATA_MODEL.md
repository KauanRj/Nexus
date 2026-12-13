# Modelo de dados do módulo de Anotações

**Etapa:** AN.4 — modelo implementado com a migration `V4__criar_modulo_anotacoes.sql`.
**Banco:** PostgreSQL; validação automatizada direcionada exclusivamente a `nexus_test_db`.
**Estado:** entidades e repositórios implementados em AN.4; serviços, validação
do documento, autorização por proprietário e endpoints foram implementados em
AN.5. Contratos: [API_CONTRACT.md](API_CONTRACT.md).

## Modelo relacional

```mermaid
erDiagram
  USUARIOS ||--o{ NOTES : proprietario
  USUARIOS ||--o{ NOTE_FOLDERS : proprietario
  USUARIOS ||--o{ NOTE_TAGS : proprietario
  NOTES }o--o| NOTE_FOLDERS : pasta_opcional
  NOTES ||--o{ NOTE_TAG_LINKS : recebe
  NOTE_TAGS ||--o{ NOTE_TAG_LINKS : associa
  USUARIOS ||--o{ NOTE_TAG_LINKS : proprietario
```

`note_tag_links` é uma entidade associativa explícita, com UUID próprio,
proprietário, instante de associação e unicidade por anotação/tag. Isso deixa
espaço para evolução sem um `ManyToMany` opaco. O banco valida que anotação e
tag de cada vínculo pertencem ao mesmo proprietário por chaves estrangeiras
compostas. Não há hierarquia de pastas.

## Dicionário de dados

Todas as entidades usam UUID. Os timestamps seguem o padrão já existente no
backend: `TIMESTAMP` sem timezone e `LocalDateTime`, definidos pela aplicação
em `@PrePersist`/`@PreUpdate`. O serviço deverá trabalhar em timezone definido
para a aplicação quando os contratos forem criados.

| Tabela | Campos | Regras principais |
| --- | --- | --- |
| `notes` | `id`, `usuario_id`, `pasta_id`, `titulo`, `documento`, `versao_formato`, `texto_pesquisa`, `favorita`, `fixada`, `arquivada_em`, `excluida_em`, `origem_local_id`, `criado_em`, `atualizado_em`, `versao` | Usuário obrigatório; pasta opcional; título vazio permitido e apresentado como “Sem título” pela UI; documento JSONB `{ "blocks": [] }`; versão de formato >= 1; `versao` é JPA `@Version`; origem local opcional e única por proprietário. |
| `note_folders` | `id`, `usuario_id`, `nome`, `criado_em`, `atualizado_em` | Proprietário obrigatório; nome com trim não vazio, até 100 caracteres; nomes únicos sem distinção de caixa por proprietário. |
| `note_tags` | `id`, `usuario_id`, `nome`, `criado_em`, `atualizado_em` | Mesmas regras de nome e unicidade por proprietário de pasta. |
| `note_tag_links` | `id`, `usuario_id`, `note_id`, `tag_id`, `criado_em` | FKs compostas garantem propriedade comum; par nota/tag único; exclusão de anotação/tag remove apenas vínculos. |

`notes.titulo` tem limite de 200 caracteres. O documento JSONB é objeto e deve
conter `blocks` como array; isso valida o envelope mínimo no PostgreSQL, não o
schema completo de cada bloco. `texto_pesquisa` é projeção derivada, não fonte
canônica. O validador AN.5 impõe limites de payload, profundidade, quantidade
de blocos e comprimentos; formato e limites iniciais constam em
[API_CONTRACT.md](API_CONTRACT.md) e devem ser revistos com evidência de uso.

### Conteúdo versionado

O documento inicial é independente da biblioteca:

```json
{
  "blocks": []
}
```

Cada bloco deverá futuramente conter `id`, `type`, `content`, `properties` e,
quando o tipo permitir, `children`. `versao_formato=1` controla a evolução
semântica do documento; `versao` controla concorrência da linha e é atualizado
pelo Hibernate. Não usar o JSON interno do BlockNote como contrato persistido.
As regras completas de validação por tipo de bloco estão no contrato AN.5;
HTML arbitrário não é formato canônico.

## Integridade e exclusão

- Todas as linhas de notas, pastas, tags e vínculos têm `usuario_id` obrigatório
  e FK para `usuarios`.
- `notes (pasta_id, usuario_id)` referencia `note_folders (id, usuario_id)`;
  `note_tag_links` referencia `(note_id, usuario_id)` e `(tag_id, usuario_id)`.
  Assim, uma pasta/tag de outra conta não pode ser associada por engano.
- Exclusão da pasta: a FK impede apagar enquanto houver notas apontando para
  ela. AN.5 deve, na mesma transação, limpar `pasta_id` das notas desse dono e
  então excluir a pasta. O conteúdo permanece íntegro.
- Exclusão da tag/anotação: `ON DELETE CASCADE` remove somente as linhas de
  associação; não há cascade de tag para anotação.
- Exclusão lógica de nota usa `excluida_em`; lixeira e listagens ativas são
  métodos separados nos repositórios. Restauração limpa `excluida_em`; se a nota
  estava arquivada antes de ir à lixeira, AN.5 deve preservar `arquivada_em`.
  A migration não adiciona retenção nem limpeza automática.
- As FKs do proprietário usam `ON DELETE CASCADE` para notas, pastas, tags e
  vínculos. Como a pasta tem referência composta restritiva a partir das notas,
  eventual remoção de conta deve ser implementada e testada com ordem/estratégia
  transacional explícita. Não há fluxo de exclusão de conta neste módulo, e a
  conta única de autenticação não foi alterada.

## Índices

| Índice | Finalidade |
| --- | --- |
| Único `(usuario_id, lower(nome))` em pastas/tags | Impedir duplicação por caixa no escopo do proprietário. |
| `(usuario_id, criado_em, id)` em pastas/tags | Listagem estável por proprietário. |
| `(usuario_id, atualizado_em DESC, id)` parcial por estado ativo, favorita, fixada, arquivada e lixeira | Consultas de listagem por estado sem um índice geral redundante. |
| `(usuario_id, pasta_id, atualizado_em DESC, id)` parcial para notas ativas com pasta | Filtragem por pasta. |
| Único `(usuario_id, origem_local_id)` | Idempotência de importação; múltiplos nulos são permitidos para registros nativos. |
| Único `(note_id, tag_id)` e `(usuario_id, tag_id, note_id)` | Prevenir relação repetida e apoiar consulta reversa de tags. |

Não foi criado índice GIN, extensão `pg_trgm`, `unaccent` ou índice textual:
a busca inicial pode usar `lower`/`LIKE` sobre título e texto derivado. Para
volume maior, medir plano e dados reais antes de escolher full-text, trigramas,
normalização de acentos e paginação/ordenação adicionais. Não há medição de
ganho de performance nesta etapa.

## Importação local

`origem_local_id` guarda o ID original (`features/notes`, inclusive IDs legados
não UUID), sob unicidade por usuário. Ausência do valor representa nota nativa;
presença identifica importação e torna repetição detectável. A importação futura
deverá exigir sessão autenticada e confirmação explícita do usuário, preservar a
fonte até a confirmação do servidor, registrar falhas por item e nunca confiar
em `usuario_id` fornecido no payload. Não foi criada tabela de lote: estado de
lote, relatório e retentativa poderão ser projetados com os requisitos da AN.8.

## Entidades e repositórios

- `Note`, `NoteFolder`, `NoteTag` referenciam `Usuario` por associação lazy.
- `NoteTagLink` é explícito; IDs de nota/tag ficam escalares e as FKs compostas
  do banco mantêm a integridade entre donos.
- `NoteRepository` oferece carregamento por ID + proprietário, listagens
  paginadas por estado e uma projeção sem JSONB para cartões/listas, além de
  pesquisa inicial por título/texto. Todas as consultas de leitura do módulo
  exigem `usuarioId`.
- `NoteFolderRepository` e `NoteTagRepository` limitam busca por ID e listagem
  ao proprietário. `NoteTagLinkRepository` também requer proprietário.
- Entidades não são DTOs da API. Os serviços, mappers, controllers, validação
  do documento e tradução de conflito HTTP passaram a compor AN.5.

## Concorrência

`versao` recebe `@Version`. Mutação via JPA atualiza a versão e uma escrita
concorrente obsoleta gera falha otimista em vez de last-write-wins. Evitar
JPQL/SQL bulk para mutações sem checar e atualizar explicitamente a versão.
AN.5 usa `ETag`/`If-Match` obrigatório para alterações e traduz concorrência
obsoleta em HTTP 412. Ausência do cabeçalho retorna 428. Alterações bulk de
pasta incrementam explicitamente `versao` e `atualizado_em`.

## Migration e validação

- Migrations novas: `V4__criar_modulo_anotacoes.sql` e
  `V5__exigir_blocos_no_documento_anotacao.sql`; V1–V3 não foram alteradas.
- Hibernate permanece `ddl-auto=none`; Flyway controla o schema.
- Testes de persistência executam sob o perfil existente e guard de segurança
  para `nexus_test_db`; nenhum teste usa H2.
- `mvnw.cmd -ntp verify` em OpenJDK 21.0.2, 12 de dezembro de 2026: 80 testes,
  0 falhas, 0 erros e 0 ignorados; 8 novos cenários de persistência do módulo
  estão entre eles. A cobertura JaCoCo global nesta execução foi 92,78% de
  linhas (604/651) e a cobertura do pacote `notes` foi 67,09% (53/79 linhas).
  O pacote novo ainda tem linhas de acesso simples sem cobertura; os cenários
  críticos testados incluem round-trip JSONB, envelope inválido, FKs compostas,
  isolamento por proprietário em consulta, estados da listagem, exclusão segura
  de pasta, unicidade do vínculo, pesquisa e conflito otimista. Cobertura não
  substitui revisão da API/autorização.
- Flyway validou as cinco migrations, aplicou V4 e V5 e confirmou o schema na
  versão 5. PostgreSQL 19.0 emitiu o aviso formal: o Flyway da versão gerenciada
  foi verificado até PostgreSQL 18. Nenhum `clean` ou `repair` foi executado.
- A conta única (`uk_usuarios_conta_unica`) permanece intacta. Portanto, a suíte
  não consegue criar dois proprietários reais para exercitar a associação
  cruzada de ponta a ponta sem infraestrutura isolada que permita um cenário
  especial. O esquema declara e valida as FKs compostas; essa limitação não é
  motivo para enfraquecer a regra de conta única.
- JaCoCo global: instruções 91,38% (2.184/2.390), branches 76,43% (120/157),
  linhas 92,78% (604/651). Pacote `notes`: 67,09% das linhas (53/79), com
  métodos simples de acesso ainda sem cobertura; não há limite de cobertura
  obrigatório. Comparação com a baseline anterior é impactada pelas novas
  entidades e não significa regressão em regras de negócio existentes.
- PostgreSQL 19 e compatibilidade formal com Flyway continuam sujeitos à
  ressalva já documentada; durante esta execução o Flyway validou V1–V5 e
  aplicou V4/V5 com sucesso, mas avisou que sua verificação formal cobre até PG18.

## Implementação e validação AN.5

AN.5 não adicionou migration: Flyway validou V1–V5 no banco de testes e
confirmou schema na versão 5. A camada REST/serviços agora valida o documento
canônico (allowlist de tipos e propriedades, IDs únicos, nesting e limites),
deriva `texto_pesquisa`, exige proprietário autenticado e usa `ETag`/`If-Match`
para mutações de nota. A API está especificada em
[API_CONTRACT.md](API_CONTRACT.md).

Na validação completa AN.5 com Java 21.0.2 e PostgreSQL 19 em
`nexus_test_db`, Maven Wrapper `verify` executou 93 testes, sem falhas, erros
ou ignorados; construiu o JAR de 64.913.501 bytes e gerou JaCoCo em
`target/site/jacoco/`. JaCoCo: backend global 87,60% linhas (784/895), 74,17%
instruções (3.739/5.041) e 54,05% branches (227/420); pacote `notes` 72,84%
linhas (228/313), 59,04% instruções (1.688/2.859) e 41,26% branches (111/269).
A queda global frente à execução AN.4 decorre da inclusão de serviços,
controllers, DTOs e validador novos com comportamentos ainda parcialmente
cobertos. O pacote `notes` inclui controllers, DTOs,
serviços e validação adicionados nesta etapa, portanto a cobertura não é
comparável diretamente com os 67,09% medidos após AN.4. Os testes de serviço
PostgreSQL cobrem lifecycle, pesquisa/listagem, exclusão segura de pasta,
versionamento de tags e operações sem alteração; MockMvc cobre autenticação,
derivação do owner e CSRF/precondição. Não há dois usuários reais na suíte por
causa da regra de conta única, então isolamento estrutural/consultas e a mesma
resposta 404 são verificados sem cenário de propriedade cruzada com duas contas.

Flyway mantém o aviso oficial: PostgreSQL 19 está acima da versão 18 até a qual
a combinação instalada foi formalmente verificada. A suíte não executou
`clean`/`repair` nem alterou as migrations existentes.

## Referências

- [Requisitos](REQUIREMENTS.md)
- [Design UX](UX_DESIGN.md)
- [Arquitetura proposta](ARCHITECTURE.md)
- [Avaliação do editor](EDITOR_EVALUATION.md)
- [Arquitetura backend geral](../../ARCHITECTURE.md)
