# ADR-0003: Sessão JWT e provisionamento atual da conta

- **Status:** Implementada com limitações registradas
- **Data de registro:** 2026-12-12
- **Identificador:** ADR-0003

## Contexto

O cliente web precisa autenticar-se na API atual e proteger chamadas mutáveis
contra CSRF. O backend persiste usuários e refresh tokens; a instalação atual
está limitada a uma conta.

## Decisão

Usar access token JWT Bearer de curta duração no estado em memória do frontend e
refresh token aleatório em cookie `HttpOnly`, com somente hash armazenado no
backend. Rotacionar refresh em transação; exigir CSRF nas operações mutáveis,
incluindo login, refresh, logout e setup. O endpoint público de setup aceita a
primeira conta enquanto não houver usuário e permanece restrito a uma conta.

## Alternativas consideradas

Não há registro histórico confiável das alternativas consideradas. Esta seção
não presume avaliação de sessão server-side, família de tokens ou outro
protocolo.

## Justificativa

Reconstrução retrospectiva dos contratos REST, configuração Spring Security,
`AuthService`, cliente HTTP e store de autenticação atuais. A decisão descreve
comportamento, não declara que todas as limitações estão resolvidas.

## Consequências

### Positivas

- Refresh token não é exposto no JSON e pode ser revogado no backend.
- CSRF protege endpoints que usam cookies e o cliente busca o token antes de
  requisições mutáveis.
- Rotação serializa operações concorrentes para um mesmo token no banco.

### Compromissos e limitações

- Logout revoga o refresh apresentado, mas um access JWT já emitido pode valer
  até expirar (atualmente até 15 minutos).
- Não há famílias de refresh tokens nem detecção de reutilização por família.
- Rate limiting é em memória, limitado por processo; múltiplas instâncias não
  compartilham contadores e reinício os limpa.
- Setup público não possui rate limit próprio nem segredo bootstrap. A primeira
  solicitação válida pode reivindicar a conta; provisionamento controlado e
  proteção apropriada são pré-requisitos para exposição pública.
- O sistema de conta única não equivale a isolamento multiusuário dos dados
  locais de produtividade.

## Referências

- [Arquitetura geral](../ARCHITECTURE.md)
- [Política de segurança e sessão](../../nexus-backend/docs/SECURITY.md)
- [Contratos REST](../../nexus-backend/docs/API.md)
- [Guia de desenvolvimento](../DEVELOPMENT.md)
