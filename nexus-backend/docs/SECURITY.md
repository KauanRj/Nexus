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
