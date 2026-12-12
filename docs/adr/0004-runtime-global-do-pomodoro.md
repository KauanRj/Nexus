# ADR-0004: Runtime global e coordenação do Pomodoro

- **Status:** Implementado com garantias limitadas pelo navegador
- **Data de registro:** 2026-12-12
- **Identificador:** ADR-0004

## Contexto

O temporizador não pode depender da montagem do card do Dashboard. Precisa
recuperar prazo após recarga/suspensão, manter histórico idempotente e lidar com
mais de uma aba do mesmo perfil do navegador.

## Decisão

Manter o motor puro baseado em `deadlineAt` e um singleton FocusStore. Um
`FocusRuntime` no shell autenticado hidrata e coordena o temporizador enquanto
a sessão da árvore protegida existir. Persistir checkpoints e fila de
conclusões pendentes, não cada tick; usar UUID para deduplicar histórico.
Coordenar com Web Locks quando disponíveis e recorrer a lease localStorage
quando a aquisição estiver indisponível/rejeitada.

## Alternativas consideradas

As fontes revisadas não registram comparação contemporânea de bibliotecas ou
protocolos. Não reconstruímos uma análise histórica de alternativas.

## Justificativa

Registro retrospectivo baseado em `features/focus`, testes e
[`focus-runtime.md`](../../nexus-frontend/docs/architecture/focus-runtime.md).
As razões funcionais são inferidas da implementação atual; não são atribuídas
como motivação histórica comprovada.

## Consequências

### Positivas

- Remontagem/ocultação do card não reinicia o timer; callbacks atrasados são
  reconciliados pelo prazo absoluto.
- Fila pendente permite tentar novamente persistência de conclusões após falha.
- Web Locks serializa coordenação/comandos em navegadores que oferecem a API.

### Compromissos e limitações

- Fallback de lease não oferece compare-and-swap; disputa inicial e comandos
  inter-aba podem ser last-write-wins.
- localStorage não torna atômicas as gravações separadas de timer e histórico.
- Dados não são isolados por usuário; logout desmonta runtime mas preserva
  sessão e histórico no perfil local.
- Garantias dependem do suporte e comportamento do navegador; não são
  coordenação transacional distribuída.

## Referências

- [Arquitetura geral](../ARCHITECTURE.md)
- [Runtime do Pomodoro](../../nexus-frontend/docs/architecture/focus-runtime.md)
- [Baseline de acessibilidade](../ACCESSIBILITY_BASELINE.md)
