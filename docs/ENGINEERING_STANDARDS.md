# Padrões de engenharia do NEXUS

Este documento reúne critérios práticos para novas alterações e módulos. Não
substitui as fontes de implementação: visão geral em
[ARCHITECTURE.md](ARCHITECTURE.md), configuração em [DEVELOPMENT.md](DEVELOPMENT.md),
testes em [TESTING.md](TESTING.md), API em
[nexus-backend/docs/API.md](../nexus-backend/docs/API.md) e segurança em
[nexus-backend/docs/SECURITY.md](../nexus-backend/docs/SECURITY.md).

Os tópicos distinguem práticas atuais de critérios para código novo. Não
significam que páginas ou APIs futuras já existam.

## Backend

### Práticas existentes

- Monólito modular Spring Boot. Atualmente `auth`, `user` e `shared` têm código
  de produção.
- Controllers expõem DTOs sob `/api/v1`; services coordenam casos de uso e
  transações; repositories são próprios do módulo; entidades JPA não são
  retornadas diretamente.
- Erros REST usam ProblemDetail com códigos estáveis e mensagens em português.
  Spring Security aplica JWT, CSRF, CORS e cookies de refresh.
- Flyway controla migrations; Hibernate não altera schema automaticamente.
  Testes PostgreSQL têm proteção para `nexus_test_db`.
- Java 21, Maven Wrapper e Maven Enforcer fazem parte da toolchain.

### Para código backend novo

1. Coloque casos de uso e repositórios no domínio proprietário. Controller
   chama service; não chama repository diretamente nem controller de outro
   módulo.
2. Separe requests, responses e entidades. Valide formato/presença na borda e
   invariantes no caso de uso. Não aceite do cliente owner ou estado que o
   servidor deve determinar.
3. Delimite `@Transactional` onde houver atomicidade necessária; use consultas
   `readOnly` quando apropriado. Evite transações longas e chamadas externas
   dentro delas.
4. Use UUID para novas identidades. Registros privados devem derivar owner do
   principal autenticado e filtrar cada leitura/mutação por owner.
5. Mapeie falhas de negócio ao ProblemDetail existente. Não exponha stack trace,
   senha, token, cookie, header Authorization, SQL ou dados internos no retorno
   ou nos logs.
6. Migrations aplicadas são imutáveis: mudanças usam migration incremental e
   teste PostgreSQL isolado. Não desabilite Flyway nem contorne a proteção do
   banco de testes.
7. Atualize OpenAPI/status/validação/testes quando o contrato mudar; preserve
   autorização e CSRF segundo a operação.

As regras completas de dependências, UUID, relações, timestamps, paginação,
N+1 e aceite estão em
[nexus-backend/docs/ARCHITECTURE.md](../nexus-backend/docs/ARCHITECTURE.md).
Limitações atuais de conta única, setup público, access token, refresh e rate
limiting estão em SECURITY.md; não presumir que recomendações futuras já estão
implementadas.

## Frontend

### Práticas existentes

- Código organizado por feature; Dashboard compõe domínios e `src/shared` contém
  infraestrutura utilizada por mais de um consumidor.
- Stores Zustand são fonte ativa dos dados locais; schemas Zod validam modelos e
  persistência. `DataResult` comunica falhas aos consumidores.
- `dashboardDataSource` compõe operações dos widgets. TanStack Query está
  instalado, mas ainda não integrado como fonte remota.
- TypeScript strict, ESLint, Vitest, Testing Library e Playwright estão
  configurados. Login/Dashboard usam carregamento sob demanda.

### Para código frontend novo

1. Mantenha UI e regras próximas à feature proprietária. Coloque algo em
   `shared` somente quando a infraestrutura não depender de uma feature e tiver
   consumidores reais.
2. Não duplique coleções entre Zustand e outro cache. Use seletores estreitos;
   evite inscrições em estado que o componente não apresenta. Use `memo`,
   `useMemo` e `useCallback` quando houver benefício mensurável.
3. Mantenha TypeScript strict; evite `any`, assertions não verificadas e dados
   externos sem validação. Valide payloads de API/storage com Zod ou mecanismo
   equivalente.
4. Preserve contratos/adaptadores. Retorne `DataResult` de falha quando
   aplicável, não mostre sucesso falso e mantenha formulários/rascunhos se a
   persistência falhar.
5. Evite gravações redundantes e debounce que possa perder dados. Não mude
   formato sem versionamento, snapshot e recuperação. Não sobrescreva versões
   futuras desconhecidas ou registros rejeitados.
6. Mantenha `FocusStore`/`FocusRuntime` como donos do Pomodoro; componentes
   visuais não criam timers, persistência ou listeners globais concorrentes.
7. Alegações de renderização ou bundle devem comparar condições equivalentes e
   separar medição de estimativa: [PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md).

Quando um endpoint de produtividade existir, integrar por domínio, validar as
respostas e manter uma única fonte ativa de registros. Não criar endpoints
fictícios.

## Acessibilidade e interface

Para componentes novos ou alterados:

- Use HTML semântico, nomes acessíveis coerentes com o texto visível e labels
  persistentes associados aos campos.
- Suporte teclado sem armadilhas, foco visível e camadas. Reutilize
  `useModalFocus`, `useDismissibleLayer`, registro de overlays e `BottomSheet`
  quando o comportamento corresponder.
- Associe instruções/erros aos controles; anuncie mudanças relevantes sem
  regiões live duplicadas/frequentes. Não anuncie os ticks do Pomodoro.
- Preserve contraste semântico, movimento reduzido, toque e reflow a 320 CSS px
  conforme aplicável; não transmita estado apenas por cor.
- Use testes por roles/labels, e axe nos estados pertinentes; automatização não
  substitui leitores de tela nem revisão humana.

Achados e evidências estão em [ACCESSIBILITY_BASELINE.md](ACCESSIBILITY_BASELINE.md).
Não declarar conformidade WCAG integral apenas por testes automatizados.

## Definition of Done

### Obrigatória para qualquer alteração

- Critérios de aceitação atendidos; estados de erro/pendência e limitações
  relevantes tratados ou registrados.
- Entradas externas validadas e dados sensíveis protegidos; nenhum segredo,
  fixture pessoal ou arquivo local entra no diff.
- Testes relevantes da camada alterada adicionados/atualizados sem enfraquecer
  segurança ou afrouxar expectativas apenas para obter aprovação.
- Revisar `git diff --check`, `git status` e diff completo; atualizar documentação
  responsável pelo comportamento alterado.
- Criar commit local Conventional Commit quando o fluxo da tarefa solicitar.
  Push/publicação não é parte automática da conclusão técnica.

### Condicionada ao escopo

- **Frontend de produto:** `npm run typecheck`, `npm run lint`,
  `npm run build` e Vitest. Executar Playwright + typecheck E2E quando rotas,
  autenticação, navegação, interações de browser, viewport ou layout forem
  afetados.
- **Backend de produto:** Java 21 e Maven Wrapper. Usar `verify` quando contrato,
  segurança, dependências, cobertura ou empacotamento fizerem parte da mudança.
  Testar no PostgreSQL de `nexus_test_db` quando persistência, migration, locks,
  transação ou consultas reais forem afetados.
- **Contratos entre camadas:** validar request/response e consumidor frontend se
  ambos forem alterados. E2E com mocks não substitui integração backend.
- **Persistência local/Pomodoro:** testar recuperação/falha, concorrência e
  timer conforme o ponto alterado; preservar chaves, IDs, versões, outbox e
  dados legados aplicáveis.
- **Acessibilidade:** axe e testes de teclado/foco para estados novos; validação
  manual/assistiva quando o risco exigir, sempre registrando o que foi feito.
- **Performance:** benchmark ou perfil comparável quando a tarefa afirmar ganho;
  análise estática isolada não sustenta métrica.
- **Documentação:** validar links e comandos contra scripts/configuração. Não
  exige suítes de produto nem conexão com bancos.

Os comandos e resultados históricos estão em [TESTING.md](TESTING.md).

## Checklist para um novo módulo

Use este checklist ao iniciar Anotações, Tarefas, Hábitos, Agenda, Projetos ou
outro domínio aprovado. É um roteiro de revisão, não autorização para ampliar o
escopo.

### Domínio e contratos

- [ ] Definir problema, ator, critérios de aceitação, estados vazios/erro e
      propriedade dos dados.
- [ ] Distinguir o que já existe no frontend do que será novo no backend.
- [ ] Delimitar modelo, criação/atualização, invariantes e contrato HTTP; não
      inventar endpoints.
- [ ] Escolher UUID, temporalidade, paginação/ordenação e política de exclusão
      quando aplicável.

### Backend, se fizer parte da entrega

- [ ] Criar pacote dono do domínio; adicionar controller/service/repository/DTOs
      somente quando necessários e manter dependências unidirecionais.
- [ ] Derivar owner do principal autenticado e autorizar cada leitura/escrita.
- [ ] Validar inputs, usar ProblemDetail e proteger CSRF/CORS conforme operação.
- [ ] Criar migration Flyway incremental somente se schema mudar; nunca editar
      migration aplicada.
- [ ] Testar unidade, contrato HTTP, autorização, transação e PostgreSQL apenas
      em `nexus_test_db`, conforme risco.

### Frontend e integração

- [ ] Implementar na feature proprietária; compartilhar infraestrutura somente
      com consumidores concretos.
- [ ] Manter uma única store/fonte ativa; definir adaptador local ou HTTP real.
- [ ] Validar dados recebidos/persistidos; preservar legado, rascunho e
      recuperação; expor falhas de armazenamento acessivelmente.
- [ ] Testar schemas, stores, componentes e E2E conforme escopo; identificar
      mocks de API como mocks.

### Segurança, acessibilidade e qualidade

- [ ] Não registrar segredos, tokens, conteúdo privado ou dados pessoais de teste.
- [ ] Garantir semântica, labels, teclado/foco, contraste, toque, reflow e
      movimento reduzido relevantes ao módulo.
- [ ] Avaliar consultas, renderizações e gravações; medir alegações de
      performance de forma comparável.
- [ ] Atualizar API, arquitetura, testes, desenvolvimento ou segurança somente
      nas fontes responsáveis; verificar links.
- [ ] Registrar limitações, revisar diff e executar verificações condicionais da
      Definition of Done.

## Referências

- [Arquitetura geral e módulos](ARCHITECTURE.md)
- [Roadmap e pendências](ROADMAP.md)
- [Estado técnico atual](PROJECT_STATUS.md)
- [Contribuição, branches e versionamento](../CONTRIBUTING.md)
- [Guia de desenvolvimento](DEVELOPMENT.md)
- [Testes e relatórios](TESTING.md)
- [Decisões arquiteturais](adr/README.md)
- [Segurança backend](../nexus-backend/docs/SECURITY.md)
- [Contratos REST](../nexus-backend/docs/API.md)
- [Arquitetura backend](../nexus-backend/docs/ARCHITECTURE.md)
- [Arquitetura frontend](../nexus-frontend/docs/architecture/frontend-modules.md)
