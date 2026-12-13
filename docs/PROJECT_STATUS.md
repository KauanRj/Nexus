# Estado técnico do NEXUS

**Data de referência:** 12/12/2026
**Base documental:** execução final da etapa 10.7 em 12/12/2026 e estado
versionado do repositório. Os resultados detalhados e limites estão em
[FINAL_VALIDATION.md](FINAL_VALIDATION.md).

## Estado da revisão técnica

- Etapas 1–9 concluídas nos escopos registrados. A etapa 10, incluindo 10.1–
  10.7, está concluída para a revisão e as verificações explicitamente
  documentadas em [FINAL_VALIDATION.md](FINAL_VALIDATION.md).
- A revisão técnica está encerrada dentro desse escopo; cenários parciais,
  pendentes e riscos de publicação continuam abertos. Isso não conclui as
  funcionalidades planejadas, não certifica prontidão de produção e não declara
  conformidade WCAG integral.

## Funcionalidades e arquitetura atuais

### Implementadas

- Backend Spring Boot como monólito modular; os módulos de produção são
  `auth`, `user` e `shared`. A API `/api/v1` cobre autenticação e perfil.
- Autenticação JWT, refresh em cookie HttpOnly, CSRF, CORS configurável, logout,
  proteção das rotas e validação do estado da conta em requisições autenticadas.
- PostgreSQL/Flyway para identidade e refresh tokens; testes PostgreSQL são
  protegidos para `nexus_test_db`.
- O módulo Notes possui entidades/repositórios e API REST autenticada para
  anotações, pastas e tags após AN.5; os dados de produtividade dos widgets do
  Dashboard continuam em persistência local até a integração AN.6/AN.8.
- Frontend React/TypeScript strict, organizado por features, com carregamento
  sob demanda das rotas Login e Dashboard.
- Dashboard desktop e mobile com sete widgets personalizáveis; tarefas, hábitos,
  agenda, notas recentes e projetos têm operações locais no contexto do
  Dashboard.
- Anotações recentes do Dashboard ainda oferecem captura, visualização, edição
  e exclusão locais; a biblioteca completa e sua integração com a nova API
  ainda não estão implementadas. Projetos permitem criar, editar, excluir e
  atualizar progresso no Dashboard.
- Stores Zustand, schemas Zod e persistência local versionada com compatibilidade
  legada e recuperação de dados.
- Pomodoro global por `FocusStore`/`FocusRuntime`, com deadline, três modos,
  histórico local e coordenação interabas de garantias limitadas.
- Busca global, ações rápidas, formulários responsivos e infraestrutura
  compartilhada de diálogos/foco.

### Parcialmente implementadas

- Tarefas: criar, concluir e excluir; a edição completa e página própria não
  estão implementadas.
- Hábitos: criar, registrar dias e excluir; não há página completa.
- Agenda: criar e excluir eventos; não há edição completa nem página própria.
- Notas: operações recentes no Dashboard; não há biblioteca completa ou editor
  avançado.
- Projetos: CRUD e progresso no Dashboard; não há página completa nem módulo de
  metas implementado.
- Foco: Pomodoro e histórico no widget global; não há página completa.
- Perfil: API e logout existem; páginas completas de perfil/configurações não
  foram implementadas.
- Os widgets de produtividade existentes continuam usando armazenamento local
  e não são enviados ao backend nem isolados por usuário. A API de Notes já está
  implementada no backend, mas ainda não substitui essa fonte local.

### Planejadas

Páginas completas e evolução dos domínios seguem a ordem proposta em
[ROADMAP.md](ROADMAP.md): Anotações, Tarefas, Hábitos, Agenda, Projetos e metas,
Foco, Biblioteca, Perfil e configurações, inteligência artificial e avaliação
de PWA/publicação. A ordem pode ser revista e não tem datas. Notes dispõe de API
backend, mas ainda não há integração da feature frontend nem APIs para os outros
domínios de produtividade.

## Indicadores de qualidade registrados

Cada linha indica a execução ou baseline de origem. A etapa 10.7 repetiu as
suítes completas backend/frontend e cobertura, e confirmou novamente o build.

| Área | Indicador registrado |
| --- | --- |
| Backend | Etapa 10.7: Maven Wrapper verify em Java 21.0.2, PostgreSQL `nexus_test_db`; 72 aprovados, nenhum ignorado. JaCoCo: 96,33% linhas, 94,71% instruções, 77,18% branches. |
| Frontend unitário/componentes | Etapa 10.7: 167 Vitest aprovados; cobertura 88,55% linhas, 86,07% statements, 80,84% branches, 84,77% funções. |
| E2E | Etapa 10.7: 34 Playwright em Chromium aprovados no build de produção, com APIs simuladas. O roteiro temporário da etapa 10.4 verificou autenticação real; não é suíte permanente nem conta no total de Playwright. |
| Acessibilidade automatizada | Seis testes axe dentro dos 34 E2E, cobrindo 14 estados: nenhuma violação detectada nos estados executados e nenhuma regra desativada. Não prova conformidade WCAG integral. |
| Validação funcional | Etapas 10.6 e 10.7 exercitaram os cenários descritos na matriz, em ambientes simulados/locais; cenários parciais e não executados permanecem identificados em [FINAL_VALIDATION.md](FINAL_VALIDATION.md#etapa-106--validação-funcional-e-regressões). |
| Layout/a11y responsiva | Seis viewports Chromium documentados: 320×568, 360×800, 390×844, 568×320, 768×1024 e 1366×768. São emulações, não dispositivos físicos. |
| Bundle de produção | Etapa 10.7: maior chunk JavaScript 353,60 kB (gzip estimado 109,65 kB); CSS 55,86 kB (gzip estimado 10,25 kB). Build local; não é métrica de produção. |
| Backend do módulo Notes | AN.5: Maven `verify`, Java 21.0.2, `nexus_test_db`; 93 aprovados, zero falhas/erros/ignorados. JaCoCo: 87,60% linhas global e 72,84% linhas no pacote `notes`; ver [DATA_MODEL.md](modules/notes/DATA_MODEL.md). |

Origem dos resultados e limites dos testes: [TESTING.md](TESTING.md) e a seção
10.7 de [FINAL_VALIDATION.md](FINAL_VALIDATION.md). Histórico de medições:
[PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md). São resultados locais, não
metas nem métricas de produção.

## Limitações e riscos conhecidos

### Bloqueadores de publicação

- **Provisionamento inicial:** `POST /api/v1/users/setup` permanece público,
  sem segredo de bootstrap nem limite próprio. A primeira requisição válida
  pode reivindicar a conta. Não expor publicamente antes de implementar e
  validar um fluxo seguro.
- **Credencial PostgreSQL histórica:** a credencial anteriormente presente no
  histórico Git teve seu histórico corrigido/sincronizado conforme o registro
  do projeto, mas a rotação não está comprovada nesta documentação. Revogar e
  substituir a credencial e confirmar os consumidores antes da publicação.
- **Backups sensíveis:** acesso, retenção, criptografia e cópias antigas do
  histórico/segredos precisam de verificação operacional; o repositório não
  fornece evidência suficiente de que todos os backups foram tratados.
- **Licença:** indefinida. A distribuição pública/open source requer decisão do
  proprietário e licença apropriada; este documento não concede direitos.

### Riscos e validações pendentes

- Logout revoga o refresh token apresentado, mas um access JWT emitido pode
  continuar válido até expirar (15 minutos); não há famílias de refresh tokens
  nem detecção de reutilização por família.
- Refresh concorrente entre abas pode rejeitar uma segunda renovação legítima;
  backend usa lock para serializar o mesmo token, sem coordenação global do
  cliente. Logout concorrente com refresh não foi reproduzido; o caminho de
  logout não utiliza o lock do refresh nem invalida sucessores e deve ser
  avaliado antes de prometer garantias de sessão mais fortes.
- Rate limiting é em memória, por processo; não coordena instâncias. O limite
  de 10.000 buckets restringe memória, mas a evicção LRU sob grande variedade
  de IPs pode retirar contadores ainda ativos.
- Dados de produtividade não são isolados por conta e podem ser compartilhados
  no mesmo perfil local do navegador.
- PostgreSQL 19 passou em testes locais registrados, mas fica acima da versão
  18 até a qual a compatibilidade do Flyway em uso foi verificada formalmente.
- Playwright permanente usa respostas API simuladas. A etapa 10.4 realizou
  roteiro temporário de autenticação real contra `nexus_test_db`; uma suíte
  permanente real depende de banco descartável separado e lifecycle seguro da
  conta única.
- NVDA, TalkBack, VoiceOver, zoom real, teclados virtuais e validação em
  dispositivos físicos não foram executados; axe avalia somente estados
  selecionados.
- Fontes DM Sans/Manrope continuam remotas; arquivos locais licenciados e
  verificáveis não foram obtidos.
- As medições de performance são locais e não representam infraestrutura real.
- Testes arquiteturais ArchUnit, cache/offline e política de sincronização local
  com a API permanecem decisões futuras.
- A auditoria automatizada completa de dependências não foi obtida: `npm audit`
  não alcançou o registry e Maven SCA não foi executado. Isso não foi substituído
  pelas suítes de testes.

As fontes normativas e evidências detalhadas estão em
[SECURITY.md](../nexus-backend/docs/SECURITY.md),
[ACCESSIBILITY_BASELINE.md](ACCESSIBILITY_BASELINE.md),
[PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md),
[ARCHITECTURE.md](ARCHITECTURE.md) e [ROADMAP.md](ROADMAP.md).

O snapshot de segurança e integridade da etapa 10.5 está em
[FINAL_VALIDATION.md](FINAL_VALIDATION.md#etapa-105--auditoria-final-de-segurança-e-integridade).

## Índice documental

- [README do produto](../README.md)
- [Contribuição e versionamento](../CONTRIBUTING.md)
- [Desenvolvimento local](DEVELOPMENT.md)
- [Arquitetura geral](ARCHITECTURE.md)
- [API REST](../nexus-backend/docs/API.md)
- [Segurança backend](../nexus-backend/docs/SECURITY.md)
- [Testes](TESTING.md)
- [Padrões de engenharia](ENGINEERING_STANDARDS.md)
- [Roadmap](ROADMAP.md)
- [Baseline de performance](PERFORMANCE_BASELINE.md)
- [Baseline de acessibilidade](ACCESSIBILITY_BASELINE.md)
- [Auditoria documental](DOCUMENTATION_AUDIT.md)
- [Decisões arquiteturais](adr/README.md)
