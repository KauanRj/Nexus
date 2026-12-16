# Runtime global do Pomodoro

Esta página é a referência operacional detalhada do timer. A visão geral e os
limites do sistema estão em [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md).

## Ciclo de vida

`FocusRuntime` fica dentro da rota protegida e acima de `DashboardLayout`. A instância, portanto, permanece montada enquanto a pessoa navega pelas páginas autenticadas; ocultar ou desmontar `FocusCard` não interrompe a sessão. O runtime hidrata o `FocusStore`, coordena a reconciliação temporal e limpa listeners, intervalos e a posse de coordenação ao sair da árvore autenticada. O card apenas lê seletores do store e dispara comandos.

O estado persistido continua usando `nexus_focus_timer_v1` e o histórico continua em `nexus_focus_sessions`. Hidratação apenas lê e valida o snapshot; conclusão e gravação da fila pendente são responsabilidade do coordenador, evitando que cada aba gere um UUID diferente ao recuperar o mesmo prazo vencido.

As operações de reiniciar e trocar de modo também reconciliam o prazo dentro do lock. Isso evita apagar uma sessão que já venceu quando o comando do usuário chega antes do próximo tick.

## Precisão e abas

O prazo absoluto `deadlineAt` continua sendo a referência temporal. O coordenador verifica a sessão a cada segundo, e também ao receber `visibilitychange`, `focus`, `pageshow` e alterações de armazenamento. O cálculo usa o relógio atual contra o prazo, portanto atraso de callback ou suspensão do computador não acumula deriva. A conclusão usa o instante de `deadlineAt`; pausas não avançam. O snapshot do temporizador não é gravado a cada tick.

Em navegadores com Web Locks, uma aba mantém o lock exclusivo `nexus-focus-runtime-v1` enquanto coordena o relógio. As operações que podem gravar estado também usam o lock `nexus-focus-state-v1`, relendo timer e histórico após adquirir o lock. Isso serializa comandos e conclusão entre abas no navegador compatível, reduzindo o risco de um comando gravar um snapshot antigo sobre uma sessão recém-concluída. Outras abas atualizam a apresentação pela deadline e acompanham alterações persistidas via `storage`.

Ao fechar a aba coordenadora, o navegador libera o lock e uma aba restante tenta adquiri-lo novamente em até um intervalo de retry (cinco segundos). Sem Web Locks, ou se a solicitação do lock for rejeitada, o runtime usa uma lease curta em `nexus_focus_runtime_lease`; ela é renovada periodicamente e verificada antes de assumir a coordenação. A fila de operações sem Web Locks serializa somente dentro de uma aba: comandos simultâneos entre abas continuam podendo resultar em last-write-wins. A lease também não é uma transação/CAS e duas abas podem disputar o primeiro lease em uma condição de corrida. A deduplicação por UUID/outbox protege retries de uma mesma conclusão, mas `localStorage` não oferece garantias transacionais entre timer e histórico.

Com ações em abas diferentes, as mudanças persistidas propagam-se pelo evento `storage`; uma aba que acabou de agir já atualiza seu próprio store. Com Web Locks, comandos do FocusStore são serializados pelo lock de estado. Sem essa API, comandos quase simultâneos entre abas são last-write-wins. Não é usado `BroadcastChannel`: o `storage` é suficiente para refletir gravações duráveis e mantém a persistência como fonte única da sincronização.

## Logout e novo login

Logout desmonta o shell autenticado e libera o runtime, sem apagar nem reiniciar o temporizador ou o histórico. O prazo absoluto permanece salvo; após novo login, o runtime hidrata o estado e, se o prazo tiver vencido, registra a sessão de foco com o horário efetivo do prazo. Assim, uma sessão ativa continua contando durante o logout. Como os dados locais não são associados a um identificador de usuário, esse estado é compartilhado pelo perfil do navegador; não deve ser tratado como armazenamento multiusuário isolado.

## Testes

Vitest cobre os três modos e suas durações, atraso do relógio, expiração durante ausência, recuperação ativa/pausada, histórico legado, deduplicação, conclusão com horário do prazo, falha de gravação do timer/histórico, retry da outbox, JSON corrompido e versão futura. Também cobre comando de reset/troca no instante do prazo, conclusão com card oculto, runtime em StrictMode, limpeza de intervalos/listeners e fallback por lease com Web Locks ausente ou rejeitado. Playwright cobre pausa/retomada após recarga, logout/login com sessão ativa, comandos concorrentes, conclusão única e transferência do coordenador ao fechar a primeira aba, em duas páginas do mesmo contexto Chromium. Os testes E2E simulam a API de autenticação e não acessam backend nem banco.

## Investigação AN.7.3.C — 15/12/2026

A falha foi reproduzida antes das alterações em execução concorrente: o cenário
passou 9/10 vezes com `--workers=2 --retries=0 --repeat-each=10`; a repetição
restante esperou duas conclusões, mas observou uma. Em execução isolada com um
worker, passou 5/5. O screenshot/contexto da falha mostrou o segundo timer ainda
em `00:01`/“Sessão em andamento”, sem a segunda conclusão.

A causa comprovada está na preparação do teste, e não há evidência de defeito
no runtime: depois de fechar a aba coordenadora, o teste não observava a
transferência do Web Lock antes de continuar. Em seguida disparava “Iniciar” e
alterava diretamente o `localStorage` sem aguardar o término da ação assíncrona
nem confirmar o novo prazo ativo. A escrita direta na própria aba não emite um
evento `storage` nela; sem sincronizar por um evento que o runtime escuta, o
teste dependia da liderança/polling incidental. A falha capturada deixou o
temporizador no segundo estado de execução, demonstrando que a expiração
preparada não havia sido processada dentro da janela observada.

A correção foi restrita ao E2E: aguardar explicitamente que a segunda aba
detenha `nexus-focus-runtime-v1`, confirmar “Sessão em andamento” antes de
preparar a expiração sintética, e disparar `focus` após a escrita para usar o
caminho de sincronização já suportado. As assertions mantêm uma conclusão na
primeira expiração concorrente e exigem duas conclusões com IDs e horários
distintos após a transferência. Nenhum código de runtime ou persistência foi
alterado.

Depois da correção, o cenário foi repetido 10/10 vezes com dois workers, sem
retries. A suíte completa passou 47/47 serial (`--workers=1 --retries=0`) e
47/47 concorrente (`--workers=2 --retries=0`). Vitest: 187/187; ESLint,
typechecks da aplicação/Node e E2E passaram. Esses resultados confirmam a
estabilidade do cenário sob as configurações exercitadas, não são prova de
atomicidade distribuída do `localStorage`. O fallback por lease continua sujeito
a disputa de aquisição e comandos inter-abas last-write-wins; a conclusão
transacional entre timer e histórico permanece limitada ao navegador e às
operações persistidas existentes. A pendência específica de investigação da
falha histórica é encerrada como problema de sincronização/precondição do teste;
os limites arquiteturais do fallback permanecem documentados.
