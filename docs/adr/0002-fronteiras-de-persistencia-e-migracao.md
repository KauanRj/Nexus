# ADR-0002: Fronteiras de persistência e integração gradual

- **Status:** Aceita (implementado; migração futura planejada)
- **Data de registro:** 2026-12-12
- **Identificador:** ADR-0002

## Contexto

O backend usa PostgreSQL e Flyway para usuários e refresh tokens. Os dados de
produtividade existentes no frontend são locais e os endpoints backend
correspondentes ainda não existem. O frontend possui stores Zustand, schemas
Zod, persistência validada e `dashboardDataSource`.

## Decisão

Manter PostgreSQL/Flyway como fonte do schema e dos dados atualmente suportados
no backend. Manter produtividade local em stores Zustand com armazenamento
versionado/validado e recuperação. Quando uma API de domínio for implementada,
migrar um domínio de cada vez por adaptador, com resposta validada e uma única
fonte ativa dos registros. A importação futura deve preservar os dados locais
até confirmar a reconciliação; não presumir sincronização ou isolamento por
usuário atualmente.

## Alternativas consideradas

As fontes disponíveis não registram uma avaliação contemporânea de
alternativas. Não inferimos motivos históricos para escolha do storage local.

## Justificativa

Registro retrospectivo baseado nos stores, `shared/persistence`, contratos
`DataResult` e documentação de arquitetura. A integração não é implementada e
depende de APIs reais, política de conflito e ownership aprovados.

## Consequências

### Positivas

- Os widgets atuais funcionam sem endpoints de produtividade fictícios.
- Schemas/migrations e mecanismos de recuperação protegem formatos locais
  legados.
- A interface pode manter seus contratos enquanto a origem de dados muda por
  domínio.

### Compromissos e limitações

- Produtividade existe no perfil local do navegador, sem isolamento por conta,
  backup remoto ou sincronização com o PostgreSQL.
- localStorage tem capacidade limitada e não oferece transações entre chaves ou
  abas.
- TanStack Query está instalado, mas não integrado como fonte de dados.
- Importação futura requer idempotência, deduplicação, resolução de conflitos,
  identidade do proprietário e política de rollback/retenção.

## Referências

- [Arquitetura geral](../ARCHITECTURE.md)
- [Arquitetura backend](../../nexus-backend/docs/ARCHITECTURE.md)
- [Arquitetura frontend](../../nexus-frontend/docs/architecture/frontend-modules.md)
- [Baseline de performance e persistência](../PERFORMANCE_BASELINE.md)
