# Arquitetura do backend NEXUS

Esta página é a referência detalhada das camadas e convenções internas do
backend. A visão de todo o sistema, incluindo frontend, fluxo de autenticação e
fronteiras entre os módulos, está em [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md).
As seções de validação por etapa abaixo são snapshots históricos; não devem ser
lidas como métricas atuais do projeto.

## Objetivo e estado atual

O NEXUS deve permanecer um monólito modular Spring Boot. Cada domínio é parte
da mesma aplicação e compartilha o processo de deploy e o PostgreSQL, mas mantém
suas regras e persistência sob responsabilidade do próprio módulo. Não há
necessidade atual de microsserviços, mensageria distribuída ou uma camada de
repositórios genérica.

Hoje, `auth`, `user` e `shared` contêm código de produção. Os diretórios
`agenda`, `focus`, `goals`, `habits`, `notes`, `notifications`, `projects`,
`studies` e `tasks` existem no source tree, mas estão vazios; não representam
módulos implementados. Esta etapa não cria classes, tabelas nem endpoints.

O backend já usa Java 21, Spring Boot, Spring Security, Spring Data JPA,
PostgreSQL e Flyway. A API atual está sob `/api/v1`, usa DTOs, validação Jakarta
e respostas de erro Problem Details. A autenticação e os usuários são
organizados por pacote de domínio; `shared` contém configuração, segurança e
tratamento de erros comuns.

## Estrutura modular proposta

Criar código somente quando um domínio tiver comportamento real. Para os
módulos futuros, manter o pacote raiz próprio e adotar a organização por
responsabilidade já familiar ao projeto:

```text
com.nexus_backend
├── auth/             # autenticação, tokens e sessões
├── user/             # identidade, perfil e estado da conta
├── notes/            # conteúdo e ciclo de vida das anotações
├── tasks/            # tarefas e conclusão
├── habits/           # hábitos e registros de ocorrência
├── agenda/           # eventos e calendário
├── projects/         # projetos e seu progresso
├── focus/            # sessões de foco e histórico
├── goals/            # objetivos e progresso associado
├── notifications/    # preferências e entrega de notificações
└── shared/           # infraestrutura transversal sem regras de domínio
```

Dentro de cada módulo, adicionar apenas os pacotes necessários. Um módulo CRUD
simples pode começar com `controller`, `dto`, `model`, `repository` e `service`,
como `user` e `auth` fazem atualmente. Se o domínio crescer, separar
gradualmente `api`, `application`, `domain` e `infrastructure.persistence`, sem
mover todo o código existente por antecipação. Não criar pastas ou classes
vazias para satisfazer um diagrama.

### Responsabilidades

- **Controller/API:** traduz HTTP em chamadas de aplicação; valida DTOs de
  entrada; define status e cabeçalhos. Não contém regras de negócio nem acessa
  repositories diretamente.
- **Service/Application:** executa casos de uso, coordena transações e
  dependências do próprio módulo. Regras que protegem invariantes devem ficar
  próximas do domínio e ser chamadas pelos casos de uso.
- **Model/Domain:** representa conceitos e invariantes do domínio. Entidades JPA
  permanecem internas ao módulo e não são serializadas diretamente.
- **Repository:** pertence ao módulo que é dono dos dados. Interfaces Spring
  Data JPA e consultas específicas ficam junto à persistência desse domínio.
- **DTOs:** separar entrada e saída. Não reutilizar entidade como request ou
  response; não aceitar do cliente campos de propriedade, auditoria ou estado
  que o servidor controla.
- **Mapper:** usar conversão explícita próxima do serviço/API quando simples.
  Criar mapper dedicado apenas quando houver transformação repetida ou
  suficientemente complexa para merecer testes próprios.
- **Validação:** constraints de formato e presença em DTOs; invariantes de
  negócio no domínio/caso de uso. Responder com os códigos estáveis e o contrato
  ProblemDetail já adotado.
- **Exceções:** exceções específicas de domínio para resultados esperados e
  mapeáveis. `shared.exception` converte-as para HTTP; não deve conhecer
  entidades ou regras específicas de cada módulo.

## Limites e direção das dependências

1. Um módulo não chama o controller de outro módulo nem consulta diretamente o
   repository ou a entidade JPA de outro domínio.
2. Comunicação síncrona deve ocorrer por uma operação pública de aplicação
   claramente pertencente ao módulo provedor, recebendo IDs ou tipos simples.
   O módulo chamador não passa entidades JPA entre fronteiras.
3. Fluxos que realmente precisem reagir a fatos de outro domínio podem usar
   eventos internos de aplicação, publicados após a transação quando necessário.
   Não introduzir event bus para operações CRUD simples.
4. Manter as dependências direcionadas e sem ciclos. Se A precisa de B, B não
   deve depender de A; a coordenação de um fluxo entre domínios pertence ao caso
   de uso que o inicia.
5. `shared` pode depender de bibliotecas e APIs do framework, mas não deve
   importar conceitos de tarefas, notas ou outros domínios. Configuração de
   segurança pode integrar autenticação; esse acoplamento transversal deve
   permanecer explícito e restrito à borda de segurança.
6. Não duplicar identidade do usuário ou regras comuns. O módulo `user` é dono
   do usuário; os outros módulos guardam sua referência de propriedade, não uma
   cópia funcional do perfil.

Uma dependência de `tasks` para `projects`, por exemplo, deve usar `projectId`
e uma operação pública de aplicação de `projects` quando for necessário validar
ou consultar o vínculo. Ela não deve carregar `Project` diretamente. `goals`
pode associar IDs a tarefas ou projetos sem tornar esses módulos dependentes de
`goals`. `notifications` recebe pedidos explícitos ou fatos de domínio e não
deve ser invocado por controllers de cada módulo.

### Testes arquiteturais

ArchUnit é compatível com a toolchain verificada: o projeto executa JUnit 6.1.3
com Java 21, e a versão estável 1.5.1 oferece o artefato `archunit-junit6` e
suporte a bytecode mais recente que o produzido pelo Java 21. Referências:
[guia oficial de instalação e engines](https://www.archunit.org/userguide/html/000_Index.html#_junit_5_6)
e [releases oficiais](https://github.com/TNG/ArchUnit/releases).

Ainda não foram adicionados dependência ou testes ArchUnit: os pacotes futuros
estão vazios e as regras de dependência não têm implementações suficientes para
formar uma baseline útil; além disso, a segurança integra-se intencionalmente
com autenticação. Ao criar os primeiros domínios, adicionar em commit próprio
regras concretas de ausência de ciclos e dependências entre pacotes já
implementados, usando `archunit-junit6` 1.5.1 e sem proibir integrações
transversais explícitas.

## Persistência e isolamento por usuário

- **Identificadores:** UUID gerado no servidor para novas entidades, armazenado
  no tipo PostgreSQL `uuid` e exposto em JSON como string. Não derivar identidade
  de dados fornecidos pelo cliente.
- **Propriedade:** todo registro privado deve ter uma referência explícita ao
  usuário proprietário. Obter o usuário autenticado pelo principal/subject do
  JWT; nunca confiar em `userId` recebido no corpo ou query para definir acesso.
  Consultas e mutações devem restringir pelo ID do registro e proprietário na
  mesma operação. Respostas não devem revelar registros de outro usuário.
- **Relacionamentos:** definir lado proprietário e cardinalidade com clareza.
  Usar FK e restrições PostgreSQL para integridade. Preferir `LAZY` para
  associações; evitar cascatas de remoção amplas entre domínios. Expor IDs e
  DTOs, não grafos JPA.
- **Auditoria:** novos registros persistentes devem registrar criação e última
  atualização. Representar instantes absolutos com `Instant` e serialização ISO
  8601 UTC/offset explícito. Preservar os campos atuais `criadoEm` e
  `atualizadoEm` do usuário por compatibilidade; não alterar seus contratos
  nesta etapa.
- **Calendário:** usar `LocalDate` para datas civis e `LocalTime` para horário
  local recorrente. Para eventos vinculados a uma zona, guardar a zona IANA
  (`ZoneId`) quando a regra precisar sobreviver a mudanças de horário de verão;
  guardar também o instante calculado quando o evento representar um ponto
  global no tempo. Não usar `LocalDateTime` como substituto implícito de UTC.
- **Transações:** delimitar operações de escrita no service/caso de uso com
  `@Transactional`; usar `readOnly=true` para consultas quando apropriado. Não
  manter transação aberta durante chamadas externas ou processamento longo.
- **Índices:** criar índices por migration conforme filtros reais, começando
  pelas chaves de proprietário, estado/data e ordenação mais usadas. Avaliar
  índices compostos com `EXPLAIN` e dados representativos; evitar indexar todos
  os campos.
- **Migrations:** Flyway é a fonte versionada do schema. Adicionar migrations
  sequenciais, revisadas e imutáveis depois de aplicadas; não usar atualização
  automática de schema Hibernate em produção. Testar integração exclusivamente
  em `nexus_test_db`, mantendo a proteção já existente.
- **Email e unicidade:** os serviços e consultas fazem busca sem distinção de
  caixa, enquanto a restrição atual do PostgreSQL é `UNIQUE(email)` sensível à
  caixa. A restrição de conta única limita hoje o sistema a um usuário e impede
  duplicação prática; antes de evoluir para múltiplas contas, normalizar email e
  adicionar unicidade coerente no banco via nova migration, após auditar dados.
- **Exclusão:** escolher por domínio entre remoção física, arquivamento ou
  desativação com justificativa de retenção. Tornar a decisão explícita; não
  aplicar soft delete global automaticamente. Preservar FKs e regras de
  retenção/auditoria.
- **Paginação e N+1:** listas potencialmente grandes devem ser paginadas no
  servidor com tamanho máximo. Carregar relações necessárias por projeção,
  `EntityGraph` ou consulta direcionada; não resolver N+1 com `EAGER` global.
  Usar ordenação estável, incluindo desempate por ID quando necessário.

## Convenções REST

Manter `/api/v1`, recursos no plural, JSON `camelCase`, DTOs distintos das
entidades e os contratos atuais documentados em `docs/API.md`. Não alterar
respostas existentes por preferência estética.

- `POST` de criação retorna `201 Created` e, quando útil, `Location`.
- `GET` retorna `200 OK`; uma coleção vazia continua sendo `200` com lista vazia.
- `PUT` substitui ou atualiza conforme contrato documentado; `PATCH` somente
  quando houver semântica parcial clara.
- `DELETE` sem representação retorna `204 No Content`.
- Erros continuam no ProblemDetail existente, com códigos estáveis e mensagens
  em português. Validação de campos usa `fieldErrors`; não retornar stack trace,
  SQL nem detalhes internos.
- Filtros e paginação usam query parameters documentados. Definir valores
  padrão, tamanho máximo e campos de ordenação permitidos por endpoint.
- Datas nos novos contratos usam ISO 8601 explícito; instantes usam UTC/offset.
  Compatibilidade dos campos atuais de usuário deve ser mantida.

## Exemplo conceitual de um módulo

Ao iniciar `notes`, implementar somente o caso de uso necessário, em vez de
criar toda a estrutura de uma vez:

```text
notes/
  controller/          # rotas /api/v1/notes e DTOs HTTP
  dto/                 # CreateNoteRequest, UpdateNoteRequest, NoteResponse
  service/             # casos de uso transacionais e autorização por owner
  model/               # Note e invariantes próprias
  repository/          # consultas filtradas pelo proprietário
  exception/           # erros de domínio convertidos pelo shared
```

`POST /api/v1/notes` recebe conteúdo validado, identifica o proprietário a
partir da autenticação, executa o caso de uso transacional e devolve um DTO de
saída com UUID e datas de auditoria. `GET` pagina por proprietário. Atualização
e exclusão também incluem o proprietário na consulta; não há endpoint genérico
de CRUD nem acesso cruzado ao módulo `user` por controller.

Esse exemplo é orientação, não endpoint ou código já implementado.

## Integração progressiva com o frontend

O frontend já tem contratos assíncronos em
`nexus-frontend/src/features/dashboard/data/contracts.ts`, o discriminated
union `DataResult` em `src/shared/data/dataResult.ts` e um ponto de composição
`dashboardDataSource.ts`. O adaptador local usa stores Zustand como fonte única
de verdade. Essa fronteira permite integrar domínios gradualmente, sem alterar
componentes para cada transporte.

1. Integrar um domínio de cada vez, quando sua API estiver pronta. Implementar
   um adaptador HTTP com os mesmos contratos de operação onde a semântica
   coincidir; adaptar contratos conscientemente quando CRUD completo ou
   paginação do servidor diferirem do Dashboard.
2. Manter apenas uma fonte ativa de registros por domínio. Não espelhar a mesma
   coleção simultaneamente em Zustand e no cache de consultas. Na adoção futura
   do TanStack Query, o cache HTTP pode ser a fonte para dados remotos, enquanto
   Zustand mantém preferências e estado transitório de interface.
3. Validar respostas HTTP com os schemas Zod existentes ou schemas de API
   explícitos, convertendo o DTO do backend para o modelo usado pela UI. Não
   presumir que a forma legada local e a resposta REST sejam idênticas.
4. Traduzir ProblemDetail e falhas de rede para resultados acessíveis sem
   descartar rascunhos. Repetir automaticamente apenas operações seguras; não
   repetir escrita sem idempotência definida.
5. Ao migrar dados locais, manter os dados originais até haver confirmação de
   importação e reconciliação. Definir política de conflito e idempotência antes
   de importar; não enviar registros anônimos para a conta corrente sem uma
   ação ou regra explícita. Dados remotos e cache devem ser separados por sessão
   de usuário e limpos/invalidados no logout sem apagar preferências locais que
   não sejam dados privados.
6. Cache, invalidação e sincronização devem refletir o contrato de cada domínio.
   Não adicionar TanStack Query agora; avaliar quando o primeiro fluxo HTTP de
   produtividade existir e puder substituir, em vez de duplicar, o estado local.

O backend atual implementa autenticação e usuário, não as APIs de produtividade.
Nenhuma chamada HTTP de produtividade deve ser inventada antes da existência
dos contratos correspondentes.

## Critérios de aceite para um novo módulo

- O domínio tem proprietário, invariantes, casos de uso e limites documentados.
- As rotas `/api/v1` e DTOs têm validações e exemplos de sucesso/erro em OpenAPI.
- Nenhum controller chama controller, repository ou entidade de outro módulo.
- Todas as leituras e escritas privadas são isoladas pelo usuário autenticado.
- UUID, auditoria, temporalidade, paginação e exclusão seguem as convenções
  acima e têm migration Flyway revisada, quando houver alteração de schema.
- Operações de escrita têm limites transacionais claros; consultas têm forma de
  carregamento testada para evitar N+1.
- Exceções são convertidas ao contrato ProblemDetail sem expor dados internos.
- Testes unitários cobrem regras e testes HTTP cobrem status/contratos; testes
  PostgreSQL são isolados e protegidos para `nexus_test_db`.
- Dependências entre módulos são unidirecionais; executar/verificar teste
  arquitetural quando regras de pacote concretas puderem ser expressas.
- Frontend consome um único adaptador/fonte por domínio e valida respostas sem
  quebrar compatibilidade com dados locais existentes.

## Decisões e justificativas

| Decisão | Justificativa |
|---|---|
| Permanecer em monólito modular | Mantém deploy e transações simples enquanto domínios e escala não justificam serviços independentes. |
| Evoluir a estrutura por módulo sem reorganização em massa | Preserva código e testes existentes, reduz risco e evita pastas vazias. |
| DTOs separados de entidades | Impede exposição acidental de campos e desacopla persistência do contrato HTTP. |
| Propriedade por usuário em cada agregado privado | Necessária para isolamento multiusuário antes de expor dados pessoais pela API. |
| `shared` limitado à infraestrutura | Evita que código comum se transforme em dependência circular ou domínio global. |
| Adiar ArchUnit até haver limites concretos | A estrutura futura ainda não existe e a segurança tem integração transversal intencional; regras prematuras seriam frágeis. |
| Integração HTTP por adaptador assíncrono e migração por domínio | Reaproveita contratos atuais sem duplicar dados ou alterar toda a interface de uma vez. |
| Adiar TanStack Query | Ainda não há endpoints de produtividade; a biblioteca deve entrar junto de um fluxo que substitua estado remoto duplicado. |

## Limitações atuais

Os diretórios de produtividade estão vazios; não há entidades, repositórios,
rotas ou migrations para validá-los. O isolamento por usuário, índices,
consultas paginadas e estratégia de importação local precisam ser aplicados e
testados quando cada módulo for construído. Não foram adicionados testes
arquiteturais nesta etapa.

<a id="validacao-arquitetural-final-etapa-67"></a>

## Validação arquitetural final (etapa 6.7)

Validação realizada em 11/12/2026. `mvnw.cmd -ntp verify` foi executado com
OpenJDK 21.0.2 e Maven Wrapper 3.10.2; o alvo do perfil de integração foi
validado como `nexus_test_db` antes de inicializar o contexto. Foram aprovados
71 testes backend, sem falhas ou skips, cobrindo unidade, HTTP/Spring Security
e PostgreSQL. JaCoCo reportou 94,4% de linhas, 93,1% de instruções e 74,8% de
branches. No frontend passaram ESLint, typecheck, build, 145 testes Vitest e 15
testes Playwright. Playwright usa Chromium, Vite e respostas HTTP simuladas;
esses 15 testes não são integração real com backend ou banco.

### Comparação com a auditoria inicial (etapa 6.1)

| Descoberta/risco inicial | Situação final | Observação |
|---|---|---|
| Implementação concentrada em autenticação e usuário | Parcialmente resolvida | O padrão de monólito modular e os limites dos futuros módulos estão documentados; produtividade segue sem implementação. |
| Responsabilidades de camadas e contratos | Resolvida nos módulos atuais | Controllers chamam serviços, DTOs não expõem entidades, e REST/ProblemDetail/OpenAPI estão documentados. |
| Segredos e configuração de ambiente | Resolvida | Credenciais externalizadas, perfis separados e validação de configurações inseguras no perfil prod. |
| Cobertura e isolamento de testes | Resolvida no escopo atual | 71 testes backend e integração real protegida para o banco dedicado; não há ArchUnit nem módulos fictícios para testar. |
| Rate limiting ausente | Resolvida com limite operacional | Limites locais para login/refresh; armazenamento em memória não coordena instâncias nem tráfego distribuído. |
| Endpoint público de configuração inicial | Parcialmente resolvida | CSRF e unicidade protegem o fluxo, mas o primeiro cadastro ainda pode ser reivindicado por quem chegar primeiro; requer provisionamento controlado/segredo de bootstrap antes da exposição. |
| JWT stateless, access token sobrevive ao logout e sem família de refresh | Adiada explicitamente | Access token expira em até 15 minutos; o refresh apresentado é revogado/rotacionado. Sem blacklist ou detecção por família. |
| Timestamps históricos sem zona | Parcialmente resolvida | `Instant`/UTC foi estabelecido para dados futuros; campos existentes não foram reinterpretados. |
| Unicidade de email case-insensitive no PostgreSQL | Adiada para expansão multiusuário | O índice único atual compara a string; a restrição global de conta única impede duplicatas hoje. Preparar normalização em migration antes de permitir várias contas. |
| PostgreSQL local mais novo que versão verificada pelo Flyway | Parcialmente resolvida | PostgreSQL 19 passou nos testes; a versão Flyway em uso declara verificação até 18, mantendo aviso visível. |

A auditoria 6.1 foi registrada na conversa, não em um relatório versionado. A
tabela consolida os achados e riscos que foram tratados nas etapas 6.2–6.6;
não representa uma comparação linha a linha de um artefato inexistente.

Na aplicação atual não há ciclo entre serviços de domínio: `auth` usa serviços
e repositórios de `user`, sem dependência reversa. Existe acoplamento de pacote
intencional entre `shared.security` e `auth` para compor a cadeia Spring
Security, enquanto filtros de `auth` usam o contrato de erro em `shared`. Essa
integração transversal está documentada e não foi movida nesta validação; regras
ArchUnit concretas seguem adiadas até existirem módulos de domínio suficientes.

### Achado corrigido na validação final

O filtro JWT retornava `401` vazio para tokens inválidos/expirados, diferente
do contrato ProblemDetail dos demais erros de autenticação. Agora retorna
`application/problem+json`, código genérico e mensagem sem dados do token ou da
conta. O teste HTTP verifica tokens inválidos e expirados. O status e o fluxo
de refresh permanecem inalterados.

### Dependências, avisos e parecer

Java 21, Maven Wrapper e Maven Enforcer passaram. JaCoCo gerou relatório e o
agente Mockito foi carregado explicitamente; não foram adicionadas dependências
nesta etapa. Permanecem avisos informativos sobre PostgreSQL 19 acima da versão
Flyway verificada (18), feeds de metadados que respondem 401 e o
`AuthenticationProvider` explícito, que é intencional. O build do frontend
passou, mas Vite ainda reporta chunk principal acima de 500 kB; otimização fica
para a etapa 7.

O backend atende aos critérios arquiteturais para implementação progressiva
dos domínios e ao escopo testado de autenticação/usuário. Isso não equivale a
certificação de prontidão para produção: faltam módulos de produtividade,
validação em uma versão PostgreSQL coberta pela matriz oficial do Flyway,
limitação de taxa compartilhada entre instâncias, revogação imediata de access
tokens, estratégia de famílias de refresh token e isolamento por usuário nos
futuros domínios.
