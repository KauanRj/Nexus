# ADR-0005: Carregamento sob demanda das rotas

- **Status:** Implementado
- **Data de registro:** 2026-12-12
- **Identificador:** ADR-0005

## Contexto

Login e Dashboard são superfícies distintas e a árvore autenticada, incluindo
widgets e runtime, não é necessária para renderizar a tela de login.

## Decisão

Carregar Login, Dashboard, DashboardLayout e FocusRuntime por rotas com
`React.lazy`/`Suspense`; manter limites de acesso nas rotas públicas e
protegidas, um estado de carregamento comum e tratamento de falha de chunk.

## Alternativas consideradas

Não há registro histórico de alternativas comparadas. Não afirmar que a decisão
foi baseada em uma comparação específica de roteadores ou bundlers.

## Justificativa

Registro retrospectivo do `App.tsx` e das alterações de performance. A separação
por rota mantém código exclusivo de sessão fora do carregamento inicial do
Dashboard quando não solicitado. Métricas e limitações de medição permanecem em
`PERFORMANCE_BASELINE.md`.

## Consequências

### Positivas

- Chunks principais são carregados quando a rota correspondente é solicitada.
- A tela de login não precisa montar a interface de produtividade.

### Compromissos e limitações

- Há estados e fronteiras de erro durante carregamento tardio.
- Navegação SPA e carregamento inicial são cenários de métrica distintos.
- Não se assume benefício absoluto para toda rede/dispositivo; ver medições por
  etapa no baseline de performance.

## Referências

- [Arquitetura geral](../ARCHITECTURE.md)
- [Baseline de performance](../PERFORMANCE_BASELINE.md)
