# Roadmap do NEXUS

> **Estado do editor Notes (AN.7.3.B):** Tiptap foi adotado definitivamente por decisão do proprietário; protótipos e dependências BlockNote foram removidos. A demonstração segue sem persistência. AN.8 (integração remota/importação) não foi iniciada.

Este documento registra a direção proposta do produto e o estado verificável
no repositório. É planejamento sujeito a revisão; não é cronograma, promessa de
entrega nem espelho do quadro de atividades. O quadro Trello acompanha tarefas
executáveis. Não são atribuídos percentuais ou datas às fases.

## Como interpretar o estado

- **Implementado:** existe no código e há evidência nos documentos/testes
  indicados.
- **Parcial:** existe uma parte utilizável, mas o escopo maior descrito ainda
  não existe.
- **Planejado:** direção aprovada para discussão, ainda sem implementação ou
  requisitos detalhados suficientes.
- **Dívida técnica:** limitação existente que merece decisão ou trabalho
  técnico.
- **Bloqueador de publicação:** condição que deve ser resolvida antes da forma
  de publicação indicada. Não confundir com impedimento ao desenvolvimento
  local.

## Fase 1 — Fundação e revisão técnica

A fundação atual foi validada para continuar o desenvolvimento incremental. A
revisão técnica das etapas 1–9.7 e a validação final 10.1–10.7 foram concluídas
nos respectivos escopos, conforme o relatório de [validação final](FINAL_VALIDATION.md).
Limitações de segurança, compatibilidade e testes permanecem registradas. A
conclusão da revisão não significa conclusão do produto, prontidão para produção
ou conformidade integral com WCAG.

| Área | Estado verificável |
| --- | --- |
| Autenticação e perfil | **Implementado parcialmente:** API de auth/user, JWT, refresh em cookie HttpOnly, CSRF, logout e rotas protegidas. O setup inicial permanece público. |
| Sessões | **Implementado parcialmente:** rotação e revogação do refresh token apresentado; access JWT pode permanecer válido até expirar. Não há família de tokens nem revogação imediata do access token. |
| Backend modular | **Implementado:** monólito modular Spring Boot, com `auth`, `user` e `shared` em produção; PostgreSQL/Flyway para usuários e sessões. |
| Frontend por features | **Implementado:** React/TypeScript strict, features por domínio, shared e carregamento sob demanda das rotas principais. |
| Dashboard | **Implementado:** shell desktop/mobile, personalização e widgets compactos com operações locais dos domínios. As páginas completas de domínio não existem. |
| Persistência de produtividade | **Implementado localmente:** Zustand, Zod, `localStorage` versionado, compatibilidade legada e recuperação. Não sincroniza com PostgreSQL e não é isolado por usuário. |
| Pomodoro | **Implementado como widget global:** FocusStore/FocusRuntime, deadline, recuperação e coordenação interabas com garantias limitadas pelo `localStorage`. Não existe página completa de foco. |
| Testes automatizados | **Implementado:** suítes backend, Vitest e Playwright; os E2E atuais simulam a API. Consulte a execução mais recente e limitações em [TESTING.md](TESTING.md) e [FINAL_VALIDATION.md](FINAL_VALIDATION.md). |
| Performance | **Auditada e otimizada em etapas anteriores:** bundle dividido por rota e baselines documentados. Medições de ambiente local não representam produção. |
| Acessibilidade | **Auditada e corrigida em escopos determinados:** teclado, foco, contraste e axe em estados selecionados. Dispositivos físicos, leitores de tela e zoom real permanecem pendentes; não há declaração de conformidade integral. |
| Documentação | **Implementada:** guias de arquitetura, desenvolvimento, testes, padrões, segurança, API e baselines; este roadmap é uma proposta de evolução. |

## Fase 2 — Páginas completas dos domínios

A ordem abaixo é uma proposta para orientar planejamento e pode ser revista após
requisitos, dependências e riscos de cada módulo. Funcionalidades além do que
está documentado devem ser definidas antes de serem tratadas como compromisso.

### 1. Anotações

- **Objetivo:** evoluir as anotações recentes do Dashboard para uma experiência
  completa de domínio.
- **Estado atual:** captura rápida e CRUD recente continuam locais no Dashboard;
  a rota `/notes/*` apresenta um shell responsivo com leitura local somente e
  uma demonstração separada do editor em `/notes/prototype`. O protótipo usa
  conteúdo sintético em memória e não grava anotações. A página ainda não
  integra a API remota. Requisitos consolidados na
  [AN.1](modules/notes/REQUIREMENTS.md); o proprietário aprovou a direção de
  editor por blocos, três painéis desktop e telas mobile independentes.
- **Dependências:** store, schema Zod, persistência validada, contratos de dados
  e `dashboardDataSource` existentes.
- **Escopo já documentado:** o plano do módulo organiza AN.1–AN.10; AN.1
  consolidou RF01–RF40, prioridades, critérios de aceite e decisões pendentes.
  A proposta de layout e fluxos está especificada em
  [AN.2](modules/notes/UX_DESIGN.md). A arquitetura do módulo e a avaliação do
  editor estão registradas em
  [AN.3](modules/notes/ARCHITECTURE.md) e
  [avaliação das bibliotecas](modules/notes/EDITOR_EVALUATION.md); BlockNote
  0.57.1 foi prototipado na AN.7 como decisão histórica. Resultados e limites
  estão em [EDITOR_IMPLEMENTATION.md](modules/notes/EDITOR_IMPLEMENTATION.md).
  A modelagem de dados AN.4 está implementada e descrita em
  [DATA_MODEL.md](modules/notes/DATA_MODEL.md); serviços e contratos REST foram
  implementados na AN.5 e estão descritos em
  [API_CONTRACT.md](modules/notes/API_CONTRACT.md). A página visual AN.6 foi
  refinada na AN.6.1 (navegação global e indicador de foco). O protótipo do
  editor foi validado na AN.7; persistência, autosave e integração remota seguem
  pendentes para AN.8. O refinamento AN.7.1 corrigiu a hierarquia de rolagem,
  o acesso à demonstração, o estado visual da navegação mobile e a densidade do
  editor. AN.7.2 e AN.7.3 compararam os protótipos sem alterar o contrato. Na
  AN.7.3.B, o proprietário aprovou Tiptap como editor definitivo, BlockNote e
  suas dependências exclusivas foram removidos e a comparação foi encerrada.
  A demonstração Tiptap segue temporária, sem persistência; ver
  [EDITOR_IMPLEMENTATION.md](modules/notes/EDITOR_IMPLEMENTATION.md) e o
  histórico em [EDITOR_COMPARISON.md](modules/notes/EDITOR_COMPARISON.md).
- **Backend/frontend:** endpoints autenticados existem após AN.5. A interface
  AN.6/AN.6.1 permanece somente leitura sobre o store legado e não consome a
  API backend. Integração
  remota e migração progressiva ainda não estão implementadas; decidir
  cache/offline e importação por etapa.
- **Segurança:** conteúdo privado deve ser associado ao usuário no servidor;
  definir importação, conflito e retenção local sem enviar conteúdo a serviços
  externos sem decisão explícita.
- **Acessibilidade/testes:** reutilizar formulários, foco e feedback; cobrir
  busca, edição, erro, dados legados, teclado, reflow e privacidade.

### 2. Tarefas

- **Objetivo:** oferecer uma página para gerenciamento completo das tarefas.
- **Estado atual:** criar, concluir e excluir pelo Dashboard; edição completa
  e página própria não estão implementadas.
- **Dependências:** task store/schema, operações assíncronas e
  `dashboardDataSource`.
- **Escopo já documentado:** a página e edição completa permanecem planejadas;
  filtros, recorrência e outras capacidades não são presumidos.
- **Backend:** não há API de tarefas. Será necessária para persistência
  sincronizada e isolada por usuário; manter modo local ou offline é decisão
  futura.
- **Segurança:** filtrar cada operação pela identidade autenticada e não aceitar
  owner enviado pelo cliente.
- **Acessibilidade/testes:** manter ações semanticamente independentes e testar
  formulário, conclusão, falha de storage, autorização, teclado e mobile.

### 3. Hábitos

- **Objetivo:** disponibilizar uma experiência completa para acompanhar os
  hábitos além do resumo do Dashboard.
- **Estado atual:** criação, registro de dias e exclusão existem no widget; não
  há página completa.
- **Dependências:** habit store/schema, cálculo de sequência e composição do
  Dashboard.
- **Escopo já documentado:** página própria; calendário ou análise adicional
  ainda depende de definição.
- **Backend:** não há endpoints de hábitos. API será necessária para
  sincronização por conta, com decisão explícita sobre dados locais e offline.
- **Segurança:** propriedade por usuário para hábitos e respectivos registros.
- **Acessibilidade/testes:** estados registrados não devem depender somente de
  cor; testar datas controladas, sequências, storage e isolamento por owner.

### 4. Agenda

- **Objetivo:** oferecer uma visualização completa dos eventos do calendário.
- **Estado atual:** criação e exclusão de eventos pelo Dashboard; não há página
  própria nem edição completa.
- **Dependências:** agenda store/schema e convenções temporais dos contratos.
- **Escopo já documentado:** página completa; visualizações, recorrência,
  notificações e sincronização externa não estão especificadas.
- **Backend:** não há API de agenda. Integração será necessária para sincronizar
  dados entre contas/dispositivos, se esse for o requisito decidido.
- **Segurança:** validar acesso por usuário; definir fuso/instantes sem
  reinterpretar dados legados.
- **Acessibilidade/testes:** testar datas, horários, navegação de calendário
  quando definida, teclado, zoom e apresentação de eventos sem depender de cor.

### 5. Projetos e metas

- **Objetivo:** expandir o resumo de projetos para experiência completa e
  definir se metas serão parte do domínio ou módulo relacionado.
- **Estado atual:** projetos têm criação, edição, exclusão, cores, progresso e
  prazo opcionais no Dashboard. Não existe página completa nem módulo de metas.
- **Dependências:** project store/schema/cores; metas não têm modelo ou contrato
  implementado.
- **Escopo já documentado:** página de projetos e possível domínio de metas;
  relacionamento e capacidades específicas de metas precisam de requisitos.
- **Backend:** não há API de projetos ou metas. Integração só após definir
  ownership e relação entre os domínios.
- **Segurança:** propriedade do usuário em projetos e metas; validar campos e
  autorização em cada operação.
- **Acessibilidade/testes:** seletor de cor com nomes acessíveis, progresso
  semântico e testes de limites, edição, exclusão e persistência.

### 6. Foco

- **Objetivo:** avaliar uma página completa para os recursos de foco existentes.
- **Estado atual:** Pomodoro global funcional no widget, com foco, pausa curta,
  pausa longa e histórico local. Não há página própria.
- **Dependências:** FocusStore, FocusRuntime, coordenação interabas e
  persistência/recuperação atuais.
- **Escopo já documentado:** página completa; relatórios ou modos adicionais
  não foram definidos e não são assumidos.
- **Backend:** histórico e estado não têm API e não são isolados por usuário.
  Sincronização remota exige uma política de autoridade, conflitos, idempotência
  e convivência com execução offline.
- **Segurança:** não misturar históricos entre contas no mesmo perfil local;
  definir propriedade e política de sessão antes de habilitar múltiplas contas.
- **Acessibilidade/testes:** preservar timer único, anúncio apenas de conclusão,
  movimento reduzido e cobertura de recuperação/concorrência.

### 7. Biblioteca de conhecimento

- **Objetivo:** explorar uma biblioteca como área de conhecimento do produto.
- **Estado atual:** planejada como conceito; não há página, modelo, store,
  contrato ou conteúdo implementado.
- **Dependências:** requisitos de conteúdo, relação com anotações e critérios
  de pesquisa precisam ser definidos antes de modelar.
- **Escopo já documentado:** somente a existência da ideia de biblioteca; não
  se presume importação, compartilhamento ou formatos específicos.
- **Backend:** decisão pendente após definir conteúdo, acesso e escala.
- **Segurança:** classificar conteúdo e definir acesso/retention antes de
  armazenamento remoto.
- **Acessibilidade/testes:** definir navegação e formatos semânticos com os
  requisitos; aplicar padrões de teclado e validação pertinentes.

### 8. Perfil e configurações

- **Objetivo:** tornar disponível uma área completa de consulta/edição do perfil
  e preferências da aplicação.
- **Estado atual:** API de perfil existe e o menu mostra dados autenticados e
  oferece ações de perfil/configurações, mas não foram criadas páginas próprias
  para essas opções; logout funcional está implementado.
- **Dependências:** auth store, endpoints existentes de `/api/v1/users/me`,
  sessão/CSRF e preferências do Dashboard.
- **Escopo já documentado:** páginas de perfil e configurações; itens editáveis
  e preferências adicionais não devem ser presumidos.
- **Backend:** usar contrato existente para perfil; alterações ao contrato
  devem ser versionadas/testadas. Configurações locais podem permanecer locais
  quando não forem dados de conta.
- **Segurança:** validar autorização, CSRF e proteção de dados; nunca limpar
  dados de produtividade por logout sem decisão de produto.
- **Acessibilidade/testes:** formulários rotulados, feedback de autenticação e
  persistência, navegação por teclado e sessões expiradas.

### 9. Funcionalidades de inteligência artificial

- **Objetivo:** avaliar uso de IA após estabelecer requisitos e política de
  privacidade.
- **Estado atual:** ideia planejada; nenhuma funcionalidade, fornecedor ou
  endpoint foi implementado.
- **Dependências:** definição de caso de uso, arquitetura, custos, provedor,
  consentimento, retenção e limites de dados.
- **Backend:** provável ponto de controle para segredos de provedor, sujeito a
  decisão arquitetural; nenhum endpoint deve ser presumido.
- **Segurança:** classificação e minimização de dados, consentimento, gestão de
  segredos, abuso e política de retenção.
- **Acessibilidade/testes:** definir comportamento de espera, erro, revisão e
  controle do usuário; testar sem enviar conteúdo real a serviços externos.

### 10. PWA e preparação para publicação

- **Objetivo:** avaliar instalação PWA e preparar uma publicação controlada.
- **Estado atual:** PWA/publicação planejadas; infraestrutura de produção não foi
  validada e o backend não deve ser exposto publicamente nas condições atuais.
- **Dependências:** resolução dos bloqueadores abaixo, requisitos de offline,
  domínio, TLS, observabilidade, backup/recuperação e processo operacional.
- **Backend:** implantação, origem confiável, banco suportado e configuração de
  produção exigem validação específica; não há ambiente de produção confirmado.
- **Segurança:** resolver o bootstrap e os itens bloqueadores; validar segredos,
  cookies, CORS, rate limiting, backups e resposta a incidentes.
- **Acessibilidade/testes:** dispositivos físicos e tecnologias assistivas;
  E2E com backend real em ambiente isolado; smoke/rollback e medições de
  performance em infraestrutura representativa.

## Fase 3 — Integração progressiva dos dados com a API

Não significa remover automaticamente todo o `localStorage`. A migração deve
ser feita por domínio, quando contrato backend real, autorização, ownership e
política de dados estiverem definidos.

1. Reutilizar modelos/contratos Zod e contratos assíncronos já existentes;
   revisar diferenças entre o modelo local e o API sem alterar silenciosamente
   IDs ou timestamps.
2. Implementar endpoint e persistência PostgreSQL/Flyway do domínio somente
   após requisitos e migração de schema aprovados; nenhum endpoint de
   produtividade existe hoje.
3. Adicionar adaptador HTTP validando respostas. Substituir o adaptador local
   no ponto de composição e manter uma única fonte ativa para a coleção.
4. Planejar importação local com cópia recuperável, deduplicação, conflitos,
   retries, rollback e confirmação; não descartar o original até validar
   sucesso e política de retenção.
5. Considerar cache remoto (incluindo TanStack Query), invalidação e sincronismo
   junto do primeiro fluxo real, sem duplicar coleção autoritativa entre Query
   e Zustand.
6. Decidir separadamente se algum dado continuará disponível offline e como
   funcionará cache, expiração, conflitos, logout e troca de usuário. Offline e
   sincronização entre dispositivos ainda são decisões pendentes.

## Dívidas técnicas e publicação

### Bloqueadores efetivos para exposição pública

| Pendência | Impacto e prioridade | Dependências | Condição para resolver |
| --- | --- | --- | --- |
| Setup inicial público sem segredo de bootstrap ou rate limit próprio | **Bloqueador de publicação — alta:** a primeira requisição válida pode reivindicar a conta única antes do provisionamento. | Política de provisionamento e contrato de segurança. | Implementar e testar bootstrap restrito/uso único ou processo seguro equivalente; impedir setup aberto em implantação pública; validar abuso e operação. |
| Credencial PostgreSQL anteriormente presente no histórico Git | **Bloqueador de segurança — alta até comprovada rotação:** limpar o histórico não invalida a credencial, cópias antigas ou backups. | Acesso administrativo ao serviço que usava a credencial e inventário dos backups/consumidores. | Rotacionar/revogar a credencial afetada, atualizar consumidores autorizados e verificar retenção/acesso a backups e cópias do histórico. Não incluir valor no repositório/documentação. O registro local informa correção/sincronização do histórico, não comprova rotação. |
| Backups/cópias com dados ou segredos sensíveis sem política comprovada | **Bloqueador de publicação — alta:** cópias podem preservar informação removida do repositório ativo. | Inventário dos locais de backup, retenção e responsáveis. | Confirmar controles de acesso, criptografia, retenção e eliminação segura conforme política aprovada; verificar cópias de segurança do histórico anterior. |
| Licença do projeto indefinida | **Bloqueador para distribuição pública/open source — alta:** não há concessão de direitos de redistribuição no repositório. | Decisão expressa do proprietário e revisão adequada. | Proprietário escolher/aprovar licença e adicionar o arquivo correspondente. Não presumir licença nesta etapa. |

O bloqueador do setup é explícito na [política de segurança](../nexus-backend/docs/SECURITY.md).
Nenhum desses itens foi resolvido pelo roadmap; as condições acima precisam de
evidência antes de publicação.

### Riscos importantes e condições específicas

| Pendência | Impacto/prioridade | Dependências | Condição ou decisão |
| --- | --- | --- | --- |
| Revogação de sessão limitada | **Alta para requisitos de revogação imediata:** logout revoga o refresh apresentado, mas access JWT stateless pode viver até sua expiração; não há famílias/detecção de reuse. | Modelo de ameaça, custo e arquitetura de sessão. | Aprovar política explícita (janela atual ou revogação mais forte), implementar e testar antes de prometer revogação imediata. |
| Coordenação do refresh entre abas | **Média/alta para sessões com múltiplas abas:** concorrência pode gerar uma renovação inválida, apesar do lock no backend para o mesmo token. | Coordenação cliente e requisitos de navegadores/múltiplas instâncias. | Validar single-flight/coordenação e UX em refresh simultâneo; não alegar garantia distribuída sem teste. |
| Dados de produtividade sem isolamento por usuário | **Bloqueador para suporte multiusuário/uso compartilhado do mesmo perfil:** stores locais são compartilhados no navegador e não pertencem à sessão. | Modelo de propriedade, APIs por domínio e migração local segura. | Associar dados remotos ao usuário autenticado e decidir isolamento/limpeza/cache local na troca de conta; migrar por domínio com recuperação. |
| Rate limiting em memória | **Média, condicional à escala:** limite não é compartilhado entre processos e reinicia com a aplicação. | Topologia de implantação, proxy confiável e volume. | Para múltiplas instâncias/exposição maior, escolher proxy/WAF ou solução compartilhada e validar IP confiável, limites e `Retry-After`. |
| PostgreSQL 19 acima da faixa formalmente verificada pelo Flyway | **Média, condicional à versão do servidor:** testes locais passaram, mas não demonstram suporte oficial. | Matriz oficial da versão de Flyway/driver selecionada. | Usar PostgreSQL formalmente coberto ou validar a combinação suportada antes de produção; manter aviso enquanto não houver evidência. |
| E2E sem backend real | **Média:** Playwright exercita a UI com APIs simuladas; não valida fluxo React–Spring–PostgreSQL ponta a ponta. | Ambiente isolado, dados sintéticos e integração segura com `nexus_test_db` ou ambiente efêmero autorizado. | Criar suíte de integração real isolada, mantendo o E2E mockado para feedback rápido. |

### Melhorias desejáveis / validações pendentes

| Item | Impacto e dependências | Critério de conclusão |
| --- | --- | --- |
| Dispositivos físicos, leitores de tela e zoom real | Evidência de acessibilidade/uso real; requer Windows/NVDA, Android/TalkBack e iOS/VoiceOver acessíveis. | Executar roteiro em [ACCESSIBILITY_BASELINE.md](ACCESSIBILITY_BASELINE.md), registrar navegador/dispositivo e problemas; axe sozinho não substitui. |
| Performance em infraestrutura representativa | Baseline local não representa produção; requer ambiente, dados e rede controlados. | Repetir medição comparável de bundle, web vitals, SQL e concorrência; registrar amostra, configuração e limites. |
| Hospedagem local de fontes | Reduz dependência externa, mas arquivos WOFF2/licenças oficiais verificáveis não estavam disponíveis. | Obter arquivos de origem oficial e licença, selecionar pesos/subsets e comparar aparência/performance. |
| Testes arquiteturais ArchUnit | Decisão adiada até módulos suficientes e fronteiras concretas. | Reavaliar regras após crescimento do backend; adicionar dependência/testes quando regras forem estáveis e úteis. |
| Política de cache/offline e importação local→API | Decisão de produto/arquitetura; risco de duplicação/perda/conflito. | Definir autoridade, expiração, retries, conflitos, isolamento e retenção antes de implementar. |
| Política formal de contribuição e manutenção pública | `CONTRIBUTING.md` descreve fluxo proposto, mas não identifica mantenedores nem processo de aprovação. | Proprietário definir responsáveis, licença e modelo de revisão caso haja colaboradores externos. |

Consulte [SECURITY.md](../nexus-backend/docs/SECURITY.md),
[PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md),
[ACCESSIBILITY_BASELINE.md](ACCESSIBILITY_BASELINE.md) e
[DOCUMENTATION_AUDIT.md](DOCUMENTATION_AUDIT.md) para evidências e histórico.

## Processo recomendado por módulo

O fluxo recomendado é: levantar requisitos e critérios de aceite; distinguir
estado existente de escopo novo; definir regras/invariantes e modelo; aprovar
contratos; planejar segurança e migração; implementar backend quando houver
necessidade real; implementar a feature frontend com uma fonte ativa de dados;
integrar por adaptadores; adicionar testes proporcionais; validar segurança,
performance e acessibilidade conforme o risco; atualizar documentos
responsáveis; revisar o diff e criar commit local. A Definition of Done e o
checklist estão em [ENGINEERING_STANDARDS.md](ENGINEERING_STANDARDS.md).

Não há implementação de módulo autorizada por este roadmap. A ordem e os
critérios devem ser revistos antes de cada iniciativa.

## Fontes de verdade

- [README](../README.md): resumo e estado geral do produto.
- [Arquitetura](ARCHITECTURE.md): limites e integração entre camadas.
- [Estado técnico atual](PROJECT_STATUS.md): snapshot de implementação e qualidade.
- [Desenvolvimento](DEVELOPMENT.md): configuração local e troubleshooting.
- [Testes](TESTING.md): suítes, comandos e limitações.
- [Padrões de engenharia](ENGINEERING_STANDARDS.md): DoD e checklist.
- [API](../nexus-backend/docs/API.md) e [segurança](../nexus-backend/docs/SECURITY.md): estado backend real.
- [ADRs](adr/README.md): decisões arquiteturais registradas.

## Comparação tecnológica AN.7.2

As demonstrações BlockNote e Tiptap estão disponíveis separadamente e carregam
sob demanda. A PoC Tiptap utiliza conteúdo sintético não persistido. A
comparação de builds isolados e cinco sessões Chromium por cenário favoreceu
Tiptap em custo de carregamento neste ambiente; as limitações e a matriz de
decisão estão em [EDITOR_COMPARISON.md](modules/notes/EDITOR_COMPARISON.md).
Essa recomendação não é adoção definitiva. A decisão do proprietário precede a
AN.8. Backend e persistência local seguem intocados, e a integração remota ainda
não começou.

## Equivalência AN.7.3

O refinamento funcional e visual dos protótipos está registrado em
[EDITOR_COMPARISON.md](modules/notes/EDITOR_COMPARISON.md). As listas e checklists
do Tiptap foram corrigidas; os adapters exercitam conversões cruzadas de
conteúdo vazio/preenchido e metadados. Tiptap segue como recomendação comparativa
pela menor emissão e tempo de abertura medido, sem decisão de adoção. O destaque
de sintaxe não foi comparado por indisponibilidade de consulta/instalação dos
pacotes e continua como lacuna. A suíte Playwright serial fechou em 43/44: os
oito axe passaram, mas o teste de transferência concorrente do FocusRuntime
voltou a observar somente uma conclusão; a causa exata segue não determinada e
não houve aumento de timeout/retry. A etapa fica parcial enquanto esse teste
intermitente não for explicado e o proprietário não aprovar a avaliação
visual/tecnológica. AN.8 permanece bloqueada até decisão explícita sobre editor.
# Anotações — estado da AN.7

A AN.7 possui um protótipo interativo do editor BlockNote 0.57.1 em
`/notes/prototype`, isolado de dados reais e sem persistência. Isso valida o
fluxo técnico inicial, não representa conclusão da integração do módulo. O
chunk do editor é substancial e sua redução/aceitação deve ser revisitada antes
da integração AN.8. A sequência posterior do roadmap não muda.

Detalhes: [implementação do editor](modules/notes/EDITOR_IMPLEMENTATION.md) e
[avaliação tecnológica](modules/notes/EDITOR_EVALUATION.md).
