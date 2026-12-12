# Contribuindo com o NEXUS

Este guia descreve o fluxo de contribuição recomendado para o repositório. Ele
não presume equipes, revisores designados, SLA ou regras de aprovação que não
foram configuradas. A licença do projeto ainda não foi definida; consulte
[ROADMAP.md](docs/ROADMAP.md) antes de redistribuir ou tratar o projeto como
open source.

## Preparar o ambiente

1. Leia o [README principal](README.md) para compreender o produto e seu estado.
2. Configure os pré-requisitos pelo [guia de desenvolvimento](docs/DEVELOPMENT.md).
3. Use instalações locais e segredos próprios. Não use nem publique credenciais
   pessoais, dados do navegador ou bancos de outras pessoas.
4. Antes de testes PostgreSQL, leia [TESTING.md](docs/TESTING.md): a integração
   backend exige configuração explícita e é protegida para usar exclusivamente
   `nexus_test_db`. Não acesse `nexus_db` em uma suíte automatizada.

## Compreender arquitetura e escolher uma atividade

- Consulte [ARCHITECTURE.md](docs/ARCHITECTURE.md) para fronteiras e dados;
  [ENGINEERING_STANDARDS.md](docs/ENGINEERING_STANDARDS.md) para práticas,
  Definition of Done e checklist de módulos.
- Para rotas e contratos existentes, use
  [API.md](nexus-backend/docs/API.md); para riscos e políticas de auth, use
  [SECURITY.md](nexus-backend/docs/SECURITY.md).
- Roadmap é direção estratégica; Trello acompanha atividades. Não presuma que
  uma ideia planejada tem requisitos, endpoint ou autorização para implementar.
  Confirme o escopo e critérios de aceite antes de ampliar o trabalho.
- Para decisões estruturais duradouras, consulte os seis [ADRs](docs/adr/README.md)
  e registre uma nova decisão somente quando houver decisão concreta, contexto,
  alternativas relevantes e consequências.

## Implementar e validar

1. Faça uma alteração incremental dentro do escopo acordado. Preserve dados,
   contratos e alterações preexistentes.
2. Valide entradas externas, preserve autorização e não registre segredos.
   Para frontend, mantenha uma fonte de verdade e os padrões de persistência;
   para backend, mantenha limites de domínio, DTOs e migrations incrementais.
3. Adicione ou ajuste testes da camada afetada. Escolha a verificação conforme
   o risco e os arquivos alterados; comandos e limites estão em
   [TESTING.md](docs/TESTING.md). Não trate E2E com API simulada como integração
   backend.
4. Execute as verificações obrigatórias e condicionais indicadas pela
   [Definition of Done](docs/ENGINEERING_STANDARDS.md). Documente qualquer
   teste omitido, limitação ambiental ou pendência relevante; não apresente
   resultados históricos como execução atual.
5. Atualize a fonte documental responsável se comportamento, contrato,
   configuração, segurança, performance ou acessibilidade mudar. Evite copiar
   o mesmo procedimento para vários guias.

## Revisar alterações

Antes de preparar um commit, confira o estado e o diff completo. Verifique se:

- apenas arquivos do escopo estão alterados;
- não há arquivos `.env`, credenciais, tokens, dados pessoais ou saídas de teste;
- relatórios e artefatos gerados continuam ignorados pelo Git;
- migrações existentes não foram reescritas;
- erros e limitações não foram ocultados afrouxando testes ou segurança;
- links e comandos documentados correspondem aos arquivos/configuração atuais.

Use `git diff --check` e revise `git status`, `git diff` e `git diff --cached`.
Não descarte mudanças de outra atividade. Commits vazios não são usados sem uma
justificativa explícita.

## Commits

O projeto adota Conventional Commits com assunto em português. Mantenha commits
pequenos e coesos, separe mudanças independentes e descreva a intenção real da
alteração. Tipos, exemplos e fluxo recomendado estão em
[ENGINEERING_STANDARDS.md](docs/ENGINEERING_STANDARDS.md) e
[DEVELOPMENT.md](docs/DEVELOPMENT.md).

Tipos usados ou previstos na convenção do projeto:

| Tipo | Uso |
| --- | --- |
| `feat` | Capacidade de produto compatível. |
| `fix` | Correção de comportamento. |
| `refactor` | Mudança estrutural sem alterar comportamento intencional. |
| `perf` | Otimização sustentada por evidência apropriada. |
| `test` | Inclusão ou ajuste de testes. |
| `docs` | Documentação. |
| `chore` | Manutenção de ferramenta ou repositório. |
| `build` | Build e dependências de empacotamento. |
| `ci` | Automação de integração/entrega contínua. |
| `style` | Formatação sem mudança funcional. |

Use `escopo` opcional para indicar domínio (`auth`, `focus`, `frontend`), sem
transformá-lo em lista rígida. Escreva o assunto em português, curto e claro,
descrevendo o resultado. Alguns exemplos reproduzem padrões existentes no
histórico; os demais ilustram a forma convencional. O histórico não é reescrito.

Exemplos:

```text
feat(notes): adicionar visualização completa de anotações
fix(auth): rejeitar configuração insegura de cookie em produção
refactor(frontend): organizar contratos por funcionalidade
perf(auth): eliminar consulta redundante no login
test(accessibility): adicionar auditoria axe automatizada
docs(performance): registrar medições do backend
chore(backend): padronizar ambiente Java 21 e cobertura
build(frontend): atualizar configuração de produção
ci(frontend): validar typecheck e testes no pipeline
style(frontend): padronizar formatação do código
```

Não reescreva histórico compartilhado sem coordenação e não inclua segredo para
“corrigir” histórico. Push, pull request, tags e publicação são ações distintas
do commit local; faça-as deliberadamente conforme o fluxo acordado, sem assumir
que este guia as executa.

## Branches e revisão

O fluxo observado é desenvolvimento na branch `main`, atualização local com
`git pull --ff-only` quando existe upstream e commits locais; publicação remota
é deliberada. Para trabalho isolado ou colaboração, recomenda-se uma branch
curta de funcionalidade ou correção baseada em `main`, seguida de revisão por
pull request quando houver outra pessoa revisando. Integre somente após validar
o diff e as verificações pertinentes. Não há regra de branch protegida nem
aprovação obrigatória documentada neste repositório; não presuma que o GitHub
está configurado dessa forma.

## Acompanhamento do trabalho

O Trello é usado para acompanhar atividades executáveis; este guia e o roadmap
não substituem o quadro nem definem colunas ou regras que não estejam
documentadas. Atualizar um cartão, concluir tecnicamente uma alteração, criar
commit local, enviar push e publicar o produto são ações distintas. Registre o
andamento no quadro conforme o fluxo do projeto, sem considerar um commit local
como publicação e sem sincronizar remotamente de forma automática.

## Versões do produto e releases

Semantic Versioning (`MAJOR.MINOR.PATCH`) pode ser adotado quando o produto
tiver uma versão pública e contratos estáveis: MAJOR para incompatibilidades,
MINOR para capacidades compatíveis e PATCH para correções compatíveis.
Pré-releases podem indicar avaliação (`alpha`, `beta`, `rc`); tags devem ser
imutáveis e releases devem ter notas verificáveis. Esta é uma proposta, não
política já operacional. Nenhuma versão oficial do produto, tag ou release é
definida aqui. A versão do artefato Maven e versões de dependências não são a
versão do produto.

Um `CHANGELOG.md` pode ser criado quando a primeira versão/release for decidida;
não registrar nele versões fictícias ou retrospectivas sem evidência. Não
alterar versões dos manifestos ou criar tags/releases sem autorização.

