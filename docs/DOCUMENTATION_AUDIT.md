# Auditoria da documentação do NEXUS — etapa 9.1

Data: 12/12/2026. Esta etapa inventaria e compara documentação; não altera
código de produto, configuração, dependências, migrations ou dados. O estado do
Git estava limpo no início, no commit `19173c81`.

## Escopo e método

Inventário dos arquivos Markdown versionados, documentos DOCX presentes no
workspace, READMEs e configurações relevantes de frontend e backend. Comparei
com `package.json`, `pom.xml`, scripts, propriedades Spring, rotas dos
controllers e estrutura de diretórios. Verifiquei referências relativas a
arquivos em 11 Markdown presentes; não encontrei caminhos relativos quebrados.
Fragmentos de heading (`#...`) não foram validados automaticamente.

Revisei documentação e exemplos para credenciais, tokens e caminhos locais sem
copiar valores para o relatório. Um scan por padrões encontrou apenas falsos
positivos de nomes de variáveis/rotas e configurações de exemplo; não identifiquei
credenciais reais ou tokens em documentação versionada. O único `.env*`
encontrado é `.env.example`. Há uma chave JWT determinística com fallback apenas
em `nexus-backend/src/test/resources/application-test.properties`; é dado de
teste e não foi exposto aqui. Os DOCX também foram inspecionados por padrões de
segredo, sem ocorrências.

## Inventário

### Documentos Markdown versionados

| Caminho | Finalidade e público | Conteúdo / estado | Dependências, ausências e duplicações |
| --- | --- | --- | --- |
| `README.md` | Visão de entrada para qualquer pessoa que clone o repositório | **Inexistente na raiz.** | Lacuna P1: não há mapa do produto, pré-requisitos, links ou fluxo inicial para os dois módulos. |
| `docs/ACCESSIBILITY_BASELINE.md` | Registro de auditoria para frontend, design e QA | Atualizado até 8.7; reúne achados por etapa, evidências, contrastes, WCAG avaliada e pendências assistivas. | Histórico longo, apropriado como registro de baseline. Linka a arquitetura frontend; não substitui validação manual. Métricas de teste são fotografia da 8.7. |
| `docs/PERFORMANCE_BASELINE.md` | Registro de medições para frontend/backend e QA | Baseline 7.1 e atualizações 7.2–7.7; inclui metodologia, bundle, carregamento, persistência e backend. As seções são snapshots históricos, não métricas atuais da etapa 9. | Usa documentação e configs de ambos os módulos. Os snapshots iniciais e intermediários repetem números porque documentam comparações; não são duplicação acidental. Necessita índice/resumo com data da medição mais recente quando voltar a ser revisado. |
| `nexus-frontend/README.md` | Entrada de quem desenvolve o frontend | Tem contratos de dados, persistência, recuperação e comandos de teste. Parte inicial é pertinente; seções posteriores ainda são o template genérico do Vite (plugins/React Compiler). | Faltam Node/npm suportados, `npm install`, `npm run dev`, configuração da API local e link para arquitetura/performance/acessibilidade. `npm test` é válido, mas o inventário de comandos não inclui a nova suíte axe nominalmente. |
| `nexus-frontend/docs/architecture/frontend-modules.md` | Arquitetura e convenções para módulos frontend | Descreve estrutura, dependências, persistência e decisões da etapa 4; acrescenta critérios de acessibilidade. | Útil e coerente estruturalmente. Está em inglês enquanto a maioria dos documentos está em português. A seção Stage 4 registra corretamente métricas antigas (118 Vitest/14 E2E e cobertura 84,26%), mas pode ser confundida com estado atual se lida sem contexto. |
| `nexus-frontend/docs/architecture/focus-runtime.md` | Arquitetura e operação do Pomodoro | Descreve runtime, deadline, Web Locks, fallback por lease, sincronização, logout e testes. Inclui limitações de last-write-wins e ausência de isolamento por usuário. | Atual e específico; depende dos contratos de `features/focus` e persistência. Não deve ser replicado integralmente em README. |
| `nexus-frontend/e2e/README.md` | Desenvolvedores executando Playwright | Explica Chromium, servidor Vite, respostas simuladas, isolamento, credenciais em memória, traces e relatório. | Atual quanto ao isolamento. Não informa que a suíte cresceu para 34 testes nem que seis varrem axe; convém referenciar baseline de acessibilidade em vez de duplicar instruções. |
| `nexus-backend/README.md` | Instalação e operação local do backend | Guia detalhado de Windows/IntelliJ, Java 21, Maven Wrapper, PostgreSQL, variáveis, perfis, segurança, teste DB, JaCoCo e ProblemDetail. | Bom guia operacional; links para arquitetura, segurança e API. Explica a separação de `nexus_db` e `nexus_test_db`. Pode destacar `mvnw verify` como comando completo e linkar o conjunto documental. |
| `nexus-backend/docs/API.md` | Frontend e consumidores HTTP | Documenta rotas existentes, DTOs, status, erros, CSRF, cookies e Swagger. As rotas verificadas correspondem aos mappings atuais de auth/user. | Atual; depende dos controllers e DTOs. Expõe claramente o risco do setup público sem rate limit/segredo bootstrap, e não apresenta o segredo como implementado. O exemplo de senha é explicitamente fictício. |
| `nexus-backend/docs/SECURITY.md` | Desenvolvedores e responsáveis pela implantação | Política JWT/refresh, rate limit, CORS/CSRF, cookies, transações, logging e configuração. | Coerente com os perfis atuais. Registra limitações reais: access JWT continua válido até expirar após logout; sem famílias de refresh token; rate limit em memória; setup público sem bootstrap e deve ser provisionado em janela controlada. |
| `nexus-backend/docs/ARCHITECTURE.md` | Desenvolvedores backend | Arquitetura atual/proposta, camadas, persistência, API, integração futura e validação 6.7. | Convenções e limites estão claros. A seção 6.7 preserva 71 testes e cobertura daquele momento; é histórica, enquanto os resultados posteriores de performance registram 72 testes. Deve continuar rotulada como snapshot, não atualizada retroativamente. |

### Outros documentos e materiais no workspace

| Caminho | Estado e finalidade | Avaliação |
| --- | --- | --- |
| `Documentação/Nexus.docx` | DOCX local: blueprint geral do produto, versão 1.0; 1.132 parágrafos extraídos. | Planejamento de produto/identidade, não fonte normativa do código atual. Está fora da lista de arquivos versionados. Deve ser marcado como histórico ou migrado conscientemente antes de ser usado como especificação atual. |
| `Documentação/NEXUS — Documento Oficial de Arquitetura Técnica.docx` | DOCX local: blueprint técnico v1.0, informa 26 decisões concluídas; 431 parágrafos. | Duplica o assunto do DOCX v2 e de `nexus-backend/docs/ARCHITECTURE.md`, mas representa planejamento anterior. Fora dos documentos versionados. |
| `Documentação/NEXUS — Documento Oficial de Arquitetura Técnica (1).docx` | DOCX local: arquitetura v2.0, declara “pronto para iniciar a implementação”; 742 parágrafos. | Status está defasado em relação ao projeto já implementado e auditado. Duplicação explícita com a versão v1. Não utilizar como referência operacional sem revisão. Nenhum dos três DOCX mostrou padrão de credencial durante a inspeção. |
| `nexus-backend/HELP.md` | Modelo Spring Initializr presente localmente e ignorado pelo `.gitignore`; não está versionado. | Não é documentação do produto; contém links genéricos de scaffold (inclusive material de Gateway, sem declaração correspondente na documentação do backend). Não usar como fonte de dependências ou arquitetura. |

### Configuração que também documenta operação

| Caminho | Conteúdo e estado |
| --- | --- |
| `.gitignore`, `nexus-frontend/.gitignore`, `nexus-backend/.gitignore` | Excluem env locais, dependências, builds, cobertura, relatórios E2E, `target` e IDE. `.env.example` é permitido explicitamente; relatórios gerados permanecem ignorados. |
| `nexus-backend/.env.example` | Valores demonstrativos/placeholders para perfil dev; declara que não é carregado automaticamente pelo Spring. Aponta ao banco `nexus_db` de desenvolvimento local; não deve ser reaproveitado para o perfil test. |
| `application.properties`, `application-dev.properties`, `application-prod.properties`, `src/test/resources/application-test.properties` | Centralizam defaults e perfis. Dev usa `Secure=false`/OpenAPI local; prod requer variáveis e `Secure=true`, desativa SQL detalhado e Swagger; test usa variáveis `NEXUS_TEST_DB_*`, URL fallback para o banco de teste e proteção que confere o nome do banco. |
| `nexus-backend/pom.xml`, `.mvn/wrapper/maven-wrapper.properties` | Java 21, Spring Boot 4.2.0, Enforcer, JaCoCo e agente Mockito; Maven Wrapper fixado na configuração versionada. |
| `nexus-frontend/package.json`, `package-lock.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `tsconfig*.json` | Scripts e configuração efetiva de build, lint, testes, typechecks e Playwright. Versões observadas incluem React 19.3.1, Vite 8.4.x, TypeScript 6.0.x, Vitest 5.1.x, Playwright 1.65.2 e axe 4.14.1. `package.json` não declara `engines`; o pacote axe requer Node >=22.12, mas esse pré-requisito não está no README. |

Não há documentação de contribuição (`CONTRIBUTING.md`), licença do projeto (`LICENSE`/`NOTICE`), README principal nem guia de testes único. O frontend e backend explicam partes dos testes separadamente; E2E também tem seu próprio guia. Não existe diretório ADR. O arquivo de referência de API/arquitetura do backend é separado corretamente dos detalhes frontend; não há uma página que conecte os dois para onboarding.

## Consistência com a implementação

### Confirmado

- Backend: Java 21, Maven Wrapper, Spring Boot 4.2.0 e PostgreSQL/Flyway conferem com `pom.xml`, Wrapper e profiles. Configurações test/prod estão separadas; a proteção do teste impede escolher banco diferente de `nexus_test_db`. Não acessei nenhum banco nesta auditoria.
- `nexus-backend/docs/API.md` usa `/api/v1`; os mappings atuais são `/api/v1/auth` (csrf, login, refresh, logout) e `/api/v1/users` (setup, me), compatíveis com o contrato descrito. `ProblemDetail` e a exceção de refresh estão documentados.
- `.env.example` contém placeholders, não valores reais, e explicita que Spring não carrega o arquivo. A variável de banco nele é de desenvolvimento; README separa as variáveis de teste. Perfis de produção não usam defaults de credenciais locais.
- Frontend: scripts em `package.json` correspondem às instruções de teste e build; os adaptadores locais continuam documentados como fonte única de estado. README do E2E corretamente afirma que Playwright intercepta `/api/v1/**` e não integra com PostgreSQL.
- `ACCESSIBILITY_BASELINE.md` é a referência documental mais recente para acessibilidade (8.7). `PERFORMANCE_BASELINE.md` mantém medições por etapa até 7.7; os números antigos estão em seções de snapshots e não devem ser apresentados como baseline de teste atual.
- Não encontrei caminhos relativos a arquivos inexistentes nos Markdown. Não validei automaticamente âncoras, URLs externas, links dentro dos DOCX nem comportamento de links em browsers.

### Lacunas, desatualizações e riscos classificados

| Prioridade / categoria | Documento ou evidência | Impacto | Correção recomendada | Etapa |
| --- | --- | --- | --- | --- |
| **P1 — inexistente/incompleta** | README raiz ausente; passos de frontend espalhados | Quem chega ao repositório não sabe por onde começar, o que é local vs remoto ou que ordem seguir. | Criar README raiz curto como índice, com overview, pré-requisitos e links, sem copiar guias inteiros. | 9.2 |
| **P1 — incompleta** | `nexus-frontend/README.md`; package scripts | Pessoa nova não consegue instalar/iniciar frontend só pelo README; falta Node/npm mínimo e `npm run dev`. O README também contém texto de template sem relação com a configuração ativa. | Substituir scaffold por instruções testadas de instalação, configuração API, desenvolvimento, build e links para guias. | 9.2–9.3 |
| **P1 — incompleta** | `nexus-backend/README.md`, `docs/SECURITY.md` | O endpoint público de setup pode permitir que a primeira requisição válida reivindique a conta única se exposto antes do provisionamento. A documentação registra o risco, mas um onboarding resumido pode deixar passar a operação em janela controlada. | Fazer o aviso de não expor antes do bootstrap/provisionamento aparecer também no guia rápido e distinguir plano de mecanismo existente. Não documentar uma proteção que ainda não foi implementada. | 9.3/9.5 |
| **P2 — desatualizada/ambígua** | `nexus-frontend/e2e/README.md`, `nexus-frontend/README.md` | Não informam a suíte axe nova nem pré-requisito mínimo de Node. O comando E2E instala/usa Chromium e agora requer Node >=22.12 devido ao pacote axe. | Atualizar comandos, requisito Node e escopo (34 E2E/6 scans axe no snapshot 8.7), deixando claro que API é simulada. | 9.3 |
| **P2 — incompleta** | Ausência de `docs/DEVELOPMENT.md` e `docs/TESTING.md` | Não existe caminho único para configurar Java/Node/PostgreSQL, variáveis, executar backend/frontend, distinguir suites mock/real e localizar relatórios. | Criar guias concisos após estabilizar comandos; manter detalhes específicos nos READMEs dos módulos. | 9.2–9.3 |
| **P2 — desatualizada/duplicada** | Três DOCX em `Documentação/` | Dois blueprints de arquitetura se sobrepõem; v2 ainda diz “pronto para iniciar implementação”. Podem ser confundidos com especificação normativa, e não aparecem como documentos versionados. | Decidir com os responsáveis se são arquivo histórico, devem ser versionados ou retirados da pasta do repo; não editar/mover nesta auditoria. Publicar uma nota de status e fonte autoritativa se forem mantidos. | 9.4 |
| **P2 — ausência** | Nenhum `LICENSE` ou `CONTRIBUTING.md` | Direitos de redistribuição e processo de contribuição não estão definidos para colaboradores externos. | Confirmar decisão de licenciamento e modelo de contribuição antes de criar esses arquivos; não inventar licença. | 9.4/9.7 |
| **P2 — duplicação temporal controlada** | `docs/PERFORMANCE_BASELINE.md`, `docs/ACCESSIBILITY_BASELINE.md`, `nexus-backend/docs/ARCHITECTURE.md`, frontend architecture | Métricas são fotografias de etapas diferentes (ex.: etapa 4 registra 118/14; etapa 6.7 registra 71 backend; etapa 7.7 registra 153/17; etapa 8.7 registra 72/167/34). Lidas sem etapa/data podem parecer inconsistentes. | Manter snapshots, rotulá-los inequivocamente como históricos e apontar para a fonte/dia mais recente no índice raiz. Não reescrever números históricos. | 9.3/9.7 |
| **P3 — incompleta** | Ausência de `docs/adr/` | Razões importantes estão espalhadas por arquitetura, segurança, persistência e performance, dificultando descobrir por que uma decisão foi tomada. | Não criar ADR para cada alteração. Registrar ADR somente decisões duradouras/de alto impacto: modo de migração local→API, isolamento de dados/conta única e política de sessão quando forem deliberadas. | 9.5–9.6 |
| **P3 — consistência** | `nexus-frontend/docs/architecture/frontend-modules.md` | Arquivo de arquitetura em inglês e seção com métricas históricas pode ser menos acessível à equipe lusófona. | Harmonizar idioma e adicionar “snapshot histórico” junto a números antigos ao fazer manutenção documental. | 9.4 |
| **P3 — operacional** | PostgreSQL 19 / Flyway | O README documenta o aviso real: Flyway usado foi verificado até PostgreSQL 18, embora PostgreSQL 19 passe nos testes locais. É um risco de compatibilidade operacional, não um comando incorreto. | Preservar aviso até suporte oficial ser confirmado; não declarar suporte pleno no guia de instalação. | 9.5/9.7 |

### Segurança documental

Não encontrei credenciais, JWTs ou tokens reais em documentação versionada, modelos ou nos DOCX locais examinados. O `.env.example` usa valores indicativos e placeholders. A URL local para `nexus_db` é intencionalmente de desenvolvimento, e os documentos fazem distinção explícita para o banco de testes. Recomenda-se manter a regra de nunca copiar `.env` real para o repo e de verificar os arquivos staged antes de cada commit.

As configurações apresentadas como produção exigem segredo externo, CORS HTTPS exato, cookie seguro e Swagger desligado; não identifiquei exemplo que recomende `Secure=false` em produção. O valor default do JWT em `application-test.properties` é restrito a testes, mas o perfil `test` não deve ser ativado no ambiente de execução produtivo. O endpoint `/users/setup` e o rate limiter em memória continuam limitações de segurança explicitamente descritas em `SECURITY.md`; não são funcionalidades implementadas por esta auditoria.

## Decisões documentais

- **Manter** os documentos especializados em suas pastas atuais; não mover os arquivos existentes nesta etapa.
- **Adicionar primeiro um índice raiz** em vez de copiar arquitetura, segurança e comandos para vários READMEs.
- Usar `docs/` raiz para onboarding transversal, cobertura de performance/acessibilidade e, se houver necessidade de publicação, decisões transversais. Manter API, segurança e arquitetura de implementação backend em `nexus-backend/docs/`; manter arquitetura/runtime e testes de implementação frontend em `nexus-frontend/docs/` e `nexus-frontend/e2e/`.
- Considerar `DEVELOPMENT.md` e `TESTING.md` em `docs/` na etapa 9.2/9.3, com links de retorno dos READMEs de cada módulo. Criar `ROADMAP.md` apenas se houver roadmap aprovado e mantido; não gerar um plano fictício.
- Usar ADRs de forma seletiva para decisões irreversíveis ou com trade-offs duradouros, sem duplicar o estado operacional documentado em SECURITY/API/performance.
- Confirmar a propriedade e intenção dos DOCX antes de versionar, renomear ou arquivar. Nenhum arquivo foi movido ou apagado nesta etapa.

## Plano recomendado — etapas 9.2 a 9.7

1. **9.2 — onboarding:** criar README raiz e guia de desenvolvimento com Node/npm, Java/Maven, PostgreSQL, configuração segura do IntelliJ, ambiente frontend, ordem de inicialização e links para a documentação especializada.
2. **9.3 — testes e execução:** unificar comandos verificados de lint/typecheck/build/Vitest/coverage/Playwright e Maven verify/JaCoCo; separar claramente respostas simuladas dos testes PostgreSQL em `nexus_test_db`; documentar pré-requisitos e relatórios.
3. **9.4 — saneamento:** remover seções de template do README frontend, esclarecer o status dos DOCX, harmonizar idioma e rotular snapshots históricos; decidir LICENSE/CONTRIBUTING com a equipe, sem assumir licença.
4. **9.5 — segurança/operação:** revisar conjuntamente o guia rápido, `.env.example`, `SECURITY.md` e perfis; tornar explícito o procedimento para setup inicial, a separação `nexus_db`/`nexus_test_db`, limites de PostgreSQL 19 e configurações que não podem ser copiadas para produção.
5. **9.6 — decisões:** selecionar poucas ADRs quando decisões concretas forem aprovadas; possíveis tópicos: sincronização local→API/posse de dados, isolamento por usuário, política futura de refresh/access tokens. Não registrar planos como implementação concluída.
6. **9.7 — validação final:** conferir caminhos e âncoras, comandos do zero em ambiente limpo, padrões de segredos, links cruzados, datas/versões/contagens, histórico de Git e consistência dos READMEs; reportar explicitamente qualquer passo que não tenha sido executado.

## Limitações desta auditoria

Foi uma inspeção documental e estática do repositório local. Não executei comandos de configuração ou testes, não iniciei serviços nem acessei banco de dados. A checagem automática cobriu a existência de destinos relativos nos Markdown, mas não validade de âncoras, conteúdo de links externos, renderização, instruções em diferentes versões do Windows/macOS/Linux ou instalação limpa. A confirmação legal de licença e propriedade dos DOCX exige decisão humana.

## Aditivo: resultado das etapas documentais 9.2–9.7

Este inventário foi produzido na etapa 9.1 e suas recomendações descrevem o
estado daquele momento. Nas etapas seguintes foram criados o guia central
[DEVELOPMENT.md](DEVELOPMENT.md) e a visão arquitetural
[ARCHITECTURE.md](ARCHITECTURE.md), com índice seletivo de
[ADRs](adr/README.md). Os READMEs da raiz, frontend e backend agora apontam
para essas fontes, mantendo comandos e detalhes próprios de cada módulo nos
documentos locais. A lacuna de onboarding e a ausência de ADRs foram atendidas
no escopo documental, sem declarar concluídas as integrações futuras descritas
nos guias.

Os documentos especializados continuam sendo fontes de verdade por assunto:
`nexus-backend/docs/API.md` para contratos REST, `SECURITY.md` para política de
segurança/sessão, `nexus-backend/docs/ARCHITECTURE.md` para camadas backend,
`nexus-frontend/docs/architecture/frontend-modules.md` para organização
frontend, `focus-runtime.md` para o temporizador, e os baselines em `docs/` para
fotografias por etapa. Os três DOCX locais não foram alterados nem movidos; a
decisão de versioná-los ou arquivá-los continua pendente. Licença e política
formal de contribuição continuam sem decisão e não foram criadas.

Na etapa 9.5 foram criados [TESTING.md](TESTING.md), como fonte principal da
estratégia de testes, e [ENGINEERING_STANDARDS.md](ENGINEERING_STANDARDS.md),
para padrões de desenvolvimento, Definition of Done e checklist de novos
módulos. O README E2E mantém apenas os detalhes próprios da execução
Playwright; a data/contagens/cobertura da etapa 8.7 permanecem um snapshot
histórico, não resultado desta atualização documental.

Na etapa 9.6 foram criados [ROADMAP.md](ROADMAP.md), como direção estratégica
sem prazos, e [CONTRIBUTING.md](../CONTRIBUTING.md), como guia de contribuição
sem presumir mantenedores ou aprovações configuradas. Os seis ADRs existentes
foram mantidos. A licença continua indefinida e depende de decisão do
proprietário; o guia não concede direitos. A etapa 10 de validação final do
projeto permanece pendente.

## Consolidação final — etapa 9.7

O inventário final usa `git ls-files` como fonte e parte dos 25 arquivos
Markdown versionados antes desta etapa; com o novo `docs/PROJECT_STATUS.md`, o
repositório passa a ter 26 documentos Markdown versionados. Saídas de
`node_modules`, `target`, `dist`, `coverage`, relatórios e DOCX locais não
versionados foram excluídos. Os assuntos têm fontes principais indexadas no
README raiz; os documentos especializados permanecem nas pastas de backend e
frontend.

| Lacuna registrada em 9.1 | Estado após 9.7 | Evidência/limite |
| --- | --- | --- |
| README principal inexistente | **Resolvida** | `README.md` é o ponto de entrada, com escopo e links especializados. |
| README frontend genérico e sem onboarding | **Resolvida** | README frontend revisado; `docs/DEVELOPMENT.md` é a fonte de instalação/configuração. |
| Aviso do setup público poderia passar despercebido | **Documentalmente resolvida; risco técnico pendente** | READMEs, SECURITY e DEVELOPMENT destacam o bloqueio. O endpoint segue público e sem bootstrap seguro. |
| Pré-requisito Node e suíte axe ausentes da documentação E2E | **Resolvida** | DEVELOPMENT, TESTING e E2E README registram Node, Chromium, mocks e axe. |
| Ausência de guias centrais de desenvolvimento/testes | **Resolvida** | `docs/DEVELOPMENT.md` e `docs/TESTING.md` com referências nos módulos. |
| DOCX locais duplicados/desatualizados | **Pendente** | Fora do inventário versionado e não alterados; decisão de arquivar, versionar ou retirar exige confirmação do proprietário. |
| Falta de CONTRIBUTING e LICENSE | **Parcialmente resolvida** | `CONTRIBUTING.md` documenta fluxo recomendado, sem inventar aprovações/mantenedores. Licença continua indefinida. |
| Métricas de etapas diferentes podiam parecer contraditórias | **Resolvida documentalmente** | Snapshots identificam etapa/data; README, TESTING e `PROJECT_STATUS.md` apontam 8.7 como origem dos indicadores consolidados. Métricas antigas permanecem históricas. |
| Ausência de ADRs | **Resolvida** | Seis ADRs registrados retrospectivamente, com limites de evidência declarados no índice. |
| Aviso PostgreSQL 19/Flyway | **Documentação resolvida; compatibilidade formal pendente** | A limitação está explícita em DEVELOPMENT, backend README, arquitetura e roadmap. PostgreSQL 19 não tem suporte formal confirmado. |
| Ausência de roadmap e índice transversal | **Resolvida** | `docs/ROADMAP.md` e `docs/PROJECT_STATUS.md`, ligados pelo README. Sem prazos arbitrários. |
| Processo/estratégia de versionamento ausentes | **Parcialmente resolvida** | `CONTRIBUTING.md` define Conventional Commits e propõe SemVer futuro. Não há versão oficial, tag, release ou processo de publicação aprovado. |

### Verificações e limitações

Foi feita comparação estática de versões e configurações com `package.json`,
lockfile, `pom.xml`, Maven Wrapper, propriedades Spring, rotas dos controllers,
scripts npm, testes e estruturas frontend/backend. Comandos, variáveis, perfis,
portas, autenticação e separação `nexus_db`/`nexus_test_db` foram conferidos
sem iniciar aplicações ou conectar a bancos. Os indicadores foram comparados
com os registros da etapa 8.7 e não foram recalculados.

Os diagramas Mermaid em README e arquitetura foram inspecionados estaticamente
quanto à sintaxe visível, IDs e direção das relações. Não havia renderizador
Mermaid disponível; a renderização visual não foi comprovada. O diagrama de
recuperação foi ajustado para indicar recuperação local em vez de sugerir um
arquivo separado. Links relativos e âncoras Markdown foram verificados
estaticamente. A revisão detectou dois destinos explícitos do README backend
para headings com acentos; foram adicionados IDs estáveis sem acentos para
esses destinos. Sete URLs externas do repositório foram abertas: seis
retornaram a página esperada; a página de diretório do Google Fonts para DM Sans
retornou aviso transitório de carregamento do GitHub, embora o caminho do
repositório estivesse acessível. Não foi possível validar o conteúdo desse
diretório nessa tentativa.

Um scan por padrões de credenciais foi executado sem imprimir correspondências.
Não foi identificado segredo real nos documentos versionados revisados; isso
não prova ausência de segredos em arquivos não documentais, backups, histórico
externo ou sistemas. O roadmap e `PROJECT_STATUS.md` mantêm explicitamente
pendentes a rotação da credencial histórica e a verificação de backups. Nenhum
banco, serviço ou Trello foi acessado; nenhuma suíte de testes foi executada.

**Parecer:** a consolidação documental das etapas 9.1–9.7 está concluída no
escopo auditado: documentos principais estão indexados, lacunas de onboarding
e estratégia foram tratadas e o estado técnico possui uma fonte resumida com
proveniência. Permanecem decisões do proprietário sobre licença, DOCX e
distribuição, além de bloqueadores técnicos de segurança/operação. Esta
conclusão não significa prontidão de produção; a etapa 10 ainda deve validar o
projeto integralmente.
