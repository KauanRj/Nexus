# Estado técnico do NEXUS

> **Atualização AN.7.3.B:** Tiptap 3.35.2 é o editor definitivo aprovado. BlockNote e infraestrutura exclusiva foram removidos; a documentação comparativa permanece como histórico. `/notes/prototype` oferece conteúdo sintético sem persistência. AN.8 não foi iniciada. Nesta etapa: 187/187 Vitest, 45/45 Playwright serial (oito axe), cobertura frontend 88,58% linhas.

**Data de referência:** 13/12/2026
**Base documental:** execução final da etapa 10.7 em 12/12/2026, validação
complementar AN.6.1 em 13/12/2026 e estado versionado. Os resultados e limites estão em
[FINAL_VALIDATION.md](FINAL_VALIDATION.md).

**Atualização AN.7.3.C — 15/12/2026:** falha intermitente do teste de
transferência do FocusRuntime reproduzida antes da correção (9/10 em execução
concorrente; 5/5 isolada). Evidência aponta para precondições não sincronizadas
no E2E: transferência do Web Lock e conclusão do início do timer não eram
aguardadas antes da alteração direta do `localStorage`. O teste foi corrigido
para aguardar esses estados observáveis e solicitar sincronização pelo evento
`focus`; runtime não foi alterado. Pós-correção: cenário direcionado 10/10,
Playwright completo 47/47 serial e 47/47 com dois workers, sem retries; Vitest
187/187, ESLint e typechecks aprovados. Limites de lease e `localStorage`
permanecem; ver [runtime do Pomodoro](../nexus-frontend/docs/architecture/focus-runtime.md).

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
  Dashboard continuam em persistência local até a integração remota prevista
  para AN.8.
- Frontend React/TypeScript strict, organizado por features, com carregamento
  sob demanda das rotas Login, Dashboard e shell visual de Anotações.
- Dashboard desktop e mobile com sete widgets personalizáveis; tarefas, hábitos,
  agenda, notas recentes e projetos têm operações locais no contexto do
  Dashboard.
- Anotações recentes do Dashboard ainda oferecem captura, visualização, edição
  e exclusão locais. A rota `/notes/*` oferece navegação e visualização somente
  leitura do formato legado; não integra a API nem realiza escrita remota.
  Projetos permitem criar, editar, excluir e atualizar progresso no Dashboard.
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
- Notas: shell visual somente leitura dos dados locais, refinado na AN.6.1, e
  protótipo BlockNote em `/notes/prototype`, isolado e sem persistência (AN.7);
  AN.7.1 refinou rolagem, toolbar, acesso à demonstração e realce mobile.
  AN.7.2 acrescentou PoC Tiptap em `/notes/prototype-tiptap` com documento
  sintético, adaptador e comandos próprios, mantendo BlockNote. Nenhum protótipo
  salva dados; integração da API no frontend e edição remota persistente não
  existem. Tiptap é recomendação provisória e aguarda decisão do proprietário.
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
suítes completas backend/frontend e cobertura. AN.6 adicionou o shell de leitura
de Anotações e a validação frontend abaixo; não alterou o backend.

| Área | Indicador registrado |
| --- | --- |
| Backend | Etapa 10.7: Maven Wrapper verify em Java 21.0.2, PostgreSQL `nexus_test_db`; 72 aprovados, nenhum ignorado. JaCoCo: 96,33% linhas, 94,71% instruções, 77,18% branches. |
| Frontend unitário/componentes | AN.6.1: 177 Vitest aprovados (38 arquivos); cobertura 88,58% linhas, 86,10% statements, 80,58% branches, 84,77% funções. Contra AN.6: +0,00 pp linhas/statements, -0,13 pp branches, sem variação de funções. |
| E2E | AN.6.1: 39 testes Playwright aprovados em execução completa Chromium com `--workers=1`, sem retries; APIs simuladas. A execução completa padrão com dois workers teve 35 aprovados e quatro falhas: duas assertions de role antigas (corrigidas), timeout do axe em Bottom Sheets (passou isolado e sequencial) e a transferência concorrente FocusRuntime (passou sequencial, mas falhou sob paralelismo; causa de infraestrutura versus corrida não comprovada). Não equivale à integração real. |
| Acessibilidade automatizada | AN.6.1: oito testes axe e 21 estados documentados após incluir quatro estados do indicador de foco; zero violações na execução serial completa, sem regras desativadas. Isso não prova conformidade WCAG integral. |
| Validação funcional | Etapas 10.6 e 10.7 exercitaram os cenários descritos na matriz, em ambientes simulados/locais; cenários parciais e não executados permanecem identificados em [FINAL_VALIDATION.md](FINAL_VALIDATION.md#etapa-106--validação-funcional-e-regressões). |
| Layout/a11y responsiva | AN.6.1: 320, 360, 390, 568×320, 768, 1024, 1366 e 1920 px verificados em Chromium emulado, sem overflow horizontal na página Notes. Não representa dispositivo físico. |
| Bundle de produção | AN.6.1: build local — JavaScript total 768,68 kB (gzip estimado 240,84 kB), maior chunk 353,91 kB (109,77 kB gzip), chunk Notes 28,35 kB (7,12 kB gzip), CSS 61,27 kB (11,16 kB gzip). Contra AN.6: maior chunk -0,01 kB, Notes -0,37 kB, CSS +0,93 kB. Não representa latência nem infraestrutura de produção. |
| Backend do módulo Notes | AN.5: Maven `verify`, Java 21.0.2, `nexus_test_db`; 93 aprovados, zero falhas/erros/ignorados. JaCoCo: 87,60% linhas global e 72,84% linhas no pacote `notes`; ver [DATA_MODEL.md](modules/notes/DATA_MODEL.md). |

Origem dos resultados e limites dos testes: [TESTING.md](TESTING.md) e a seção
10.7 de [FINAL_VALIDATION.md](FINAL_VALIDATION.md). Histórico de medições:
[PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md). São resultados locais, não
metas nem métricas de produção.

Histórico AN.6: o teste preexistente de transferência concorrente do
FocusRuntime falhou na suíte completa, embora tenha passado isoladamente. Na
AN.6.1, também falhou na execução completa com dois workers e passou na execução
serial completa. A causa segue não comprovada; os resultados não demonstram
eliminação da condição intermitente. Avisos `NO_COLOR`/`FORCE_COLOR`, mensagens
de preload do Vite e o aviso esperado de movimento reduzido foram observados,
sem alteração de configuração para ocultá-los.

### AN.6.1 — Refinamento da interface Notes e navegação global

O logotipo desktop, `Funcionalidades > Visão geral` e o destino mobile Início
agora navegam para `/dashboard`; Notas navega para `/notes`. O estado ativo é
derivado da rota, e E2E cobre voltar/avançar sem perder a sessão. O indicador
global usa `FocusStore`/`FocusRuntime` existentes. A execução Playwright serial
validou iniciar, pausar/continuar e navegar preservando uma sessão e uma nota
sintética, sem criar conclusão. O contador usa `aria-live="off"`.

Resultados da validação AN.6.1: ESLint, typecheck app/Node, typecheck E2E e build
passaram; 177/177 Vitest; 39/39 Playwright em Chromium com um worker e sem
retries; oito testes axe sem violações. Um primeiro Playwright completo com dois
workers resultou em 35/39: duas falhas usavam roles `button` antes das rotas
virarem links e foram corrigidas; o axe de formulários excedeu 30 s sob carga,
mas passou isolado e em execução sequencial. O teste de concorrência do
FocusRuntime falhou sob os dois workers e passou tanto em repetição isolada
anterior (três execuções) como na execução completa serial. A causa da
instabilidade paralela não foi demonstrada e segue como pendência; isso não é
uma confirmação de correção do runtime.

Capturas reais Chromium (dados de teste sintéticos, arquivos locais gerados e
ignorados pelo Git):

- `nexus-frontend/test-results/notes-desktop-focus-session.png`
- `nexus-frontend/test-results/notes-mobile-focus-session.png`
- `nexus-frontend/test-results/notes-desktop-selected.png`
- `nexus-frontend/test-results/notes-desktop-focus.png`
- `nexus-frontend/test-results/notes-mobile-list.png`
- `nexus-frontend/test-results/notes-mobile-reading.png`
- `nexus-frontend/test-results/notes-mobile-organization-sheet.png`
- `nexus-frontend/test-results/notes-tablet.png`
- `nexus-frontend/test-results/notes-empty.png`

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
# Anotações — atualização AN.7

O editor por blocos foi prototipado com BlockNote 0.57.1 em rota demonstrativa
sem persistência. O adaptador valida a representação NEXUS; notas legadas
continuam separadas e somente leitura. A adoção definitiva e a migração seguem
pendentes. Consulte [EDITOR_IMPLEMENTATION.md](modules/notes/EDITOR_IMPLEMENTATION.md).

Validação AN.7: 181 testes Vitest aprovados (39 arquivos), cobertura frontend
88,58% de linhas; 40 testes Playwright passaram na execução Chromium serial sem
retries, incluindo oito casos axe. A etapa final também repetiu o cenário do
editor após os últimos ajustes de foco. ESLint, typechecks app/E2E e build
passaram. Este escopo não executou backend nem integração real.

Build AN.7: 46 chunks JS emitidos somam 4.967.276 bytes brutos / 1.588.006
bytes gzip estimados; chunk principal 359,57 kB, página Notes 35,48 kB, chunk
lazy do editor 1.012,11 kB, CSS global 61,33 kB e CSS do editor 68,68 kB. Vite
emite alerta para o chunk do editor acima de 500 kB. Essa é uma limitação
material, não um ganho ou medição de latência.

## Refinamento AN.7.1

A AN.7.1 corrigiu o crescimento intrínseco da linha do grid que impedia a
rolagem interna do editor, manteve lista e toolbar acessíveis em viewports
curtas, integrou a superfície e tipografia do BlockNote ao tema e adicionou
atalho claro “Experimentar editor” para a demonstração temporária. A ação de
criar notas reais permanece indisponível; conteúdo sintético não é salvo. A
navegação mobile agora define explicitamente a cor do item ativo e o E2E valida
cor computada no link, ícone e texto em `/notes` e subrotas.

Os E2E direcionados cobriram oito viewports e documento longo, acesso à
demonstração, toolbar/comandos e axe nos estados alterados. Após uma violação
axe inicial, a região rolável recebeu nome e foco de teclado. A suíte serial
final passou com 42/42 Playwright e oito testes axe; Vitest passou com 181/181,
cobertura 88,58% de linhas, 86,10% statements, 80,48% branches e 84,77% funções.
ESLint, typechecks, build de produção e E2E typecheck passaram. Métricas e
status individual das observações estão em
[EDITOR_IMPLEMENTATION.md](modules/notes/EDITOR_IMPLEMENTATION.md). As capturas
Chromium são emuladas; teclado virtual físico, dispositivos reais e tecnologias
assistivas permanecem pendentes. O chunk lazy do editor segue acima do aviso
Vite. BlockNote continua protótipo, sujeito a decisão do proprietário e
comparação com Tiptap. AN.8 não foi iniciada.

Depois da alteração visual final no estilo desabilitado de “Nova anotação”, os
seis E2E da feature Notes e o cenário axe correspondente foram repetidos e
passaram; a suíte inteira de 42 não foi repetida após esse ajuste visual.

Build final AN.7.1: 4.981.947 bytes JS brutos (1.592.472 gzip estimados),
chunk editor 1.026,42 kB/317,01 kB gzip, CSS 134.011 bytes/23.567 gzip. Nas
medições locais com rede e CPU emuladas, o editor transferiu 314,1 kB JS e
12,8 kB CSS na primeira abertura (mediana interativa 2,59 s); Dashboard e
listagem não requisitaram o chunk do editor e a reabertura não transferiu
assets novos. Os resultados detalhados e suas limitações constam em
[EDITOR_IMPLEMENTATION.md](modules/notes/EDITOR_IMPLEMENTATION.md).

## Comparação de editores — AN.7.2

ESLint, typecheck da aplicação/Node e typecheck E2E passaram. Vitest passou com
190 testes em 40 arquivos na execução de cobertura mais recente; cobertura:
88,58% linhas,
86,10% statements, 80,48% branches e 84,77% funções. Na execução completa
Playwright mais recente foram 41/44 aprovados e três falhas: axe dos Bottom
Sheets excedeu 30 s; axe do foco global passou isoladamente em 30,4 s após
timeout na suíte; e o teste preexistente de transferência concorrente do
FocusRuntime observou uma sessão no histórico quando esperava duas. Não foram
alterados retries/timeouts nem o FocusRuntime. Os dois cenários E2E Tiptap e o
cenário BlockNote passaram nessa execução. Permanecem os oito testes axe da
suíte e duas verificações adicionais nos E2E Tiptap (desktop e menu mobile).
Builds comparativos isolados: BlockNote 4.982.360 bytes JS/134.543 CSS brutos, chunk editor
1.026.426 bytes; Tiptap 1.210.837 bytes JS/67.866 CSS brutos, chunk editor
428.212 bytes. Build padrão com ambos: 5.095.965 bytes JS (1.631.936 gzip
estimados) e 141.240 CSS brutos (25.398 gzip estimados). Gzip é estimado; arquivos emitidos não equivalem a transferência por
rota. Em cinco sessões locais por editor/cenário, abertura fria limitada (CPU
4×, RTT 100 ms, 1,6 Mbps) teve mediana 2.756 ms BlockNote e 1.574 ms Tiptap.
axe passou nos estados desktop e menu mobile do Tiptap. Metodologia, limites e
matriz estão em [EDITOR_COMPARISON.md](modules/notes/EDITOR_COMPARISON.md). A
decisão tecnológica permanece com o proprietário; AN.8 não foi iniciada. O
relatório comparativo descreve os benchmarks completos e as falhas E2E, sem
classificar a suíte como integralmente aprovada.

## Equivalência dos editores — AN.7.3

O refinamento corrigiu o CSS de listas do Tiptap (o DOM real não tinha os
atributos antes selecionados), alinhou checklists, localizou o label acessível,
padronizou callouts e fez os controles de linguagem/cópia acompanhar a seleção
do bloco de código. Vitest de cobertura: 192/192, cobertura 88,58% linhas,
86,10% statements, 80,48% branches e 84,77% funções. Typechecks e ESLint
passaram. Builds isolados atuais: BlockNote 4.983.476 B JS/135.231 B CSS e
Tiptap 1.212.289 B JS/69.748 B CSS. No benchmark de cinco amostras, primeira
abertura sob CPU 4×/RTT 100 ms/1,6 Mbps: 2.725 ms BlockNote e 1.450 ms Tiptap;
API foi simulada. Ver detalhes, falhas da execução serial, evidências e limites
em [EDITOR_COMPARISON.md](modules/notes/EDITOR_COMPARISON.md). Playwright serial:
43/44 em 9 min 36 s; oito axe passaram. A única falha foi a transferência
concorrente do FocusRuntime, com uma conclusão quando o teste esperava duas após
expirar o segundo timer. O teste passou em uma rodada e falhou em duas; hipótese
de sincronização/race permanece sem confirmação, sem ajuste de timeout/retry ou
alteração do runtime. Nenhum editor foi adotado definitivamente; AN.8 não
começou. A avaliação final do proprietário continua necessária.

## Adoção Tiptap — AN.7.3.B — 14/12/2026

O proprietário aprovou Tiptap 3.35.2 como editor definitivo. BlockNote e dependências/código exclusivos foram removidos; o histórico de comparação continua em [EDITOR_COMPARISON.md](modules/notes/EDITOR_COMPARISON.md). A única demonstração `/notes/prototype` utiliza conteúdo sintético volátil, sem API nem gravação em `nexus_notes`.

Validação final desta etapa: ESLint e typechecks aplicação/Node-Vite/E2E aprovados; Vitest 187/187 em 39 arquivos; Playwright Chromium serial 45/45 sem retries, com oito verificações axe; cobertura frontend 88,58% linhas, 86,10% statements, 80,48% branches e 84,77% funções. Playwright durou 5 min 42 s. Backend não foi alterado nem reexecutado. Build: 1.372.284 B JS, chunk principal 359.610 B, chunk lazy do editor 549.587 B e 74.241 B CSS; gzip estimado local 424.858 B JS e 13.836 B CSS. Vite ainda alerta chunk acima de 500 kB.

Preview de produção, cinco sessões frias Chromium por condição, APIs simuladas: TTI mediano 854 ms sem limitação e 1.644 ms sob CPU 4×/RTT 100 ms/download 1,6 Mbps; JS/CSS transferidos 170.005/3.052 B em ambos. Segunda abertura no contexto SPA aquecido: 47 ms e 92 ms, sem transferência adicional. Esses valores não são métricas de produção. Gramáticas de sintaxe são carregadas sob demanda. A instabilidade histórica do FocusRuntime sob paralelismo continua pendente apesar do passe serial atual. Avisos de `NO_COLOR`/`FORCE_COLOR`, preload, Motion e `EBUSY` de watcher foram observados; sem falha final.

Capturas sintéticas reais de Chromium (ignoradas pelo Git) estão em `nexus-frontend/test-results/an73b-tiptap-*.png`; relação completa em [EDITOR_IMPLEMENTATION.md](modules/notes/EDITOR_IMPLEMENTATION.md). Emulação não substitui dispositivos físicos, teclados virtuais ou leitores de tela reais; proprietário ainda deve revisar visualmente. Não houve mudança backend, acesso a bancos ou notas locais, integração remota ou início da AN.8.

## Auditoria visual complementar do editor — 15/12/2026

Corrigida a causa do placeholder/cursor desalinhado: uma regra CSS duplicada
transformava o pseudo-elemento em bloco com altura real antes da linha vazia do
ProseMirror. Placeholders contextuais agora cobrem títulos, listas, checklist,
citação, código e callout; o texto é apenas visual e não entra no documento
serializado. O NodeView do código precisava receber o placeholder diretamente,
pois a decoração genérica não alcançava seu conteúdo editável.

Pastas e Tags foram alinhadas ao full bleed do shell, e seus botões de criação
indisponíveis usam estado visual neutro com explicação acessível. A medição do
BottomSheet mobile agora espera a geometria após a animação; a captura anterior
ocorreu durante o deslocamento transitório da entrada. A matriz, detalhes das
causas e evidências estão em [EDITOR_IMPLEMENTATION.md](modules/notes/EDITOR_IMPLEMENTATION.md).

Validação nesta rodada: ESLint e typechecks aprovados; Vitest 187/187 (linhas
88,58%, statements 86,10%, branches 80,48%, funções 84,77%); Playwright serial
47/47 em 5,6 min, sem retries, oito axe aprovados. Build: 1.373.217 B JS,
74.366 B CSS e chunk do editor de 550.231 B; o aviso de chunk >500 kB permanece.
Capturas reais do Chromium em `nexus-frontend/test-results/an73b-*` são locais e
ignoradas pelo Git. O teste de transferência concorrente do FocusRuntime passou
agora, mas a instabilidade histórica permanece pendente. Aprovação visual final
do proprietário continua necessária; AN.8 não foi iniciada.

A comparação geométrica do shell cobriu `/notes`, recentes, favoritas, fixadas,
pastas, tags, arquivadas e lixeira em desktop e mobile. O fluxo SPA foi usado
para reter a autenticação em memória; reloads repetidos levavam temporariamente
ao estado de preparação e não demonstravam um defeito visual.
