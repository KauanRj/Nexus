# Política de autenticação e sessão

Esta página é a fonte operacional de verdade para segurança e sessão. A
arquitetura conjunta e o fluxo resumido de autenticação estão em
[docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md).

## Access tokens

- O access token é JWT assinado com HS256 usando segredo Base64 de pelo menos
  256 bits. O parser verifica a assinatura e a expiração antes de aceitar o
  subject; tokens malformados, assinados com outra chave ou expirados não
  autenticam uma rota privada. Essas falhas retornam ProblemDetail genérico
  `401` (`AUTHENTICATION_REQUIRED`), sem incluir o token ou o motivo detalhado.
- A validade atual é de 15 minutos. O JWT é stateless: logout revoga o refresh
  token e remove seu cookie, mas não invalida imediatamente um access token já
  emitido. Esse access token pode continuar válido até expirar. Desativar a
  conta impede seu uso porque o filtro consulta novamente o usuário e verifica
  seu estado.
- Reduzir o prazo do access token é a política atual de revogação imediata
  limitada; blacklist ou introspecção distribuída não foram adicionadas.

## Refresh tokens

- O cliente recebe um valor aleatório de alta entropia em cookie `HttpOnly`;
  somente o hash SHA-256 do token é armazenado no banco. Tokens de usuário,
  cookies e cabeçalhos de autenticação não são escritos em logs.
- A validade atual é de 30 dias. A rotação revoga o token anterior e grava o
  próximo token na mesma transação. Uma consulta pessimista serializa duas
  tentativas concorrentes para o mesmo token: uma pode rotacionar; a tentativa
  que encontrar o token já revogado recebe o resultado inválido (401) e o
  controller remove o cookie inválido.
- Logout revoga o refresh token apresentado e remove o cookie. Tokens
  desconhecidos e ausentes não causam falha no logout.
- Não há identificador de família nem detecção que revogue todos os tokens
  descendentes quando um token antigo é reutilizado. Rejeitar uma segunda
  solicitação pode ser tanto replay quanto duas renovações legítimas simultâneas;
  revogar uma família nessa situação encerraria também a sessão recém-rotacionada.
  A implementação atual escolhe aceitar no máximo uma rotação e não revogar
  outras sessões por inferência. Clientes devem compartilhar/single-flight a
  renovação dentro da aplicação. Coordenar abas ou acrescentar famílias exige
  política de concorrência, migração e testes próprios.
- Como o access token é stateless, o refresh token é o mecanismo de revogação
  persistido. O logout não revoga todas as sessões do usuário nem invalida JWTs
  já emitidos.

<a id="protecao-contra-excesso-de-tentativas"></a>

## Proteção contra excesso de tentativas

`POST /api/v1/auth/login` aceita até 10 requisições por IP por janela de um
minuto; `/api/v1/auth/refresh` aceita até 30. O limite conta requisições,
independentemente do resultado de autenticação, usa o endereço de conexão do
servidor e responde `429`, `Retry-After` e `ProblemDetail` com código
`RATE_LIMITED`. O texto não indica se o usuário existe. Não há bloqueio
permanente de conta.

`POST /api/v1/users/setup` permanece público para permitir a configuração
inicial, exige CSRF e a restrição PostgreSQL permite somente uma conta. Esse
endpoint não usa o limitador de login/refresh; em uma implantação exposta antes
da criação da conta, a primeira solicitação válida pode reivindicar a conta
única. O provisionamento em produção deve ser feito em janela controlada ou
protegido por um segredo de bootstrap de uso único antes da exposição pública.
Esse segredo de bootstrap ainda não faz parte da implementação.

O controle é em memória, limitado a 10.000 buckets LRU por processo. Reiniciar a
aplicação limpa os contadores; múltiplas instâncias não compartilham limites e
um atacante distribuído pode contorná-los. Quando houver múltiplas instâncias
ou exposição maior, avaliar rate limiting no proxy/WAF ou armazenamento
distribuído. A aplicação não confia em `X-Forwarded-For` sem configuração de
proxy confiável; configure a camada de proxy antes de mudar essa política.
Clientes atrás do mesmo IP compartilham a cota.

## CORS, CSRF e cookies

- CORS permite credenciais apenas para origens listadas. No perfil `prod`, a
  inicialização rejeita configuração vazia, curingas, origens HTTP e URLs que
  não sejam uma origem HTTPS exata.
- Login, refresh e logout continuam protegidos por CSRF. A limitação de taxa é
  executada antes da validação CSRF para também limitar tentativas com token
  ausente ou inválido.
- O cookie de refresh permanece `HttpOnly`, `SameSite=Lax`, limitado a
  `/api/v1/auth`, com 30 dias e `Secure` controlado pelo perfil (`false` em dev,
  `true` em prod). A remoção usa o mesmo path e expiração imediata.
- O cookie CSRF precisa ser legível pelo cliente e por isso não é `HttpOnly`;
  ele agora acompanha `Secure` do perfil e usa `SameSite=Lax`. Isso não substitui
  a validação do token CSRF no servidor.
- `SameSite=Lax` pressupõe frontend e API no mesmo site registrável. Uma
  implantação realmente cross-site precisa rever cookies (`SameSite=None` e
  HTTPS) e política CORS de forma coordenada.

## Transações e dados temporais

- A criação inicial é protegida pelo service transacional e pela restrição
  única existente no PostgreSQL. Em corrida, a restrição é a garantia final e a
  camada HTTP traduz violação de integridade para conflito (409).
- Refresh revoga o token anterior e grava o sucessor na mesma transação; falha
  na inserção do sucessor desfaz a revogação.
- Os campos históricos `criado_em`, `atualizado_em`, `expira_em` e os campos
  REST correspondentes usam `TIMESTAMP`/`LocalDateTime`, sem zona. Eles são
  comparados com o relógio local da JVM. Não foram convertidos para UTC nesta
  etapa, pois reinterpretar valores existentes exigiria conhecer a zona
  histórica usada ao gravá-los. Novos instantes devem usar `Instant`/UTC e uma
  migration explícita, com estratégia de conversão documentada; o contrato REST
  atual permanece inalterado.

## Logging e configuração

Não registrar credenciais, JWTs, refresh tokens, cookies ou cabeçalhos de
autorização. A limpeza de tokens emite somente a quantidade de registros
removidos. `DaoAuthenticationProvider` é configurado explicitamente para usar
o `CustomUserDetailsService` e o `PasswordEncoder`; o aviso do Spring sobre
`UserDetailsService` não utilizado descreve essa escolha explícita, que é
necessária neste arranjo e não deve ser removida sem reconfigurar o
`AuthenticationManager`.

O principal `AuthenticatedUsuarioDetails` retém a entidade `Usuario` carregada
pelo provider durante a autenticação do login. `AuthService` reutiliza essa
instância para emitir tokens e associar o refresh token, evitando uma segunda
consulta por email. A checagem de senha e de conta ativa continua no
`DaoAuthenticationProvider`; o filtro JWT continua consultando o usuário em
cada requisição para refletir desativações sem cache.

Segredos e credenciais são fornecidos por ambiente, como descrito no README.
Configuração `prod` exige cookie seguro e origem HTTPS explícita; o JWT usa
chave forte e não deve ser reutilizado entre ambientes.

## Auditoria consolidada da etapa 10.5

**Referência:** 12/12/2026. Esta revisão estática consultou a configuração e o
código versionados, além dos resultados de integração real documentados na
[etapa 10.4](../../docs/FINAL_VALIDATION.md#etapa-104--integração-real-frontend-backend-e-postgresql).
Não houve acesso a bancos nesta etapa. A validação real de login, refresh,
CSRF, cookies e logout ocorreu em `nexus_test_db` na etapa 10.4; não foi
reexecutada aqui.

### Controles confirmados

- JWT HS256: a chave Base64 é validada ao inicializar; o parser valida
  assinatura e expiração. A consulta ao usuário em toda requisição autenticada
  mantém a verificação de conta desativada atualizada.
- BCrypt com fator 12; login e setup validam DTOs no backend. A resposta de
  autenticação não revela se a conta existe.
- Refresh token aleatório, armazenamento somente do hash SHA-256, validade de
  30 dias, rotação transacional e bloqueio pessimista da linha durante refresh.
  A execução 10.4 observou a invalidação do token anterior e replay com 401.
- Cookie de refresh `HttpOnly`, `SameSite=Lax`, path restrito; o perfil `prod`
  exige `Secure` e origens CORS HTTPS explícitas. Login, refresh, logout e
  mutações permanecem protegidos por CSRF. O cookie CSRF é legível pelo
  frontend por necessidade do padrão double-submit.
- Rotas privadas exigem autenticação; OpenAPI/Swagger é desabilitado no perfil
  de produção. O setup inicial é a exceção pública documentada.
- Mensagens REST de erro usam ProblemDetail sem stack trace ou detalhe SQL.
  A inspeção do frontend não encontrou uso de `dangerouslySetInnerHTML`,
  `innerHTML`, `outerHTML`, `document.write`, `eval`, `new Function`,
  `DOMParser` ou `insertAdjacentHTML` em `src`.
- Dados locais são validados por Zod e têm versionamento, arquivo de
  recuperação, preservação de legados e rollback em falhas observáveis. Isso
  não fornece transações entre chaves do localStorage nem isolamento por conta.

### Riscos consolidados

| ID | Prioridade / estado | Evidência e impacto | Mitigação atual | Próximo passo recomendado |
| --- | --- | --- | --- | --- |
| SEC-01 | **P0 — bloqueador de publicação, confirmado** | `POST /api/v1/users/setup` é público e sem limite próprio ou bootstrap secret. Antes da primeira conta, um terceiro que enviar dados válidos pode reivindicar a conta única. CSRF reduz requisições cross-site no navegador, mas não impede clientes diretos. | Conta única no PostgreSQL e CSRF; não são provisionamento seguro para serviço exposto. | Definir e implementar provisionamento restrito/segredo de uso único e testar antes de qualquer exposição pública. |
| SEC-02 | **P0 — bloqueador de publicação, rotação não comprovada** | Uma credencial PostgreSQL foi anteriormente versionada; a limpeza do histórico não a revoga. Este checkout não prova rotação, consumidores atualizados ou expurgo de cópias antigas. | Histórico Git corrigido conforme registro anterior; `.gitignore` exclui arquivos `.env` e propriedades locais, mantendo exemplos. | Revogar/substituir a credencial no serviço que a utilizou e confirmar consumidores. Não registrar seu valor. |
| SEC-03 | **P0 — bloqueador operacional, estado desconhecido** | Backups/cópias podem conter credenciais ou dados sensíveis; acesso, criptografia, retenção e cópias de histórico antigo não foram inspecionados nesta etapa. | Nenhuma evidência operacional suficiente no repositório. | Inventariar backups, restringir acesso, definir retenção/criptografia e tratar cópias antigas segundo política autorizada. |
| SEC-04 | **P1 — limitação confirmada** | JWT de acesso permanece válido por até 15 minutos após logout; não existe revogação imediata nem família/reutilização de refresh tokens. | Refresh revogado; contas desativadas são verificadas em cada chamada autenticada. | Decidir a janela aceitável de revogação e implementar/testar uma política compatível, se o requisito exigir encerramento imediato. |
| SEC-05 | **P1 — condição concorrente plausível, não reproduzida** | Refresh bloqueia a linha do token; logout usa `findByToken` sem o mesmo lock e não associa sucessores. Se refresh e logout concorrentes processarem o mesmo cookie, a resposta de refresh pode instalar o cookie sucessor depois da remoção do cookie pelo logout. A etapa 10.4 não testou esta corrida. | Rotação transacional e lock no refresh; logout revoga o token apresentado quando encontrado. | Definir semântica da concorrência/logout, criar teste com PostgreSQL de teste e decidir se exige mudança de modelo/lock. Não alegar reprodução. |
| SEC-06 | **P1/P2 — limitação confirmada** | Limites de 10 logins/min e 30 refresh/min usam `remoteAddr`, janela fixa e mapa LRU limitado a 10.000 buckets por processo. Sob grande cardinalidade, buckets ainda ativos podem ser expulsos; restart e múltiplas instâncias reiniciam/dividem a contagem. Proxy não confiável pode concentrar IPs; IPs compartilhados dividem cota. | 429, `Retry-After`, limite de memória, sincronização local; não confia em `X-Forwarded-For` automaticamente. | Operar atrás de proxy com configuração explicitamente confiável; avaliar proteção distribuída/WAF se houver escala. Avaliar remoção periódica de entradas expiradas e efeito de evicção. |
| SEC-07 | **P1 para multiusuário — confirmado** | Preferências e dados de produtividade no localStorage não são isolados por usuário e persistem no perfil do navegador ao trocar de conta. | Estado atual restringe criação a uma conta no backend, mas isso não isola dados locais em navegador compartilhado. | Definir propriedade/limpeza local e migração para dados remotos por usuário antes de oferecer multiusuário ou troca de contas. |
| SEC-08 | **P2 — confirmado, condicional à versão** | O ambiente de teste registrado usa PostgreSQL 19; o Flyway em uso declara verificação formal até PostgreSQL 18. Testes locais passaram, sem prova de suporte oficial. | Migrations versionadas e validaram no ambiente registrado. | Preferir versão oficialmente suportada ou validar formalmente a combinação antes da publicação. |
| SEC-09 | **P2 — dependência/operacional, não demonstrado** | Rate limiting em processo e coordenação de sessão não oferecem consistência entre instâncias. | Limitações estão documentadas; deployment atual não foi validado em cluster. | Fazer desenho operacional e teste de concorrência quando houver requisito de múltiplas instâncias. |

### Dependências — verificação parcial

Em 12/12/2026, `npm audit` não obteve acesso ao endpoint de advisories do
registry npm; portanto, não há relatório completo de vulnerabilidades nem
resultado de severidades para todas as dependências. Maven SCA também não foi
executado. Uma consulta seletiva às advisories oficiais e ao lockfile indicou
React Router `7.18.7` e Vite `8.4.2`; as advisories verificadas de React Router
listam correções anteriores a `7.18.7`, e os intervalos revisados do Vite não
incluem `8.4.2`. O projeto usa `BrowserRouter` declarativo, não declara pacotes
React Server Components e não tem servidor React Router Framework/RSC. Esta
checagem dirigida não substitui uma auditoria completa de dependências e não
prova ausência de vulnerabilidades.

Fontes consultadas: [GitHub Advisory Database — React Router ReDoS](https://github.com/advisories/GHSA-x8j4-g9rr-8j87), [React Router prototype pollution](https://github.com/advisories/GHSA-qhgm-jj2j-75wj), [React Router XSS](https://github.com/advisories/GHSA-mjj8-rxh9-q8f5), [React Router CSRF](https://github.com/advisories/GHSA-8wpx-2pj4-ggvx), [Vite advisories](https://github.com/vitejs/vite/security/advisories), [Vite RCE advisory](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7) e [Vite Windows path advisory](https://github.com/vitejs/vite/security/advisories/GHSA-fx2h-pf6j-xcff).

Uma varredura heurística dos 244 arquivos de texto versionados nesta revisão
não encontrou padrões de alta confiança para chaves privadas, JWT compacto ou
URLs de banco com credenciais. Não foram impressos valores. Isso não inspeciona
todo o histórico, artefatos locais, logs ou backups, nem comprova rotação da
credencial histórica. A revisão completa do histórico permanece a evidência
anterior de limpeza; a rotação precisa ser confirmada externamente.
