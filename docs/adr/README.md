# Architecture Decision Records

Este diretório registra decisões estruturais de longo prazo e seus trade-offs.
Os documentos abaixo foram escritos retrospectivamente em 12/12/2026, com base
no código e documentação então disponíveis. Quando a justificativa histórica
ou alternativas não constavam nas fontes, isso está declarado no ADR; não se
deve ler a reconstrução como ata contemporânea da implementação.

| ID | Decisão | Estado |
| --- | --- | --- |
| [ADR-0001](0001-monolito-modular-e-features.md) | Monólito modular no backend e módulos por feature no frontend | Implementado |
| [ADR-0002](0002-fronteiras-de-persistencia-e-migracao.md) | PostgreSQL/Flyway para identidade; persistência local validada para produtividade | Implementado / integração futura |
| [ADR-0003](0003-autenticacao-e-provisionamento-atual.md) | JWT de acesso, refresh em cookie HttpOnly e CSRF; conta única/setup atual | Implementado com limitações registradas |
| [ADR-0004](0004-runtime-global-do-pomodoro.md) | Motor temporal por deadline e coordenação global entre abas | Implementado com garantias limitadas pelo storage |
| [ADR-0005](0005-carregamento-sob-demanda-de-rotas.md) | Carregamento sob demanda das rotas principais | Implementado |
| [ADR-0006](0006-infraestrutura-compartilhada-de-acessibilidade.md) | Camadas compartilhadas de foco e overlays | Implementado; auditoria contínua |

Para visão geral, dependências e fontes especializadas, consulte
[arquitetura geral](../ARCHITECTURE.md), e para direção ainda planejada,
[roadmap](../ROADMAP.md). ADRs registram decisões, não substituem a lista de
atividades nem aprovam automaticamente o escopo futuro.
