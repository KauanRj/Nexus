# ADR-0006: Infraestrutura compartilhada de foco e overlays

- **Status:** Implementada; requer validação contínua
- **Data de registro:** 2026-12-12
- **Identificador:** ADR-0006

## Contexto

Diálogos e Bottom Sheets existem em fluxos distintos e precisam compartilhar
comportamento de foco, fechamento por camada e interação com o conteúdo de
fundo sem duplicar handlers em cada formulário.

## Decisão

Reutilizar hooks de foco modal e camadas dismissible, o registro ordenado de
overlays e o componente compartilhado `BottomSheet`. Respeitar semântica nativa
e nomes acessíveis; aplicar comportamento modal somente quando foco, Escape e
interação de fundo correspondem a esse papel. A política de movimento reduzido
é provida pelo MotionConfig e os testes axe cobrem estados selecionados.

## Alternativas consideradas

Não foi encontrado registro contemporâneo de avaliação de elemento `dialog`
nativo ou bibliotecas de focus management. Nenhuma alternativa histórica é
atribuída.

## Justificativa

Reconstrução retrospectiva dos componentes em `src/shared`, testes de foco e
auditorias documentadas em `ACCESSIBILITY_BASELINE.md`.

## Consequências

### Positivas

- Fluxos reais reutilizam a mesma estratégia para foco, Escape e overlays.
- Futuros componentes podem compartilhar correções e regressões por testes
  comuns.

### Compromissos e limitações

- A infraestrutura não comprova conformidade completa WCAG e requer revisão
  manual das interações específicas de cada diálogo.
- Scans axe são automatizados e cobrem apenas estados visitados; não substituem
  leitor de tela ou testes físicos.
- Novos fluxos precisam associar os hooks e regiões de anúncio corretamente;
  shared não deve importar regras de uma feature.

## Referências

- [Arquitetura geral](../ARCHITECTURE.md)
- [Baseline de acessibilidade](../ACCESSIBILITY_BASELINE.md)
- [Arquitetura de módulos frontend](../../nexus-frontend/docs/architecture/frontend-modules.md)
