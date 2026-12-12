# Estado técnico do NEXUS

**Data de referência:** 12/12/2026
**Base documental:** última validação completa da etapa 8.7, registrada em
12/12/2026, mais o estado versionado das etapas documentais 9.1–9.7. Este índice
é um snapshot, não uma execução dos testes desta etapa.

## Estado da revisão técnica

- Etapas 1–8 e subetapas documentais 9.1–9.7: concluídas em seus escopos
  registrados.
- Etapa 10 — validação final consolidada do projeto: **em andamento**; as
  subetapas 10.1–10.4 (ambiente, backend, frontend e autenticação real em
  ambiente de teste) e 10.5 (auditoria de segurança e integridade) estão
  registradas em [FINAL_VALIDATION.md](FINAL_VALIDATION.md). A etapa 10.6
  (validação funcional) está concluída para os cenários da matriz; 10.7
  permanece pendente.
- Concluir a revisão técnica não conclui as funcionalidades planejadas nem
  certifica prontidão de produção ou conformidade WCAG.

## Funcionalidades e arquitetura atuais

### Implementadas

- Backend Spring Boot como monólito modular; os módulos de produção são
  `auth`, `user` e `shared`. A API `/api/v1` cobre autenticação e perfil.
- Autenticação JWT, refresh em cookie HttpOnly, CSRF, CORS configurável, logout,
  proteção das rotas e validação do estado da conta em requisições autenticadas.
- PostgreSQL/Flyway para identidade e refresh tokens; testes PostgreSQL são
  protegidos para `nexus_test_db`.
- Frontend React/TypeScript strict, organizado por features, com carregamento
  sob demanda das rotas Login e Dashboard.
- Dashboard desktop e mobile com sete widgets personalizáveis; tarefas, hábitos,
  agenda, notas recentes e projetos têm operações locais no contexto do
  Dashboard.
- Anotações recentes oferecem captura, visualização, edição e exclusão;
  projetos permitem criar, editar, excluir e atualizar progresso.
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
- Dados de produtividade usam armazenamento local e não são enviados ao backend
  nem isolados por usuário.

### Planejadas

Páginas completas e evolução dos domínios seguem a ordem proposta em
[ROADMAP.md](ROADMAP.md): Anotações, Tarefas, Hábitos, Agenda, Projetos e metas,
Foco, Biblioteca, Perfil e configurações, inteligência artificial e avaliação
de PWA/publicação. A ordem pode ser revista e não tem datas. Não há APIs de
produtividade implementadas.

## Indicadores de qualidade registrados

Cada linha indica a execução ou baseline de origem. Métricas de cobertura e
bundle são snapshots históricos quando isso estiver explicitado; não foram
recalculadas além das verificações descritas na etapa 10.4 de
[FINAL_VALIDATION.md](FINAL_VALIDATION.md).

| Área | Indicador registrado |
| --- | --- |
| Backend | Na validação da etapa 10.4: 72 testes aprovados; JaCoCo gerado. Percentuais de referência permanecem 96,3% linhas, 94,7% instruções, 77,2% branches (baseline anterior, não recalculada nesta etapa). |
| Frontend unitário/componentes | Na etapa 10.4: 167 Vitest aprovados; percentuais de referência permanecem 88,55% linhas, 86,07% statements, 80,84% branches, 84,77% funções (cobertura não repetida nesta etapa). |
| E2E | 34 Playwright em Chromium aprovados na etapa 10.4; APIs simuladas. Um roteiro temporário adicional verificou auth real contra Spring/PostgreSQL de teste; não é suíte permanente nem conta no total de Playwright. |
| Acessibilidade automatizada | Seis testes axe dentro dos 34 E2E, cobrindo 14 estados: nenhuma violação detectada nos estados executados e nenhuma regra desativada. Não prova conformidade WCAG integral. |
| Validação funcional | Etapa 10.6: 167 Vitest e 34 Playwright passaram; E2E no build de produção com APIs simuladas. Detalhes e cenários parciais/não executados em [FINAL_VALIDATION.md](FINAL_VALIDATION.md#etapa-106--validação-funcional-e-regressões). |
| Layout/a11y responsiva | Seis viewports Chromium documentados: 320×568, 360×800, 390×844, 568×320, 768×1024 e 1366×768. São emulações, não dispositivos físicos. |
| Bundle de produção | Etapa 8.7: maior chunk JavaScript 353,60 kB (gzip estimado 109,65 kB); CSS 55,86 kB (gzip estimado 10,25 kB). |

Origem dos resultados de testes: [TESTING.md](TESTING.md). Origem do bundle e
medições por etapa: [PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md); os
valores finais de 353,60/55,86 kB foram registrados na validação 8.7 em
[ACCESSIBILITY_BASELINE.md](ACCESSIBILITY_BASELINE.md). São snapshots de
ambiente local, não metas nem resultados de produção.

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
