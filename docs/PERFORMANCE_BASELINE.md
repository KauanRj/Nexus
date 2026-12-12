# NEXUS — auditoria e baseline de performance (etapa 7.1)

Data da coleta: 11/12/2026. Esta etapa foi de auditoria; não foram alteradas
regras, componentes de produção, backend, migrations ou dependências. O build
com source maps e o script de medição ficaram temporários/ignorados.

## Resumo executivo

- O build Vite 8.4.2 gera **717,95 kB de JavaScript bruto** em quatro chunks e
  **55,16 kB de CSS**. O total é **773,11 kB bruto**. A soma das estimativas
  gzip reportadas pelo Vite é **220,04 kB JS + 10,15 kB CSS = 230,19 kB**.
- O chunk principal tem **663,94 kB bruto / 202,01 kB gzip** e mantém o aviso
  padrão de chunk acima de 500 kB.
- `/login` e `/dashboard` carregam o mesmo chunk principal. `src/App.tsx`
  importa estaticamente as duas páginas, o layout e o FocusRuntime; não há
  `React.lazy`/`Suspense` nem divisão por rota.
- Em Chromium local sem throttling, o Dashboard teve p50 de LCP de 340 ms no
  perfil desktop e 284 ms no viewport mobile emulado. A primeira carga do login
  teve um outlier de 2,5 s de FCP associado à requisição bloqueada de Google
  Fonts. Os números são um baseline local, não uma promessa de produção.
- O timer não grava no localStorage a cada segundo, mas o runtime lê e valida o
  estado persistido uma vez por segundo em cada aba, incluindo a coleção de
  histórico. Isso merece atenção se o histórico crescer.
- O backend tem poucos agregados e consultas previsíveis. O login executa uma
  consulta pelo provider e uma segunda busca do usuário; o filtro JWT consulta
  o usuário em cada requisição autenticada para respeitar contas desativadas.
  Não há evidência de gargalo no banco sem perfil/carga; não foi executado teste
  de carga.

## Como o baseline foi medido

### Build e bundle

Comando: `npm run build` em `nexus-frontend`, Vite 8.4.2. Para identificar
módulos, também foi executado `npm run build -- --sourcemap`; o source map foi
usado apenas localmente e não é necessário no build de produção.

| Arquivo (nome lógico do build) | Bruto | Gzip informado pelo Vite |
|---|---:|---:|
| `index.js` principal | 663,94 kB | 202,01 kB |
| `layout-fetched.js` | 36,52 kB | 11,63 kB |
| `drag-measure.js` | 14,65 kB | 5,13 kB |
| `measure.js` | 2,84 kB | 1,27 kB |
| **JavaScript total** | **717,95 kB** | **220,04 kB** |
| `index.css` | 55,16 kB | 10,15 kB |
| **JS + CSS** | **773,11 kB** | **230,19 kB** |

Os três chunks pequenos foram atribuídos pelo source map a recursos carregados
do pacote Motion. O bundle principal representa 92,5% do JS bruto total; o
aviso de 500 kB permanece habilitado e não foi contornado.

### Composição aproximada do chunk principal

Foi feita atribuição aproximada de bytes gerados a partir dos segmentos do
source map, e não uma medição de execução ou uma decomposição exata de árvore
de dependências. Os maiores grupos encontrados:

| Origem | Bytes gerados atribuídos (aprox.) |
|---|---:|
| `react-dom` | 206,6 kB |
| código da aplicação | 141,5 kB |
| `zod` | 84,9 kB |
| `motion-dom` | 84,2 kB |
| `react-router` | 38,5 kB |
| `react-hook-form` | 36,0 kB |
| `framer-motion` interno ao pacote `motion` | 32,3 kB |
| `lucide-react` | 14,8 kB |
| `react` | 8,1 kB |

Essa soma é indicativa, sujeita às atribuições do source map/minificador. O
source map mapeou aproximadamente 658 kB de 664 kB do chunk principal.

### Tree shaking, dependências e carregamento inicial

- `lucide-react` está bem tree-shaken: o código gerado atribuído a ícones ficou
  em aproximadamente 14,8 kB, embora a biblioteca ofereça muitos ícones.
- `npm ls react react-dom zod motion framer-motion` mostrou uma única versão
  resolvida de React, React DOM e Zod. `framer-motion` aparece como dependência
  interna da versão `motion` instalada, não como import direto duplicado.
- `@tanstack/react-query` está em `package.json`, mas não há import, hook ou
  provider correspondente em `src`; não apareceu no bundle. É dependência sem
  uso atual. Reavaliar sua remoção até a integração de um domínio remoto, em vez
  de manter uma dependência antecipada.
- `react-hook-form` e `@hookform/resolvers` são usados pela tela de login, mas
  entram no chunk principal por não haver divisão da rota pública.
- Não há imports de rota carregados com `lazy`. A árvore do Dashboard (widgets,
  busca, perfil e formulários) é alcançável pelos imports estáticos de
  `App.tsx`; assim, a tela de login baixa código que não precisa apresentar.
- O bundle inclui schemas Zod e stores dos seis domínios devido à composição
  estática da árvore. O tratamento de falha de persistência e a validação não
  são evidência de código morto; não devem ser removidos para reduzir tamanho.
- TypeScript usa `noUnusedLocals`/`noUnusedParameters` e ESLint; não foi
  identificado import de produção obviamente sem uso. O tree shaking de ícones
  e o bundle não apontaram bibliotecas JS duplicadas.

### Ferramentas de análise

O projeto não tem Lighthouse, visualizador de bundle ou DevTools de build
instalados. Vite 8 usa Rolldown; a documentação oficial descreve o suporte a
plugins Rollup como amplo, mas não universal. O DevTools de Rolldown para Vite
8 oferece grafo de módulos, chunks, treemap, pacotes/duplicações e comparação
entre builds. É uma opção adequada para experimento controlado na etapa 7.2.
`rollup-plugin-visualizer` também evoluiu para tipos compatíveis com Vite 8/
Rolldown, mas deve ser testado com esta configuração antes de adotá-lo. Não
instalamos qualquer pacote nesta auditoria.

Referências: [anúncio oficial do Vite 8 e Rolldown](https://vite.dev/blog/announcing-vite8),
[DevTools de Rolldown](https://devtools.vite.dev/rolldown/) e
[changelog do rollup-plugin-visualizer](https://github.com/btd/rollup-plugin-visualizer/blob/master/CHANGELOG.md).

## Medições locais de carregamento

Medições feitas com Chromium headless via Playwright contra `vite preview` do
build local. Cada rota foi aberta em três contextos novos; viewport desktop
1366×768 ou mobile **emulado** 390×844, DPR 1. APIs `/api/v1/**` foram
interceptadas com respostas simuladas. Não houve backend, banco, throttling de
CPU/rede ou aparelho físico. FCP/LCP/CLS vieram de `PerformanceObserver`; TBT
foi calculado como soma das tarefas longas acima de 50 ms. Valores abaixo são
p50 dos três resultados, em milissegundos:

| Viewport/rota | FCP | LCP | CLS | TBT | Escala viewport |
|---|---:|---:|---:|---:|---:|
| Desktop `/login` | 156 | 276 | 0,000 | 16 | 1 |
| Desktop `/dashboard` | 168 | 340 | 0,000 | 56 | 1 |
| Mobile `/login` | 168 | 236 | 0,000 | 16 | 1 |
| Mobile `/dashboard` | 156 | 284 | 0,000 | 28 | 1 |

Na primeira navegação desktop para `/login`, FCP/LCP foram 2.500/2.628 ms. O
pedido a `fonts.googleapis.com` terminou com `ERR_NETWORK_ACCESS_DENIED` em
todas as tentativas, e a primeira ocorrência adicionou o atraso frio observado.
O CSS importa DM Sans e Manrope remotamente em `src/index.css:2`. Sem rede, a
interface usa fallback sans-serif; portanto, o baseline visual/tipográfico não
representa o carregamento real das fontes. O CLS 0 aplica-se apenas às sessões
observadas sem interação e com essa rede bloqueada.

Não foram coletados Lighthouse score, TTI, INP, interação real cronometrada ou
medição em dispositivo físico. Lighthouse não está instalado; os valores
manuais não devem ser comparados diretamente a um relatório Lighthouse nem a
Core Web Vitals de usuários reais.

## Renderizações React

- Stores Zustand usam seletores por campo/coleção nos widgets; o `FocusCard`
  seleciona `remainingSeconds` e o FocusRuntime não é filho do card. A mudança
  de timer de 1 s atualiza o card de foco, mas não há assinatura ampla de todos
  os widgets ao estado do timer. Não foi coletado perfil do React DevTools, logo
  não há contagem empírica de renderizações.
- `DashboardPage` subscreve preferências e recria objetos `style` e callbacks
  inline para cada widget ao renderizar. Ocultar card usa `display: none`, logo
  o componente continua montado e inscrito ao store; uma alteração pode
  rerenderizar também cards ocultos. Isso mantém estado local/formulários e
  funcionalidade, mas pode ser custo se a personalização ou os dados crescerem.
- `DashboardLayout` mantém estado de perfil e busca no shell. Alternar esses
  estados recria os elementos da árvore, e `GlobalSearch` fica montado mesmo
  fechado. O componente continua inscrito às cinco coleções e reexecuta
  filtragem memoizada quando qualquer array muda, mesmo com a palette fechada.
- `calculateTaskSummary` é chamado em cada render do resumo; cards de agenda,
  projetos e anotações ordenam/derivam listas durante render. Com coleções
  locais pequenas não há evidência de custo relevante. Medir com React Profiler
  antes de introduzir memoização.
- O FocusRuntime possui um intervalo de 1 s intencional, fora da montagem do
  FocusCard. Em cada sincronização, o líder chama `synchronize`, que relê o
  timer e sessões do localStorage, analisa JSON e valida schemas; cada seguidor
  chama `synchronizeFromStorage` e repete leitura/validação. Isso é leitura,
  não gravação a cada segundo. O custo da validação do histórico aumenta com a
  coleção; armazenamento indisponível e relógio continuam tratados pelas
  garantias existentes.
- A palette usa `useMemo` para busca e agrupamento; cada tecla ainda filtra os
  registros atuais. O modelo funciona para coleção pequena; índice pré-computado
  só deve ser considerado com volume real maior.
- Não há justificativa, com os dados atuais, para espalhar `React.memo`,
  `useMemo` ou `useCallback`. Primeiro use React Profiler e quantifique commits
  por interação.

## Zustand, persistência e sincronização

- Cada operação de domínio persiste a coleção necessária, não métodos do store.
  O middleware faz serialização JSON completa da coleção afetada em cada
  mutação: o custo é O(n) em tamanho e volume de dados. O Dashboard atual
  mostra apenas subconjuntos, mas os stores não estabelecem limite geral de
  registros/tamanho.
- Schemas Zod, migrações e recuperação são processados durante hidratação. A
  recuperação arquiva o valor original e impede gravações inseguras quando
  há dado incompatível; não foi identificada validação Zod repetida a cada
  render. Falha de quota retorna erro em vez de sucesso silencioso.
- FocusStore não salva contador a cada segundo. Timer é persistido em ações e
  mudanças duráveis; sessões são gravadas na conclusão, com outbox pendente.
  Entretanto, ler/revalidar o histórico por segundo é redundante em muitas
  execuções. A avaliação de 7.3 deve medir essa frequência e manter recuperação,
  Web Locks e deduplicação.
- `FocusRuntime` coordena abas com Web Locks e fallback de lease. `localStorage`
  permanece last-write-wins sem transações. As outras coleções Zustand não têm
  listener de storage para sincronizar stores entre abas; abas simultâneas
  podem manter estado visual desatualizado até recarregar.
- Filas crescentes no localStorage podem pressionar quota e aumentar custo de
  leitura/escrita. Não remover histórico nem limitar dados sem regra de negócio
  e plano de recuperação.

## Backend — auth, consultas e PostgreSQL

Escopo: inspeção estática dos módulos atuais; nenhum teste de carga e nenhuma
conexão ao banco foram feitas. O pool não foi medido e as configurações não
definem `spring.datasource.hikari.*`, portanto o Spring Boot usa defaults.

- `AuthService.login` autentica via `AuthenticationManager` (o provider lê o
  usuário) e depois chama `findByEmailIgnoreCase` para montar access/refresh
  tokens: há duas leituras do mesmo usuário por login. É candidato a reduzir
  uma consulta, desde que a entidade e o estado da conta continuem verificados.
- `JwtAuthenticationFilter` valida assinatura/expiração e carrega o usuário a
  cada request privada. É uma consulta por requisição, intencional para
  impedir uso de token por conta desativada; cache simples reduziria essa
  garantia e não é recomendado sem mecanismo de invalidação.
- `AuthService.renovarTokens` bloqueia e busca o refresh token por hash único;
  a relação `Usuario` é LAZY e pode adicionar uma consulta previsível. A
  consulta e gravação ficam na transação de rotação. Considerar fetch planejado
  apenas após perfil SQL, sem quebrar o lock pessimista.
- `UsuarioService.cadastrar` chama `count()` e depois `existsByEmailIgnoreCase`.
  Quando há usuário, `count()` já encerra o método; quando não há, a checagem
  de email é necessariamente falsa. A segunda query é redundante no modelo
  atual de conta única. Remover requer teste da concorrência e preservação de
  `uk_usuarios_conta_unica`; recomendação para 7.6.
- Não há caminho evidente de N+1 nos dois agregados atuais. As relações são
  pequenas e o profile busca usuário único. Paginação pertence aos futuros
  módulos de coleção, ainda sem endpoints.
- Índices atuais: `usuarios.email` único, `usuarios.ativo`,
  `refresh_tokens.token` único, `usuario_id`, `expira_em` e o índice único
  global de conta. `findByEmailIgnoreCase` pode não aproveitar de modo ótimo o
  índice simples quando traduzido para `lower(email)`; a conta única mantém o
  volume em um usuário. Revisar índice normalizado quando multiusuário for
  habilitado; não alterar migrations nesta etapa.
- O cleanup de refresh tokens é diário e usa o índice de `expira_em`. Se houver
  grande backlog, o `DELETE` em uma transação pode manter locks por mais tempo;
  hoje há validade de 30 dias e somente um usuário.
- `AuthRateLimitFilter` protege login/refresh mas sincroniza todas as operações
  numa única região crítica do mapa. Memória é limitada a 10.000 buckets LRU e
  janelas vencidas são reiniciadas ao acessar uma chave; uma carga de muitos IPs
  pode provocar contenção/evicção. Continua local por processo, não distribuído.
- Transações de cadastro e refresh são curtas em quantidade de statements,
  mas o login executa verificação de senha dentro do método transacional. Sem
  tracing/tempo de conexão não se conclui que isso cause saturação.

Não há resultado de benchmark backend. Todas as observações acima são
hipóteses/contagens estáticas, não latência medida. Não adicionar cache a JWT
ou estado de conta sem manter validação imediata de desativação.

## Oportunidades priorizadas

| Prioridade / impacto | Melhoria e evidência | Complexidade / risco | Arquivos principais | Etapa sugerida |
|---|---|---|---|---|
| P1 — alto | Code splitting por rota: `App.tsx` importa login e toda árvore do Dashboard; ambos recebem chunk de 663,94 kB. | Média / médio: loading boundaries, autenticação e retorno pós-refresh. | `nexus-frontend/src/App.tsx`, `features/auth/pages/LoginPage.tsx`, `features/dashboard/pages/DashboardPage.tsx` | 7.2 |
| P1 — alto | Tratar fonte remota: falha Google Fonts correlacionou-se com FCP frio 2,5 s; estilos fallback. | Baixa/média / baixo; validar licenças, layout e fallback. | `nexus-frontend/src/index.css`, `index.html` | 7.2 |
| P1 — médio/alto | Reduzir leituras Zod/localStorage por segundo no FocusRuntime sem mudar gravação durável ou sincronização. | Média / alto: concorrência, hidratação, conclusão e recovery. | `features/focus/FocusRuntime.tsx`, `focusStore.ts`, `focusPersistence.ts` | 7.3 |
| P2 — médio | Evitar busca/assinaturas da Command Palette quando fechada e avaliar cards ocultos ainda montados. | Média / médio: acessibilidade, drafts, ordem e comandos. | `DashboardLayout.tsx`, `GlobalSearch.tsx`, `DashboardPage.tsx` | 7.3 |
| P2 — médio | Eliminar consulta redundante no cadastro único e avaliar segunda leitura em login/refresh com tracing. | Baixa/média / médio: corrida de cadastro, principal e sessão. | backend `UsuarioService.java`, `AuthService.java`, `CustomUserDetailsService.java` | 7.4 |
| P2 — médio futuro | Instrumentar concorrência do monitor de rate limit e, se multi-instância, mover limite à borda/serviço compartilhado. | Média/alta / alto: segurança operacional e proxy confiável. | backend `AuthRateLimitFilter.java`, `application.properties` | 7.5 |
| P3 — baixo agora | Reavaliar `@tanstack/react-query`, dependência direta sem uso. | Baixa / baixo, se não houver integração imediata planejada. | `nexus-frontend/package.json`, lockfile | 7.2 |
| P3 — futuro | Definir limites/paginação e índices por owner para coleções de produtividade, com dados reais e EXPLAIN. | Alta / alto, depende de contratos, migrations e propriedade por usuário. | futuros módulos backend e migrations | 7.6 |
| P3 — medição | Adotar comparação automatizada de bundle/Web Vitals e perfil React/SQL em ambiente controlado. | Média / baixo; ferramenta opcional e infra de CI. | Vite config, scripts de baseline, CI | 7.7 |

## Plano recomendado para 7.2–7.7

1. **7.2 — carga inicial:** testar divisão Login/Dashboard com React.lazy e
   fallback acessível; comparar tamanho inicial e rotas. Avaliar DevTools de
   Rolldown ou visualizador em ambiente de build sem elevar o limite de aviso.
   Resolver carregamento/fontes e remover dependência comprovadamente sem uso.
2. **7.3 — React/foco/pesquisa:** registrar React Profiler e contagem de
   leituras; otimizar consultas por segundo do FocusRuntime com testes de
   regressão de reload, atraso, abas e dados corrompidos. Condicionar a busca
   fechada sem perder foco, drafts ou ações em widgets ocultos.
3. **7.4 — persistência cliente:** medir serialização por tamanho de coleção e
   mutação; definir paginação/limites apenas com política explícita de
   recuperação. Manter único store e as garantias de Zod/archive.
4. **7.5 — backend auth sob carga controlada:** medir consultas, tempo de
   BCrypt, pool e contenção do rate limiter usando ambiente de teste isolado;
   nunca executar carga em `nexus_db`. Otimizar somente com plano de invalidação
   que preserve estado de conta e sessões.
5. **7.6 — domínio/persistência:** quando houver módulos e volume representativo,
   instrumentar SQL/N+1, índices compostos, paginação por owner e concorrência;
   testar em `nexus_test_db` com migrations incrementais.
6. **7.7 — regressão e orçamento:** fixar condições repetíveis (Chromium,
   versões, CPU/rede, fonte, dados e APIs), armazenar baseline por rota e
   viewport, comparar bytes iniciais, LCP/CLS/TBT e perfil do backend. Definir
   budgets depois de medir a primeira rodada otimizada; não aumentar o limite
   de chunk para esconder regressões.

## Estado desta etapa

Sem alterações em fonte, configurações, dependências ou banco. O `dist/` foi
gerado para inspeção e está ignorado pelo Git. Não foram executados Vitest,
Playwright em suite, Maven ou testes de carga nesta auditoria; a medição manual
de Chromium usou apenas APIs simuladas. Nenhum acesso a `nexus_db` ocorreu.

## Etapa 7.2 — code splitting e carregamento inicial

### Implementação

`src/App.tsx` mantém síncronos o provedor de autenticação, o roteador e os
guardas de rota, mas carrega Login, Dashboard, layout autenticado e
FocusRuntime com `React.lazy`. O FocusRuntime continua dentro do shell
protegido e começa a carregar somente depois que a rota autenticada é aceita.
As declarações lazy ficam no escopo do módulo para não criar novos tipos de
componente durante renderizações.

`RouteLoadingState` fornece estado de carregamento com `role=status`, região
live e dimensão de viewport dinâmica. `RouteChunkBoundary` apresenta erro
compreensível e uma ação manual para tentar de novo; não recarrega
automaticamente nem cria ciclos. Rotas protegidas, restauração da sessão,
refresh, logout e composição do Dashboard permanecem nos componentes atuais.

Não foi aplicada divisão manual de bibliotecas. A divisão natural produziu
chunks coerentes para cada rota; o chunk `createLucideIcon` contém a
infraestrutura compartilhada de lucide-react e continua sendo requisitado nas
duas rotas. Não foram encontradas dependências duplicadas. React, React DOM e
infraestrutura compartilhada permanecem no chunk base; stores, persistência e
FocusRuntime agora são carregados com a área autenticada.

### Build após a divisão

Build padrão Vite 8.4.2; `npm run build -- --sourcemap` foi utilizado também
para inspeção local. O source map não integra a saída versionada/de produção.

| Métrica de artefatos | Baseline 7.1 | Após 7.2 | Variação aproximada |
|---|---:|---:|---:|
| JavaScript total bruto | 717,95 kB | 722,7 kB | +0,7% |
| JavaScript total gzip | 220,04 kB | 228,10 kB | +3,7% |
| CSS bruto / gzip | 55,16 / 10,15 kB | 55,27 / 10,17 kB | +0,2% bruto |
| Maior chunk bruto / gzip | 663,94 / 202,01 kB | 352,89 / 109,50 kB | -46,8% / -45,8% |
| Aviso Vite acima de 500 kB | Sim | Não | resolvido sem alterar o limite |

O total de bytes de todos os chunks cresce ligeiramente devido à separação e
ao overhead de módulos compartilhados. O benefício é reduzir os recursos
necessários antes de cada rota ficar disponível, e não reduzir o total
instalado/cacheado se o usuário visitar todas as rotas.

### Recursos requisitados por rota

Playwright carregou diretamente cada rota em Chromium headless, com APIs
simuladas. Totais abaixo são respostas de assets JS não comprimidas observadas
na rede; o gzip entre parênteses é a soma dos valores gzip do build. Requisições
incluem CSS, documento, chamadas API e a tentativa externa de fonte.

| Rota inicial | JavaScript baixado | JS gzip estimado | Arquivos JS | Requisições totais |
|---|---:|---:|---:|---:|
| `/login` | 501,6 kB | 163,8 kB | 4 | 9 |
| `/dashboard` autenticado | 618,8 kB | 192,8 kB | 10 | 16 |

Login não requisitou `DashboardPage`, `DashboardLayout` nem `FocusRuntime`.
Dashboard requisitou os chunks dessas três áreas e persistência/foco. Ambos
requisitam o chunk base e infraestrutura compartilhada de ícones. Em
comparação aproximada com o único chunk principal anterior (663,94 kB bruto /
202,01 kB gzip), Login reduziu o JS inicial em cerca de 24,5% bruto e 18,8%
gzip; Dashboard autenticado reduziu cerca de 6,8% bruto e 4,6% gzip. Estes
percentuais comparam bytes de assets requisitados, não CPU ou uma garantia de
transferência idêntica para todos os servidores.

### Medições após 7.2

Três contextos novos por viewport e rota; build local em `vite preview`,
Chromium headless sem throttling, DPR 1, mocks em todos os endpoints API,
`document.fonts.ready` e breve estabilização após o conteúdo ficar visível.
Mobile é emulação de viewport 390×844, não aparelho físico. Valores p50 em ms:

| Viewport/rota | FCP | LCP | CLS | TBT | Escala |
|---|---:|---:|---:|---:|---:|
| Desktop `/login` | 180 | 624 | 0,000 | 0 | 1 |
| Desktop `/dashboard` | 160 | 596 | 0,000 | 41 | 1 |
| Mobile `/login` | 140 | 548 | 0,000 | 0 | 1 |
| Mobile `/dashboard` | 156 | 156 | 0,000 | 14 | 1 |

Os FCP permanecem na mesma ordem de grandeza do baseline 7.1, sem melhora
consistente que possa ser atribuída só ao split. LCP variou bastante entre
rotas e amostras; no carregamento direto autenticado ele inclui a restauração
simulada da sessão e carregamento do shell. O LCP mobile do Dashboard coincidiu
com FCP em todas as amostras e não deve ser interpretado como prova de que todo
conteúdo ou interação estava pronto. A tentativa externa de Google Fonts
continuou bloqueada; houve uma requisição de fontes por sessão. As medições não
são diretamente equivalentes a métricas de usuários reais nem a Lighthouse.
Não se afirma melhora geral de LCP; o ganho comprovado é no JavaScript inicial
requisitado por rota e no maior chunk.

### Fontes e dependências

Não há arquivos WOFF2 de DM Sans/Manrope no projeto. A auditoria local não
obteve um pacote/fontes cuja licença e subconjuntos pudessem ser verificados
com confiança; não foram baixadas fontes. `src/index.css` mantém a importação
Google Fonts existente com `display=swap` e fallback sans-serif. Não foi
adicionado preload porque a fonte continua externa e não há asset local
controlado para pre-carregar. A falha de rede vista no baseline permanece uma
limitação da execução offline. Obter fontes licenciadas e hospedar localmente
fica como oportunidade futura, condicionada à verificação de licença e pesos
realmente usados.

`@tanstack/react-query` foi mantido: embora não tenha imports/provider e não
apareça nos chunks atuais, está previsto para a futura integração dos módulos
com a API. Sua presença não aumenta o JavaScript emitido enquanto não for
importado. Reavaliar quando a estratégia de dados remotos for implementada;
não foi removido apenas por estar inativo hoje.

### Regressão e verificações

Foi adicionado um E2E garantindo que Login não requisita chunks do Dashboard e
que, após autenticação, Dashboard, layout e FocusRuntime são carregados. A
suíte E2E inteira passou: 16 testes, incluindo os 15 anteriores, com respostas
HTTP simuladas. Também passaram TypeScript, ESLint, build de produção e Vitest
(145 testes). Não houve alteração no backend; Maven não foi executado.

`npm run build` padrão continua sem source maps e mantém o limite de aviso
original. A etapa não mudou renderizações, persistência ou o motor do
Pomodoro. Um build com source maps foi usado apenas para inspecionar módulos e
os artefatos foram regenerados no formato padrão ao final.

## Etapa 7.3 — renderizações React

### Método e referência

O perfil foi feito temporariamente em Vite dev com React `StrictMode`, Chromium
headless, Dashboard autenticado por respostas de API simuladas e viewport
desktop 1366×768. React Profiler envolveu os widgets; contadores temporários de
invocação foram habilitados somente no contexto de diagnóstico. Os contadores
e wrappers de perfil foram removidos ao final. Em desenvolvimento, o
`StrictMode` pode invocar renderizações adicionais; por isso contagem de
invocações é distinguida de commits Profiler. `actualDuration` é tempo React do
ambiente local, não latência percebida nem tempo de produção.

Referência antes das otimizações, após inicialização/hidratação e com as
contagens zeradas entre ações:

| Cenário | Observação de referência |
|---|---|
| Dashboard ocioso por 3,2 s, timer parado | Nenhum commit de widget após a inicialização |
| Abrir Personalizar | Um commit em cada um dos sete cards; soma `actualDuration` aproximada de 36,8 ms |
| Criar tarefa | 5 commits de `TasksCard` (cerca de 60,1 ms) durante abertura, campos e persistência; 1 de `TaskSummaryCard` (6,9 ms); `GlobalSearch` fechada também recebeu atualização |
| Criar hábito | 5 commits de `HabitsCard` (cerca de 52,9 ms); a `GlobalSearch` fechada também renderizou |
| Abrir e digitar na busca | `DashboardLayout` renderiza ao abrir; cabeçalho, saudação e captura rápida recebiam commits de pai |

Na abertura de preferências, o custo medido nos sete widgets veio de
renderizações originadas pelo pai, apesar de os dados dos cards não mudarem.
Os commits de tarefa/hábito que correspondem à digitação, ao formulário e à
mudança da própria coleção são trabalho necessário e não foram tratados como
renderizações descartáveis.

### Alterações

- Os sete cards do Dashboard passaram a usar `React.memo`. `DashboardPage`
  mantém mapas calculados por `useMemo` e passa `order` e `visible` como
  primitivos; callbacks dos detalhes de Hábitos/Foco também são estáveis.
  Assim, mudanças locais do pai e no rascunho de Preferências não repetem o
  render dos cards. Ao salvar uma preferência, somente valores de ordem,
  visibilidade ou pareamento realmente alterados invalidam os props do card.
- O componente que controla a abertura da Command Palette não lê stores. O
  diálogo que seleciona tarefas, hábitos, eventos, projetos, notas e
  preferências só é montado quando a busca abre; ao fechar, sai após a animação
  e remove as inscrições. O estado de pesquisa e seleção continua local ao
  diálogo, e resultados continuam refletindo stores atualizados.
- `React.memo` foi aplicado também ao cabeçalho desktop, cabeçalho mobile,
  saudação, captura rápida e menu de perfil. Callbacks de logout, fechar busca
  e interações mobile foram estabilizados onde a comparação de props mostrou
  benefício.
- Cálculos de sessões e minutos do FocusCard foram agrupados em `useMemo`
  baseado no histórico e na data corrente. A leitura do tempo restante continua
  atualizando o card Foco a cada tick; o FocusRuntime permanece no shell
  autenticado e não foi modificado.
- Widgets ocultos continuam montados com `display: none`. Isso mantém seus
  drafts/formulários e inscrições disponíveis ao restaurar o card; não os
  desmontei porque a desmontagem poderia descartar estado local.
- O timer e seus dados continuam no FocusStore; os outros widgets mantêm os
  seletores Zustand de seus domínios. Não foram alteradas persistência,
  sincronização entre abas ou regras de negócio.

### Comparação após as otimizações

No perfil posterior, abrir Preferências ainda atualizou `DashboardPage`, mas a
instrumentação direta observou **zero invocações nos sete cards**. O Profiler
mostrou duração próxima de zero nessas fronteiras, contra ~36,8 ms antes.
Ocultar/restaurar somente Anotações produziu render no card de Anotações; os
demais cards não executaram sua função por esse motivo. A diferença vem da
comparação de props primitivas, não de uma comparação profunda.

Com a busca fechada, uma mutação de coleção antes acionava até duas invocações
do componente da busca durante criação de registros (desenvolvimento com
StrictMode). Após o split de montagem, a busca fechada não recebeu atualização;
um teste Vitest com Profiler verifica zero commits ao atualizar tarefa nessa
condição. Ao abrir a busca, seus resultados exibem imediatamente o registro
mais atual e continuam atualizando enquanto o diálogo está aberto.

Com Pomodoro em execução por 3,2 s, foram observados seis commits do FocusCard
(cerca de 83,1 ms acumulados no Profiler e doze invocações de função no
StrictMode). Nenhum dos outros seis cards foi invocado por esses ticks, e o
FocusRuntime não foi renderizado por tick. Com o timer parado, não houve
commits durante a janela ociosa. Os números são de desenvolvimento e o intervalo
inclui a ação de iniciar; não são um perfil de build de produção.

A abertura da busca ainda requer render do layout que controla `open`; isso é
esperado. Cabeçalho, saudação e captura rápida mantêm props estáveis e podem
ignorar atualizações do pai quando não mudam. Os relatórios Profiler de uma
fronteira que contém descendentes também podem registrar o commit de um filho;
por isso a contagem de renders diretos foi usada para distinguir execução do
componente de commit da subárvore.

Não foi constatado que alterações de tarefas rerenderizem DashboardLayout ou
widgets de hábitos, agenda, projetos e notas por assinatura ampla. O
TaskSummaryCard é atualizado por tarefas, e cada card de domínio acompanha seu
próprio store. A pesquisa acompanha todos os domínios somente enquanto aberta.

### Limites e regressão

Modal e Bottom Sheet foram exercitados pela suíte E2E, mas não tiveram métricas
individuais isoladas; mega menus também não receberam um perfil de duração
separado. A instrumentação local não permite inferir React commit times em
produção. Nenhum perfil de React DevTools foi mantido no produto. O ganho de
memoização foi medido no comportamento do dashboard em desenvolvimento; o
bundle final permaneceu com o maior chunk em 352,89 kB bruto / 109,51 kB gzip.

Foi adicionado `GlobalSearch.test.tsx` cobrindo ausência de atualização quando
fechada e atualização atual quando aberta. Vitest passou com 146 testes (um
novo), Playwright com 16, e typecheck, typecheck E2E, ESLint, build e
`git diff --check` passaram. Os 16 testes E2E usam respostas API simuladas; não
foi executado Maven nem acessado qualquer banco.

## Etapa 7.4 — persistência local e sincronização

### Método e baseline

Benchmark temporário com Vitest/jsdom e `localStorage` exclusivo do ambiente de
teste. Foram usados históricos sintéticos de 100, 1.000 e 10.000 sessões. Para
FocusStore, cada amostra executou 20 sincronizações sem expiração; contadores
espionaram `Storage.getItem`, `JSON.parse` e `safeParse` do schema de sessão.
Para tarefas, a coleção sintética foi instalada antes da amostra e mediu-se
uma tentativa de alternar um ID inexistente, incluindo escritas e bytes enviados
ao armazenamento. O arquivo de benchmark foi removido depois da coleta.

| Cenário | Antes | Depois |
|---|---:|---:|
| Focus, 20 ticks, 100 sessões: leituras / parses / validações de sessão | 60 / 40 / 2.000 | 20 / 20 / 0 |
| Focus, 20 ticks, 1.000 sessões: leituras / parses / validações de sessão | 60 / 40 / 20.000 | 20 / 20 / 0 |
| Focus, 20 ticks, 10.000 sessões: leituras / parses / validações de sessão | 60 / 40 / 200.000 | 20 / 20 / 0 |
| Focus, validações do registro do timer por tick | 2 | 1 |
| Tarefa inexistente, 100 registros: gravações / bytes | 2 / 11.792 | 0 / 0 |
| Tarefa inexistente, 1.000 registros: gravações / bytes | 2 / 118.892 | 0 / 0 |
| Tarefa inexistente, 10.000 registros: gravações / bytes | 2 / 1.198.892 | 0 / 0 |

As leituras por tick de Focus caíram em 66,7%, os parses em 50% e as
validações do histórico em 100% quando não há conclusão pendente. A validação
do timer permanece em cada tick. Uma validação redundante adicional da coleção
de timer foi removida: a camada validada já aplica o schema de registro e o
plano limita a coleção a um timer. A medição de tempo do Focus na primeira
execução estava sob relógio falso e não é válida para comparação; por isso não
é apresentada. A duração local observada depois, abaixo de 2 ms para 20 ticks,
é apenas indicativa e não é comparada como ganho. A tentativa de mutação sem
efeito deixou de serializar e gravar coleções inteiras. Os tempos observados
nessa ação variaram de 0,17 a 4,61 ms antes e de 0,05 a 0,25 ms depois; é uma
única amostra por tamanho em jsdom e não representa benchmark de produção.

### Alterações e garantias

- FocusStore continua relendo o timer persistido sob o lock de estado em cada
  sincronização de liderança. A aba seguidora também lê o timer em seu tick,
  mas pede uma leitura completa do histórico ao receber eventos de storage,
  retornar à página ou quando existe fila pendente. O histórico é atualizado
  novamente antes de gravar uma conclusão recém-expirada. Assim, a otimização
  não usa um histórico antigo para deduplicar ou confirmar sessões.
- FocusRuntime mantém Web Locks, fallback por lease, eventos `storage`,
  `visibilitychange`, `focus` e `pageshow`. Não foram alterados `deadlineAt`,
  a reconciliação após suspensão, a recuperação, a fila durável ou a
  deduplicação por UUID.
- A leitura do timer não faz mais uma segunda validação do array depois que o
  adaptador persistente validado já aplicou o schema e o limite de um registro.
- Tarefas, hábitos e agenda agora ignoram toggles/exclusões de IDs inexistentes
  antes de chamar `set`. Notas preservam `updatedAt` quando o conteúdo não muda;
  projetos e preferências ignoram atualizações semanticamente idênticas.
  Operações reais continuam serializando e gravando a coleção toda, como exige
  o formato local atual.
- Nenhum formato, chave, migration, snapshot de recuperação, rollback ou
  validação de dados foi removido. Falhas do armazenamento continuam passando
  pelo adaptador e pelo tratamento `DataResult` existente.

Foram adicionados sete testes de regressão: quatro verificam que mutações sem
efeito não chamam `setItem`; dois verificam que ticks não leem o histórico e
que sincronizações completas atualizam dados externos; um confirma que a fila
persistida prevalece sobre um snapshot local obsoleto com o mesmo UUID. O benchmark não foi
mantido como teste de unidade para evitar medições cronometradas instáveis.
Após a etapa, Vitest passou com 153 testes e Playwright com 16. Todos os E2E
continuam isolados com respostas HTTP simuladas; não houve acesso ao backend ou
a banco de dados. ESLint, typecheck, typecheck E2E, build e `git diff --check`
passaram.

Os benchmarks foram feitos em jsdom, não em armazenamento físico do navegador.
As coleções extensas servem para comparar quantidade de trabalho e payload,
mas não modelam limites reais de quota, I/O ou latência em dispositivos. As
gravações de mutações efetivas ainda serializam a coleção inteira; alterações
de formato ou adoção de armazenamento incremental ficam fora desta etapa.

## Etapa 7.5 — backend e PostgreSQL

### Condições de coleta

Coleta local em 11/12/2026 com OpenJDK 21.0.2, Maven Wrapper 3.10.2,
Spring Boot 4.2.0, Hibernate 7.4.15.Final e PostgreSQL 19.0. Todos os testes
com banco foram protegidos pelo perfil `test` e apontaram para `nexus_test_db`;
`nexus_db` não foi acessado. O usuário do benchmark, os tokens e os 500 tokens
expirados eram sintéticos e foram removidos ao fim de cada teste. Não houve
teste de carga de serviço nem alteração de migrations.

O benchmark Hibernate executou 2 logins de aquecimento e mediu 10 logins, 10
rotações sequenciais de refresh, 30 consultas do perfil e uma limpeza de 500
tokens. Latências incluem a execução do serviço local e persistência; login é
dominado pela verificação BCrypt. Resultados antes/depois:

| Operação | SQL mediano antes/depois | p50 antes/depois | p95 antes/depois |
|---|---:|---:|---:|
| Login (n=10 medidos) | 3 / 2 | 336,450 / 331,941 ms | 338,729 / 371,778 ms |
| Refresh (n=10) | 4 / 4 | 9,588 / 8,279 ms | 60,850 / 61,953 ms |
| Perfil (n=30) | 1 / 1 | 4,003 / 4,101 ms | 4,922 / 4,764 ms |
| Cadastro inicial (uma execução) | 3 / 2 | não coletado | não coletado |
| Limpeza de 500 tokens expirados | 1 / 1 | 28,459 / 23,221 ms (uma execução) | n/a |

A alteração removeu uma consulta por login, mas a amostra não demonstra ganho
de latência: o p50 variou cerca de 1,3% e o p95 aumentou, dentro do ruído de
uma pequena amostra dominada por BCrypt e ambiente local. O benefício
comprovado é um roundtrip SQL a menos por login. Refresh e perfil mantiveram
seu número de consultas; a limpeza continua sendo um único DELETE em lote.
Essas medições não são uma previsão de latência de produção.

### Consultas, índices e concorrência

- `CustomUserDetailsService` carrega o usuário e valida sua senha durante o
  login. `AuthService` agora reaproveita o `Usuario` desse principal para
  emitir JWT e persistir o refresh token, sem uma segunda consulta por email.
  O `DaoAuthenticationProvider` continua validando credenciais e conta ativa.
- `JwtAuthenticationFilter` continua consultando `UserDetailsService` em cada
  requisição autenticada. Essa leitura verifica o estado atual da conta; cache
  não foi introduzido e a consulta não foi removida.
- Cadastro inicial conserva as verificações de conta existente e email junto
  às restrições únicas existentes. A consulta isolada de existência do email
  foi removida: após `count() == 0`, ela não tem como encontrar um email já
  persistido em estado consistente; qualquer registro existente já é barrado
  pela regra de conta única. A unicidade do email e a restrição única de conta
  no PostgreSQL permanecem como proteção contra concorrência. No benchmark do
  cadastro sintético, os comandos caíram de 3 para 2. Não foi coletada latência
  confiável para esse único cadastro.
- A rotação do refresh conserva transação e bloqueio pessimista. As amostras
  registraram quatro comandos SQL por rotação; remover lock ou dividir a
  operação reduziria garantias sem evidência de necessidade.
- As migrations existentes já fornecem unicidade para email e hash do token,
  chave estrangeira para usuário e índices de expiração e usuário. Em tabelas
  de teste vazias, `EXPLAIN ANALYZE` selecionou scans sequenciais, como esperado
  para volume pequeno. Em uma tabela TEMP sintética de 10.000 linhas, o plano
  usou índice único para hash do token, índice de expiração para seleção e
  limpeza; os tempos locais foram respectivamente ~0,040 ms, ~0,028 ms e
  ~0,037 ms para apagar 10 linhas. A tabela TEMP foi descartada pela sessão.
  Não há fundamento para adicionar índices/migration.
- HikariCP segue os defaults do Spring Boot, sem limites explicitados no
  projeto. Um único processo e uma conexão local não permitem justificar
  ajuste de tamanho ou timeout; medir saturação do pool em ambiente de carga é
  uma pendência operacional.

### Rate limiter e limites da medição

Benchmark isolado do filtro, sem Spring ou banco: 10.000 endereços sintéticos
distintos foram permitidos, exercitando o limite de 10.000 buckets. Em 8
workers enviando 4.000 requisições ao mesmo endereço, o resultado foi 10
permitidas e 3.990 limitadas; a janela concorrente terminou em 628 ms e p95
por requisição foi ~270 μs. Para 8.000 endereços distintos concorrentes, a
execução terminou em 121 ms, com p95 ~11 μs. O filtro mantém a região
síncrona, expira buckets quando um endereço reaparece e limita memória por
evicção LRU. A contenção medida no mesmo IP é visível em microbench, mas não
justifica substituir a estrutura: é um limitador local de endpoints de
autenticação e as respostas continuam atômicas por processo. Buckets inativos
podem ficar na memória até acesso/evicção, dentro do teto; múltiplas
instâncias não compartilham limites e exigiriam solução distribuída em etapa
futura.

### Conexões, avisos e validação

Não foram modificadas dependências, pool, migrations ou regras de autenticação.
Maven Wrapper e Enforcer passaram com Java 21. Flyway reportou que PostgreSQL
19 está acima da última versão verificada (18); as três migrations existentes
validaram e o schema de teste estava atualizado. Permanecem avisos de metadata
HTTP 401 em dois feeds Maven não utilizados para resolução, aviso do Mockito
sobre compartilhamento dinâmico de classes e aviso Spring sobre
`AuthenticationProvider` explícito. Nenhum impediu a suíte/empacotamento; o
aviso de compatibilidade PostgreSQL 19 merece confirmação com suporte oficial
antes de promover atualização do servidor.

Na validação final, `mvnw.cmd -ntp verify` passou com 72 testes (71 anteriores
mais a regressão de login real/conta desativada), sem falhas ou ignorados, e
empacotou o JAR. JaCoCo reportou cobertura agregada de 96,3% de linhas, 94,7%
de instruções e 77,2% de branches. A comparação de linhas usa como referência
o baseline informado antes da etapa (94,4%); a inclusão da integração do login
também aumentou cobertura exercitada, portanto o delta não deve ser atribuído
somente à otimização.

A medição é local, com poucos dados e baixa concorrência, não um benchmark de
produção. p95 com n=10 é apenas o máximo/próximo do máximo da amostra e muito
sensível a escalonamento, inicialização JIT, BCrypt e I/O local. A concorrência
do limitador exercita somente a seção crítica da implementação. Não foi
possível inferir throughput sustentável, pool sizing, latência de rede ou
comportamento sob carga real.

## Etapa 7.6 — animações e recursos visuais

### Auditoria e mudanças

Foram encontrados imports de `motion/react` em 17 módulos entre login,
Dashboard, listas e overlays. As entradas/saídas existentes usam sobretudo
opacidade e `y`/`scale`; o arraste do Bottom Sheet e a animação de layout dos
projetos são interações específicas, não animações globais em loop. Os
`backdrop-filter` estão restritos a overlays visíveis enquanto um modal ou
busca está aberto. As barras de progresso usam animação de largura e o gráfico
semanal muda altura apenas quando os dados da semana mudam; não foram
observados ciclos contínuos nem medido um custo de frame que justifique trocar
essas animações por outras propriedades e arriscar regressão visual.

`App.tsx` agora envolve a aplicação com `MotionConfig reducedMotion="user"`.
Isso faz o Motion 15.0.2 respeitar a preferência do sistema, reduzindo
animações de transformação/layout e preservando opacidade e feedback. O CSS já
tinha uma regra `prefers-reduced-motion` para transições, animações CSS e
rolagem suave; ela foi mantida. Um E2E confirma que, com a preferência ativa,
FAB e Bottom Sheet continuam acessíveis e podem ser fechados por Escape.

Foi experimentado `LazyMotion`/`m` com as features necessárias ao arraste e
animação de layout. Com `domMax` síncrono, o maior chunk subiu para 490,87 kB;
na tentativa assíncrona, o chunk principal ficou em 376,00 kB e surgiram
chunks comuns adicionais, sem benefício de rota demonstrado, pois a árvore usa
`AnimatePresence`, drag e layout. A experiência foi revertida. Não houve
alteração de identidade visual, nem memoização/animação removida.

### Bundle e recursos

Comparação de builds de produção Vite 8.4.2, antes e depois do único wrapper
MotionConfig. O build imediatamente anterior foi reconstruído nas mesmas
condições; os números de bytes gzip são os estimados pelo Vite:

| Medida | Antes | Depois | Variação |
|---|---:|---:|---:|
| JavaScript total bruto | 724,74 kB | 725,15 kB | +0,41 kB |
| JavaScript total gzip | 228,68 kB | 228,78 kB | +0,10 kB |
| Maior chunk bruto / gzip | 352,89 / 109,50 kB | 353,54 / 109,63 kB | +0,65 / +0,13 kB |
| CSS bruto / gzip | 55,27 / 10,17 kB | 55,27 / 10,17 kB | sem mudança |

Essa diferença pequena é compatível com a configuração global; o maior chunk
continua abaixo do aviso de 500 kB. No Chromium headless com build de produção
em `vite preview`, a tela de login requisitou 5 arquivos locais (HTML, CSS e
chunks de entrada/Login/ícones) e uma requisição de Google Fonts. O fluxo
autenticado simulado até o Dashboard requisitou 12 arquivos locais, incluindo
FocusRuntime, stores, shell e Dashboard; fez também a requisição de fonte. Os
endpoints de API foram interceptados. O favicon é um SVG local; os ícones de
interface são importados individualmente de Lucide. `hero.png`, `vite.svg`,
`react.svg` e `public/icons.svg` não são referenciados no código de produção e
não foram requisitados nas rotas medidas.

### Métricas do Chromium

Três contextos novos para login e fluxo autenticado por viewport; DPR 1,
Chromium headless, sem throttling de CPU/rede, endpoints API simulados e pedido
de Google Fonts abortado para reproduzir o ambiente sem acesso externo. Mobile
é viewport emulado de 390×844. FCP/LCP/CLS e tarefas longas foram coletados por
`PerformanceObserver`; TBT é a soma de tarefas acima de 50 ms. P50:

| Viewport/fluxo | FCP | LCP | CLS | TBT | Arquivos locais |
|---|---:|---:|---:|---:|---:|
| Desktop login | 184 ms | 672 ms | 0 | 1 ms | 5 |
| Desktop login → Dashboard | 152 ms | 432 ms | 0 | 37 ms | 12 |
| Mobile login | 164 ms | 564 ms | 0 | 0 ms | 5 |
| Mobile login → Dashboard* | 164 ms | 316 ms | 0 | 0 ms | 12 |

\* Uma amostra de fluxo mobile autenticado, não p50: houve timeout no primeiro
ensaio agrupado de muitos contextos em um único teste; o fluxo foi repetido
isoladamente e passou. Para os fluxos de login, os valores não mostram mudança
grande em relação aos resultados do baseline 7.2 (desktop 180/624 ms; mobile
140/548 ms), mas esta coleta usou outra rotina de instrumentação/estabilização
e não deve ser tratada como comparação causal. O Dashboard é uma navegação SPA
depois do login e mantém os observers da navegação inicial; seu LCP não é uma
medição isolada de navegação direta ao Dashboard. Não se afirma ganho de FCP,
LCP, TBT ou fluidez.

### Fontes e licenças

DM Sans e Manrope seguem importadas do Google Fonts porque este ambiente não
contém arquivos WOFF2 oficiais e a tentativa de obter os arquivos/CSS da origem
foi bloqueada. A pesquisa confirmou que a fonte oficial Google Fonts publica
as duas famílias sob SIL Open Font License; veja [OFL de DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans)
e [OFL de Manrope](https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt).
Assim, redistribuição local é permitida desde que os arquivos oficiais e suas
licenças sejam incluídos. Contudo, sem acesso aos binários/subsets de forma
verificável, não foi seguro copiar arquivos de terceiros ou converter fontes
de origem incerta. A dependência externa continua e pode falhar offline; o CSS
usa fallback sans-serif e `display=swap` na URL atual. Localizar os WOFF2
oficiais de Latin Extended e pesos efetivamente usados (400–700 para DM Sans;
400–800 para Manrope), incluir as licenças e comparar o layout continua sendo
uma pendência.

`npm run lint`, `npm run typecheck`, `npm run test:e2e:typecheck`, build, Vitest
(153 testes) e Playwright (17 testes) passaram. Os E2E utilizam endpoints HTTP
simulados; o benchmark de recursos também usou `vite preview` de produção e
não acessou backend. `git diff --check` passou. Não houve dependências
adicionadas nem alterações no backend.

## Etapa 7.7 — validação final e consolidação

### Resultado da revisão integrada

Foram revalidados em conjunto o carregamento por rota, o fallback de chunks,
as fronteiras memoizadas dos widgets, a montagem condicional da busca global,
o FocusRuntime, a persistência local e as otimizações de consultas do backend.
Não foi necessário alterar código de produção. As medições de renderização e
persistência abaixo são os benchmarks instrumentados e mantidos na etapa 7.3/
7.4; as suítes completas desta etapa confirmaram os fluxos e as regressões
associadas.

- `React.memo` e props estáveis mantêm widgets não relacionados fora dos
  commits provocados pela personalização; o perfil controlado da etapa 7.3
  observou zero invocações diretas dos sete cards ao abrir Personalizar.
- A Command Palette é montada apenas enquanto aberta. Uma alteração de coleção
  com a busca fechada não provoca inscrição/commit nela; ao abrir, resultados
  refletem os stores atuais. O E2E de busca e a suíte Vitest passaram.
- Ticks do Pomodoro atualizam o consumidor de tempo `FocusCard`; os demais
  widgets e `FocusRuntime` não são invocados por esses ticks. Cards ocultos
  continuam montados para preservar rascunhos/estado local. Personalização,
  ocultação/restauração e continuidade entre abas passaram nos testes atuais.
- O benchmark controlado de 7.4 reduziu, para 20 ticks e históricos de 100,
  1.000 e 10.000 sessões, as leituras/parses/validações de sessões de
  `60/40/2.000`, `60/40/20.000` e `60/40/200.000` para `20/20/0` em cada
  volume; a validação do timer por tick caiu de duas para uma. Tentar alterar
  uma tarefa inexistente passou de duas gravações para zero. As operações
  críticas ainda relêem o armazenamento sob lock; recuperação, rollback,
  arquivo de dados inválidos, fila pendente, deduplicação, Web Locks e fallback
  por lease foram preservados.
- Não houve novo benchmark SQL nesta etapa. A validação 7.5 registrou duas
  operações SQL no login (antes três), duas no cadastro inicial (antes três),
  quatro na rotação de refresh e uma no perfil. A decisão de manter consulta do
  usuário em toda requisição autenticada protege a revogação por conta
  desativada; o refresh segue transacional e bloqueado. O Maven `verify`
  repetido confirmou os testes HTTP e PostgreSQL sem regressões.

Os números de perfil React e banco são medições locais das etapas anteriores,
não foram reproduzidos como amostras de produção. Os testes atuais confirmam
comportamento, mas não implicam ganho de fluidez ou latência adicional.

### Bundle final e recursos por rota

Build padrão de produção com Vite 8.4.2. O limite de aviso padrão permaneceu
inalterado. O tamanho gzip abaixo é a estimativa do build Vite, não a
transferência do servidor `vite preview` local, que não aplicou compressão HTTP.

| Medida | Baseline 7.1 | Final 7.7 | Variação |
|---|---:|---:|---:|
| JavaScript total bruto | 717,95 kB | 725,15 kB | +7,20 kB (+1,0%) |
| JavaScript total gzip estimado | 220,04 kB | 228,78 kB | +8,74 kB (+4,0%) |
| Maior chunk bruto | 663,94 kB | 353,54 kB | -310,40 kB (-46,8%) |
| Maior chunk gzip estimado | 202,01 kB | 109,63 kB | -92,38 kB (-45,7%) |
| CSS bruto / gzip estimado | 55,16 / 10,15 kB | 55,27 / 10,17 kB | +0,11 / +0,02 kB |

O total compilado cresceu levemente pelo overhead e compartilhamento da divisão
em chunks. A melhoria comprovada é a redução do maior chunk e da quantidade de
JavaScript solicitado em cada rota inicial; o total gzip de todos os chunks
não diminuiu. A divisão de rota é a maior oportunidade consolidada, sem
divisão manual arbitrária de bibliotecas.

O carregamento foi observado no Chromium headless, com build de produção e
`vite preview`, contextos novos, DPR 1, sem throttling, viewport desktop
1366×768 e mobile emulado 390×844 com toque. Foram coletadas três amostras por
combinação de rota/viewport. `/login` foi aberto diretamente sem sessão
(refresh simulado como 401); `/dashboard` foi aberto diretamente com sessão e
perfil simulados. As chamadas `/api/v1/**` foram interceptadas e não chegaram
ao backend. A requisição Google Fonts foi observada e abortada porque a rede
externa deste ambiente não permite a fonte. FCP, LCP, CLS e tarefas longas
vieram de `PerformanceObserver`; TBT é a soma de tarefas longas acima de 50 ms.
Tabela apresenta medianas; milissegundos:

| Viewport / rota de entrada | FCP | LCP | CLS | TBT | Requisições totais | JS requisitado |
|---|---:|---:|---:|---:|---:|---:|
| Desktop `/login` | 164 | 644 | 0,000 | 7 | 9 | 4 arquivos |
| Desktop `/dashboard` autenticado direto | 164 | 720 | 0,000 | 59 | 16 | 10 arquivos |
| Mobile `/login` | 172 | 584 | 0,000 | 0 | 9 | 4 arquivos |
| Mobile `/dashboard` autenticado direto | 140 | 184 | 0,000 | 16 | 16 | 10 arquivos |

Os chunks de JS solicitados somaram aproximadamente 501,97 kB bruto / 163,93
kB gzip estimado no Login e 621,28 kB bruto / 193,51 kB gzip estimado no
Dashboard. Ambos carregaram o CSS e o documento. Login recebeu o chunk base,
LoginPage, ícones compartilhados e `sparkles`; não recebeu DashboardPage,
DashboardLayout nem FocusRuntime. Dashboard carregou adicionalmente layout,
widget tree, persistência, stores de foco e runtime. As contagens de requisição
incluem chamadas simuladas da API e a tentativa externa de fonte; elas não são
contagens de arquivos locais apenas.

O baseline original usou três amostras, mas sua rotina não é idêntica à atual.
Os valores desta etapa também variaram: por exemplo, LCP desktop de Login teve
amostras de 616 a 1.096 ms e LCP desktop do Dashboard de 700 a 792 ms. TBT é
especialmente variável em execução headless compartilhada. Não se atribui
melhora causal de FCP, LCP, CLS ou TBT ao code splitting nem se compara o LCP de
navegação SPA ao LCP de entrada direta. O resultado local demonstra ausência
de layout shift nos contextos medidos e confirma a separação de recursos; não
é previsão para dispositivos ou rede de produção.

### Backend, cobertura e avisos

Com OpenJDK 21.0.2, Maven Wrapper e Enforcer passaram. A URL efetiva foi
verificada antes da execução e o perfil de teste e os logs de Hibernate/Flyway
confirmaram `nexus_test_db`; `nexus_db` não foi acessado. `mvnw.cmd -ntp
verify` passou com **72 testes** (23 HTTP/security, sete integrações
PostgreSQL, e testes unitários), sem falhas, erros ou ignorados. O JAR foi
empacotado. JaCoCo final: **96,3% de linhas (551/572), 94,7% de instruções
(2.025/2.138) e 77,2% de branches (115/149)**.

Avisos observados: feeds de metadados Maven responderam HTTP 401 sem bloquear a
resolução; Flyway informa que PostgreSQL 19 está acima da versão 18 verificada;
Spring registra o `AuthenticationProvider` explicitamente configurado; a
concorrência de integração gera avisos SQL esperados ao testar restrições
únicas. Nenhum falhou no build. A compatibilidade oficial do Flyway com
PostgreSQL 19 continua pendente de confirmação. A cobertura alta não substitui
revisão de produção ou validação de implantação.

Frontend, em execução sequencial:

- `npm run lint`, `npm run typecheck` e `npm run test:e2e:typecheck`: passaram.
- `npm run test`: **153 testes em 29 arquivos aprovados**.
- `npm run test:coverage`: **153 aprovados**, cobertura V8: **85,58% linhas,
  83,68% statements, 78,46% branches e 83,00% funções**.
- `npm run test:e2e`: **17 aprovados** em Chromium.
- `npm run build`: passou, com os tamanhos de artefato acima.
- Os E2E usam respostas API simuladas; somente a suíte Maven conectou ao
  PostgreSQL de teste.

A cobertura frontend bruta atual é reportada para que futuras mudanças possam
compará-la; ela não é uma comparação direta de uma mesma lista de arquivos com
todos os relatórios históricos, pois a instrumentação e os módulos cobertos
mudaram ao longo das etapas.

### Visual, decisões mantidas e pendências

O E2E de movimento reduzido passou e confirmou funcionamento do FAB/Bottom
Sheet com `prefers-reduced-motion`. Busca global, mega menus, personalização,
modais, Bottom Sheets, navegação mobile, fluxos de formulário e layouts em
larguras móveis passaram nos testes existentes. As animações existentes foram
preservadas; o experimento `LazyMotion` foi descartado porque aumentou o maior
chunk ou dividiu dependências sem vantagem demonstrada para as rotas. Não há
medição de frame time que sustente uma afirmação de ganho de fluidez.

DM Sans e Manrope permanecem externas via Google Fonts. Os binários WOFF2
oficiais não estavam acessíveis para validação neste ambiente, então não foram
copiados nem hospedados localmente. Uma requisição externa por sessão e o
fallback de fonte permanecem; a hospedagem local com licença, pesos e subsets
verificados é uma pendência. O pacote `@tanstack/react-query` continua fora dos
chunks porque não é importado; foi mantido para uma futura integração API já
planejada. Favicon SVG e ícones individuais Lucide são os recursos locais
usados; recursos públicos não referenciados não foram carregados.

Não houve mudanças de backend, contratos, persistência, dependências,
migrations ou regras de negócio durante a consolidação. Limitações restantes:
sem Lighthouse, aparelho físico, throttling, rede de produção ou perfil React
de produção; benchmark SQL não repetido nesta rodada; fonte local ainda
pendente; rate limiter permanece em memória e o pool segue defaults Spring.
Recomenda-se manter a divisão natural por rota, adquirir e validar as fontes
oficiais quando a rede permitir e estabelecer orçamento de performance após
uma rodada reproduzível em CI/dispositivo de referência. Não iniciar a etapa
8 nesta consolidação.
