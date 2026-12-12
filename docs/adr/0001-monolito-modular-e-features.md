# ADR-0001: Monólito modular e organização frontend por features

- **Status:** Aceita (registro retrospectivo)
- **Data de registro:** 2026-12-12
- **Identificador:** ADR-0001

## Contexto

O backend implantado é uma única aplicação Spring Boot; os pacotes de produção
atuais são `auth`, `user` e `shared`. O frontend React é organizado por
`features/auth`, domínios de produtividade, `features/dashboard` e `shared`.
As arquiteturas detalhadas descrevem limites para os próximos domínios.

## Decisão

Manter o backend como monólito modular, com módulos donos de suas regras e
repositórios, sem chamadas entre controllers. Organizar frontend por feature;
Dashboard compõe domínios para a visão geral, e infraestrutura compartilhada
fica em `shared` somente quando possui consumidores reais. Não criar módulos
backend vazios nem extrair serviços independentes sem necessidade demonstrada.

## Alternativas consideradas

As fontes disponíveis não registram alternativas contemporâneas à adoção. Não
reconstruímos uma comparação histórica.

## Justificativa

Reconstrução retrospectiva a partir do código e de
`nexus-backend/docs/ARCHITECTURE.md` e
`nexus-frontend/docs/architecture/frontend-modules.md`. Não há ata histórica
que comprove a motivação original.

## Consequências

### Positivas

- Um processo de backend, deployment e transações simples enquanto apenas
  autenticação/usuário existem no servidor.
- Fronteiras de domínio e dependências explícitas para a evolução incremental.
- O Dashboard não se torna proprietário das regras dos domínios frontend.

### Compromissos e limitações

- `shared` security integra explicitamente filtros do pacote `auth`.
- `AuthService` e detalhes de autenticação usam a entidade `Usuario`, um
  acoplamento existente que não é removido por esta decisão.
- Limites são convenções/documentação; validação arquitetural automática
  contínua não está instalada.
- Escala ou ownership que justifiquem serviços separados ainda precisam de
  evidências futuras.

## Referências

- [Arquitetura geral](../ARCHITECTURE.md)
- [Arquitetura backend](../../nexus-backend/docs/ARCHITECTURE.md)
- [Arquitetura frontend](../../nexus-frontend/docs/architecture/frontend-modules.md)
