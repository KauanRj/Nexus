# Implementação do editor por blocos — AN.7

> **Estado atual (AN.7.3.B):** Tiptap 3.35.2 é o editor definitivo aprovado pelo proprietário. Os trechos abaixo que descrevem BlockNote registram a história da prototipação e foram supersedidos; a implementação ativa, dependências, testes e demonstração são exclusivamente Tiptap. A demonstração continua temporária e não salva conteúdo.

**Estado histórico AN.7:** protótipo BlockNote. Supersedido pela implementação Tiptap descrita na atualização AN.7.3.B ao final deste documento; somente o editor Tiptap permanece ativo.

## Biblioteca, licença e dependências

O protótipo usa `@blocknote/core`, `@blocknote/react` e `@blocknote/ariakit` na versão **0.57.1**, todas sob MPL-2.0 segundo os metadados dos pacotes instalados. Não foram incluídos pacotes XL, extensões comerciais ou recursos pagos. React 19.3.1 e TypeScript 6 compilaram com o conjunto instalado; Vite concluiu o build. A instalação atual não constitui parecer jurídico nem auditoria integral de licenças transitivas.

## Contrato e adaptador

`noteDocumentSchema.ts` valida o contrato NEXUS aprovado na AN.5; `noteEditorSchema.tsx` restringe o schema BlockNote aos tipos aceitos; `noteDocumentAdapter.ts` converte nos dois sentidos. Testes de round-trip cobrem IDs, ordem, texto, marcas, links, listas aninhadas, checklist, código, citação, divisor, callout e documento vazio. Tipos desconhecidos são rejeitados em vez de descartados. Não se persiste o formato interno de BlockNote como contrato da API.

O protótipo não aceita imagens, anexos, tabelas ou incorporações. O conteúdo de código permanece texto literal. URLs passam pela allowlist do schema NEXUS. O backend AN.5 continua sendo a validação autoritativa.

## Recursos disponíveis no protótipo

- Parágrafo, H1–H3, listas com marcadores e numeradas, checklist, código, citação, divisor e callout.
- Comandos `/` em português, pesquisa sem depender de acentos e seleção por teclado; no mobile há folha de inserção usando o `BottomSheet` compartilhado, com foco inicial, contenção e retorno ao editor.
- Marcas permitidas pelo backend, incluindo negrito, itálico, sublinhado, tachado, código inline e link.
- Inserção, exclusão, reordenação com alternativa por botões, undo/redo, cópia de código e estado de checklist.
- Tema escuro Dark Emerald, CSS específico e carregamento lazy do editor.

A rota usa um documento sintético em memória. Ao sair com alterações pendentes, há confirmação antes de descartá-las. Nenhum dado é escrito em `nexus_notes`, localStorage ou PostgreSQL; não há indicação de “salvo”.

## Verificações da AN.7

Nesta etapa: ESLint e os typechecks da aplicação/E2E passaram; Vitest passou com **181 testes em 39 arquivos**; cobertura foi 88,58% de linhas, 86,10% de statements, 80,58% de branches e 84,77% de funções. Playwright serial completo passou com **40/40** e zero retries. Após o ajuste visual final do checklist, o E2E específico do editor foi repetido e passou **1/1**; não se afirma que a suíte completa tenha sido reexecutada depois desse CSS final. O build de produção passou.

A suite Playwright inclui oito casos axe. O caso do editor executa análises adicionais do conteúdo desktop, menu de comandos desktop e folha mobile, com as regras WCAG selecionadas ativas e zero violações após corrigir a semântica do combobox e IDs do `aria-activedescendant`. Isso não representa conformidade integral WCAG: leitores de tela, dispositivos físicos, teclado virtual real e navegação mobile real permanecem por validar.

## Performance observada e limitações

Build final: **4.967.276 bytes de JavaScript bruto e 1.588.006 bytes gzip somados em 46 arquivos emitidos**, incluindo chunks de idiomas carregados sob demanda. Chunk principal: **359,57 kB / 111,19 kB gzip**; página Notes: **35,48 kB / 9,28 kB gzip**; chunk lazy do editor: **1.012,11 kB / 312,69 kB gzip**. CSS global: **61,33 kB / 11,18 kB gzip**; CSS do editor: **68,68 kB / 11,82 kB gzip**. A soma de todos os arquivos não é o payload de entrada de cada rota. Em relação à baseline de 768,68 kB de JS total e chunk máximo de 353,91 kB, o custo de artefatos aumentou principalmente pelo editor e pelas dependências de localização. O Dashboard/login não importam o componente diretamente. Vite sinaliza chunk grande: o custo é material e precisa ser reavaliado antes da adoção definitiva. Não foi medida latência, LCP ou INP.

Capturas geradas no Chromium emulado (artefatos locais ignorados pelo Git): `nexus-frontend/test-results/an7-editor-desktop-document.png`, `an7-editor-slash-menu.png`, `an7-editor-formatting-toolbar.png`, `an7-editor-code-block.png`, `an7-editor-checklist.png`, `an7-editor-focus-mode.png`, `an7-editor-mobile.png`, `an7-editor-mobile-insert-menu.png` e `an7-editor-pomodoro-mobile.png`.

Compatibilidade de seleção/IME e teclado virtual foi verificada apenas em Chromium emulado. A experiência em Safari/iOS, Android físico, leitor de tela e teclado virtual de dispositivo não foi certificada. O próximo passo é AN.8, após revisar o custo do bundle e aprovar a adoção; nenhum dado legado foi migrado nesta etapa.

## Refinamento AN.7.1

**Estado:** correções de layout e usabilidade do protótipo aplicadas; a decisão de adoção definitiva continua pendente do proprietário. A demonstração permanece temporária, em memória e sem persistência.

| Problema observado | Causa identificada | Correção | Evidência/teste | Estado |
| --- | --- | --- | --- | --- |
| Margens externas e largura útil desperdiçada | A rota de Notes herdava containers e espaçamentos do layout de Dashboard. | Flag de full-height/full-bleed só para Notes, com organização alinhada à esquerda; layout do Dashboard preservado. | Capturas `an71-editor-desktop-document.png` e `an71-editor-focus-mode.png`; inspeção visual Chromium. | Corrigido e revisado visualmente. |
| Últimos blocos e ferramentas inferiores inacessíveis | A linha implícita do grid expandia para a altura intrínseca do editor (mais de 5.600 px), impedindo o scroll interno dos painéis. | Linha do grid limitada a `minmax(0, 1fr)`, ancestrais flex com `min-height: 0`, altura disponível herdada do shell e barra sticky; no mobile os controles quebram em linhas em vez de serem cortados horizontalmente. | Playwright com documento longo nos oito viewports entre 320×568 e 1920×1080; valida scroll, último bloco, controles dentro da toolbar e ausência de overflow horizontal. Capturas `an71-editor-final-*` em `nexus-frontend/test-results/`. | Corrigido e coberto; teclado virtual físico ainda não validado. |
| Cabeçalho da lista e busca podiam sumir durante leitura longa | O conteúdo rolável e o cabeçalho não tinham hierarquia visual fixa suficiente. | Cabeçalho/list controls ficam fora da área rolável dos cards e editor mantém scroll independente sob a área de edição. | E2E verifica cabeçalho da lista visível enquanto percorre o conteúdo longo em oito viewports. | Corrigido e coberto em Chromium. |
| Editor parecia um card destacado e tinha títulos desproporcionais | CSS do editor mantinha superfície/borda próprias e escala de títulos sem ajuste mobile. | Fundo integrado à superfície, bordas reduzidas, tokens NEXUS, títulos 32/26/21 px desktop e 26/22/18 px mobile, parágrafo 16 px e quebra de palavras longas. | Capturas desktop, foco e mobile; teste axe no estado mobile longo; cenários de conteúdo longo no E2E. | Refinado; zoom físico e dispositivos reais pendentes. |
| Demonstração difícil de localizar e criação parecia funcional | Acesso estava associado a uma ação indisponível e o FAB sugeria criação persistente. | Ação explícita “Experimentar editor (demonstração temporária)” na lista desktop/mobile; criação real segue desativada, FAB de criação removido. Aviso de conteúdo não salvo preservado. | E2E abre demonstração desktop/mobile e confirma texto temporário; demonstração não escreve `nexus_notes`. | Corrigido e coberto. |
| “Notas” tinha estado semântico ativo, mas o realce visual era inconsistente | Classe de texto dependia da composição CSS e não definia explicitamente a cor do ícone e do rótulo. | Cor do link ativo vinculada ao token primário no elemento de navegação; as rotas Notes incluem subrotas. | Teste E2E verifica `aria-current` e cor computada de link, ícone e texto; Agenda não recebe verde em `/notes`. | Corrigido e coberto. |
| Ferramentas de bloco ficavam distantes; alguns textos eram ingleses | Controles estavam no rodapé do editor; locale padrão e rótulos auxiliares não cobriam toda a interação. | Toolbar compacta sticky com ações do bloco selecionado; locale `pt-BR`, placeholder em português, ícones Lucide no menu `/` e rótulos acessíveis em português. | E2E de comandos, toolbar, formatação, código, checklist, callout, foco e menu mobile. | Refinado; validação com tecnologias assistivas reais pendente. |
| Ações de bloco ficavam cortadas lateralmente em telas estreitas | Grupo de ações exigia rolagem horizontal e os rótulos ocupavam a largura disponível. | Toolbar quebra os ícones em mais de uma linha; texto de botões fica visualmente compacto e nome acessível permanece completo. | Captura `an71-editor-final-390x844.png`; teste E2E afirma que cada controle cabe dentro da toolbar em todos os oito viewports. | Corrigido e revisado visualmente. |
| Havia risco de blocos estreitos causarem overflow | Conteúdo de código e palavras sem espaços podiam impor largura mínima aos ancestrais. | `min-width: 0`, quebra natural para texto comum e rolagem horizontal confinada aos blocos de código. | E2E mede overflow e alcança o fim do documento nos viewports estreitos e em paisagem; capturas reais Chromium. | Corrigido nos viewports emulados. |
| Axe detectou região rolável sem acesso por teclado no estado mobile vazio | O container de resultados tinha `overflow-y:auto`, mas não recebia foco de teclado. | Região nomeada “Resultados das anotações”, `tabIndex=0` e foco visível. Nenhuma regra axe foi desativada. | Teste axe repetido isoladamente e suíte serial completa pós-correção; desktop, 320 CSS px e Bottom Sheet passaram. | Corrigido e revalidado. |

As execuções direcionadas do E2E confirmaram os cenários acima. Na primeira suíte completa serial, 41/42 passaram; a falha foi a região rolável mobile reportada na tabela. Depois da correção, o axe correspondente passou isoladamente e a suíte serial completa passou com **42/42 testes**, sem retries. Após o último ajuste visual para deixar “Nova anotação” inequivocamente indisponível, passaram novamente os seis cenários de `notes-page.spec.ts` e o cenário axe de Notes (1/1); a suíte completa não foi repetida após esse ajuste apenas visual. Foram observados avisos Vite de assets preload e reduced motion; não houve falhas nas execuções citadas. O Playwright usa APIs simuladas, não integração real.

## Bundle, atribuição e decisão tecnológica após AN.7.1

Build final: **4.981.947 bytes JS brutos (1.592.472 gzip estimados em 46 arquivos)** e **134.011 bytes CSS brutos (23.567 gzip estimados em dois arquivos)**. O chunk lazy do editor mede **1.026,42 kB bruto (317,01 kB gzip estimado)**, contra a baseline AN.7 de 1.012,11 kB (312,69 kB gzip). `NotesPage` mede 35,61 kB/9,45 kB gzip; CSS global, 61,11 kB/11,16 kB gzip; CSS do editor, 72,90 kB/12,47 kB gzip. Vite mantém o aviso de chunk superior a 500 kB. A soma dos arquivos emitidos, gzip estimado e bytes transferidos por rota são métricas diferentes.

### Carregamento observado

Três sessões Chromium independentes no preview local de produção, com API autenticada simulada, CPU emulada a 4×, RTT de 100 ms e rede limitada a 1,6 Mbps down/750 kbps up. Cada amostra iniciou novo navegador/contexto; a reabertura ocorreu no mesmo contexto. Tempos vão do início da ação ao conteúdo interativo e não representam LCP/INP nem infraestrutura remota.

| Etapa | JS decodificado / transferido | CSS decodificado / transferido | Recursos JS/CSS novos | Tempo (amostras; mediana) |
| --- | ---: | ---: | ---: | ---: |
| Login frio | 508,2 / 166,2 kB | 61,1 / 11,4 kB | 6 | 1,97 / 2,05 / 2,39 s (2,05 s) |
| Dashboard após login | 184,0 / 55,4 kB | 0 / 0 kB | 11 | 1,55 / 1,58 / 1,65 s (1,58 s) |
| Listagem Notes | 35,4 / 9,7 kB | 0 / 0 kB adicionais | 1 | 0,93 / 0,89 / 1,11 s (0,93 s) |
| Primeira abertura do editor | 1.026,4 / 314,1 kB | 72,9 / 12,8 kB | 2 | 2,59 / 2,56 / 2,66 s (2,59 s) |

## Comparação Tiptap — AN.7.2

O protótipo BlockNote foi preservado. Uma demonstração equivalente Tiptap
3.35.2 foi acrescentada em `/notes/prototype-tiptap`, com editor lazy, adaptador
NEXUS↔Tiptap, menu de comandos e toolbar próprios. As duas opções aparecem na
página Notes; documentos são sintéticos, temporários e não são persistidos. A
prova não modifica a API, o backend nem a chave `nexus_notes`.

Os cinco pacotes diretos Tiptap usados estão em 3.35.2 e metadados MIT; nenhum
pacote comercial foi instalado. A árvore direta está deduplicada com as versões
ProseMirror já presentes via BlockNote. A validação completa de licenças
transitivas e obrigações de distribuição ainda requer revisão específica.

Resultados, builds isolados, medições de cinco sessões por editor/cenário,
matriz ponderada, acessibilidade e recomendação estão em
[EDITOR_COMPARISON.md](EDITOR_COMPARISON.md). O resumo do ensaio é que o chunk
isolado Tiptap mediu 428.212 bytes/135.390 bytes gzip estimados versus 1.026.426
bytes/317.010 gzip para BlockNote. Abertura fria sob o cenário comparativo
CPU 4×/RTT 100 ms/1,6 Mbps teve medianas de 1.574 ms e 2.756 ms,
respectivamente; são resultados Chromium local com API simulada, não métricas
de produção. Testes axe dos estados desktop e menu mobile da demonstração
Tiptap passaram após ajuste do alvo do checkbox. Na última suíte Playwright
completa, 41/44 passaram, com timeout do BottomSheet axe, timeout do axe do
indicador de foco (passou isoladamente) e falha de transferência concorrente do
FocusRuntime. Não foram ocultadas por retries/timeouts; os três cenários E2E
direcionados dos dois protótipos passaram após os ajustes finais. A adoção
continua pendente da avaliação e aprovação do proprietário; AN.8 não foi
iniciada.
| Reabertura no contexto aquecido | 0 / 0 kB adicionais | 0 / 0 kB adicionais | 0 | 0,40 / 0,38 / 0,51 s (0,40 s) |

Bytes transferidos vêm de Resource Timing do Chromium; CSS global carregado no login não é contado novamente nas rotas SPA. Endpoints de API foram simulados e o preview só ouviu em `127.0.0.1`; não houve acesso a backend ou banco. O Dashboard e a lista não requisitaram o chunk do editor nestas medições; a reabertura não transferiu assets adicionais.

Mapeamento exploratório do source map atribuiu a maior parte do código gerado ao grafo BlockNote/ProseMirror/Tiptap e UI (aproximadamente: `@blocknote/core` 280 kB, `@blocknote/react` 119 kB, `prosemirror-view` 99 kB, `@ariakit/react-components` 98 kB e `@tiptap/core` 87 kB). São estimativas por segmentos do source map, não medição de bytes transferidos por módulo nem prova de que todo código será requisitado em cada rota. O grafo contém também dependências de localização lazy e pacotes auxiliares. Não se atribui o tamanho integral apenas a BlockNote.

**Recomendação técnica:** manter o protótipo BlockNote e investigar importação seletiva e localização sob demanda antes da adoção, sem divisão artificial de chunks. O chunk lazy de ~1 MB bruto e ~317 kB gzip estimado é um custo material. A AN.7.1 mediu abertura do editor em preview local; os resultados e limitações estão na tabela de carregamento desta seção. Comparar com uma prova equivalente de Tiptap antes da decisão definitiva. Não há base para abandonar BlockNote somente pelo tamanho, nem para adotá-lo sem aprovação.

## Equivalência AN.7.3

O refinamento corrigiu as regras de lista do Tiptap para refletir o DOM real do ListKit, alinhou checklist, traduziu seu nome acessível para pt-BR, padronizou callouts e fez a toolbar acompanhar a seleção para expor linguagem e cópia de código. Blocos de código são texto literal; o idioma explícito e o conteúdo (inclusive vazio) foram cobertos nos round-trips entre bibliotecas. O idioma padrão `text` é canônico e pode ser omitido na serialização. A documentação completa de diferenças, capturas, build isolado e benchmark AN.7.3 está em [EDITOR_COMPARISON.md](EDITOR_COMPARISON.md). Não foram adicionados pacotes de destaque de sintaxe, pois a disponibilidade do registro npm não permitiu verificar/instalar o conjunto e comparar seu custo; destaque permanece indisponível em ambos.

No build isolado, Tiptap emitiu 1.212.289 B JS e chunk editor de 429.513 B; BlockNote emitiu 4.983.476 B JS e chunk de 1.027.391 B. A mediana medida em Chromium para primeira abertura limitada foi 1.449,5 ms e 2.725,3 ms, respectivamente. São medições locais das PoCs, não métricas do produto publicado. A recomendação comparativa favorece Tiptap pelo carregamento, condicionada à revisão visual e aprovação do proprietário. Nenhuma biblioteca foi adotada definitivamente e AN.8 não foi iniciada.

### Refinamento visual e placeholder — 14/12/2026

O Tiptap agora usa a extensão oficial `Placeholder` de `@tiptap/extensions` 3.35.2. O placeholder em pt-BR aparece apenas no bloco vazio selecionado, some durante a digitação e retorna quando o bloco volta a ficar vazio; é decoração visual, não integra o JSON serializado, e não bloqueia o menu `/`. A dependência já estava resolvida transitivamente e passou a constar diretamente no manifesto sem atualização de versão.

Tipografia computada dos editores é comparada pelo E2E nos dois viewports (H1/H2/H3 32/26/21 px desktop e 26/22/18 px mobile; parágrafo 16 px). Espaçamentos locais, listas, checklist, citações, callouts, divisores e código foram aproximados à apresentação compacta BlockNote. O foco Tiptap usa indicação inferior sutil em vez de contorno verde perimetral. A largura de leitura é 860 px nos dois protótipos. Capturas comparativas Chromium estão em `nexus-frontend/test-results/an73-{blocknote,tiptap}-{desktop,mobile}.png` (arquivos locais ignorados pelo Git).

Na verificação dos blocos de código, o documento sintético contém texto visível e linguagem TypeScript; um teste também cria um bloco vazio, verifica a linguagem/cópia e digita texto com indentação/quebras. Não foi reproduzida perda na renderização ou no adaptador. Permanecem sem destaque de sintaxe e sem validação em teclado virtual/dispositivo físico. Resultado e tabela de correções: [EDITOR_COMPARISON.md](EDITOR_COMPARISON.md).

Validação atual: ESLint, typechecks, Vitest 193/193, Playwright serial 46/46 (oito axe) e build passaram. A aprovação nesta rodada não remove a pendência histórica de intermitência do FocusRuntime. O build ainda emite aviso para chunk acima de 500 kB por causa do custo BlockNote; a decisão definitiva da biblioteca segue com o proprietário.

### Licença

Os pacotes principais BlockNote instalados declaram MPL-2.0; nenhum pacote XL comercial/GPL foi adicionado. A MPL é copyleft por arquivo: alterações em arquivos MPL distribuídos devem seguir os avisos e disponibilização previstos pela licença; módulos independentes não se tornam automaticamente MPL apenas por interoperarem. A distribuição de arquivos JavaScript/CSS e a eventual modificação direta de arquivos cobertos precisam de revisão de avisos e do método de distribuição. A árvore transitiva deve ser reavaliada no release, e isto não constitui conclusão jurídica nem declaração de conformidade. Fontes primárias: [FAQ oficial da Mozilla sobre MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/FAQ/), [texto oficial MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/) e [README oficial do BlockNote](https://github.com/TypeCellOS/BlockNote/blob/main/README.md?plain=1).

### Limites da evidência visual

As novas capturas são de implementação real no Chromium, com viewports emulados e conteúdo sintético; não são imagens geradas. Elas verificam a apresentação após as correções e permitem comparação com as capturas `an7-*` da AN.7, mas não validam Safari/iOS, Android físico, teclado virtual real, zoom físico ou leitores de tela. Os arquivos em `test-results` são artefatos locais ignorados pelo Git e não são parte da documentação versionada.

O formato NEXUS preserva a propriedade `language` dos blocos de código e a ação contextual de copiar código está disponível na toolbar do bloco selecionado. O protótipo não mostra um rótulo destacado da linguagem nem faz syntax highlighting; isso exigiria uma escolha de UX e revisão do custo de dependências antes de habilitar. O conteúdo do código continua texto literal e não é executado.

## AN.7.3.B — adoção aprovada e implementação consolidada

**Decisão:** o proprietário aprovou oficialmente o Tiptap como editor definitivo da feature Notes. A comparação tecnológica está encerrada. A UI apresenta apenas “Experimentar editor”; `/notes/prototype-tiptap` e o antigo código exclusivo BlockNote foram removidos. A rota `/notes/prototype` continua uma demonstração sintética, volátil e claramente marcada, sem salvamento no servidor ou em `nexus_notes`. Notas legadas permanecem somente leitura. AN.8 não foi iniciada.

**Dependências:** mantidos `@tiptap/*` 3.35.2, `@floating-ui/dom` 1.8.0 (MIT) para menus adaptativos, `@tiptap/extension-code-block-lowlight` 3.35.2 (MIT), `lowlight` 3.3.0 (MIT) e `highlight.js` 11.12.0 (BSD-3-Clause). BlockNote 0.57.1 e pacotes exclusivos foram removidos do `package.json`/lockfile; `npm ls` não encontrou versões residuais. As gramáticas de Java, JavaScript, TypeScript, Python, HTML, CSS, SQL e JSON são chunks dinâmicos, carregados quando há blocos na respectiva linguagem; texto simples não carrega gramática. Nenhuma licença ou extensão comercial foi adicionada. A verificação de metadados não substitui auditoria jurídica ou inventário completo de avisos transitivos.

Fontes oficiais consultadas: [Tiptap CodeBlockLowlight](https://tiptap.dev/docs/editor/extensions/nodes/code-block-lowlight), que documenta a dependência `lowlight`, a seleção controlada de linguagens e indentação por Tab; [pacote `@tiptap/extension-code-block-lowlight`](https://www.npmjs.com/package/@tiptap/extension-code-block-lowlight); [lowlight](https://github.com/wooorm/lowlight); [Floating UI](https://floating-ui.com/docs/computePosition). As versões e licenças instaladas também foram conferidas nos metadados locais dos pacotes.

**Menus e edição:** menus de comando e link usam Floating UI com referência ao cursor/acionador, `autoUpdate`, `flip`, `shift` e limites de tamanho; são portados para a camada global para escapar de `overflow` ancestral, fecham com Escape/clique externo e preservam a seleção. Em mobile, inserção e ferramentas secundárias usam BottomSheet. Há toolbar desktop agrupada, toolbar mobile compacta e bubble toolbar na seleção de texto. O bloco de código exibe linguagem, copia com feedback anunciado e mantém indentação, texto literal e rolagem interna; gramáticas são carregadas sob demanda por idioma efetivamente presente. Não há execução de código.

**Build desta execução:** 1.372.284 bytes JS emitidos (gzip estimado 424.858 B); chunk máximo `NotesTiptapEditor` 549.587 B (gzip 165.372 B); JavaScript principal 359.610 B (gzip 111.210 B); CSS total 74.241 B (gzip 13.836 B), com CSS do editor de 13.043 B (2.752 B gzip). O Vite mantém aviso para chunk >500 kB; não foi alterado o limite e não foi feita divisão artificial. Gramáticas adicionais emitidas em chunks separados: Java 2.723 B, JavaScript 6.318 B, TypeScript 7.575 B, Python 3.319 B, XML/HTML 1.869 B, CSS 12.034 B, SQL 5.561 B e JSON 586 B. Esses tamanhos são build emitido e gzip calculado localmente, não tráfego medido do navegador. A remoção e carregamento lazy reduzem o conjunto legado de comparação; builds históricos isolados não são diretamente comparáveis ao bundle combinado atual.

**Validação:** ESLint, typechecks da aplicação, Node/Vite e E2E passaram. Vitest: **187/187 em 39 arquivos**, linhas 88,58%, statements 86,10%, branches 80,48%, funções 84,77%. Playwright serial: **45/45 em 5 min 42 s**, sem retries; os oito cenários axe passaram. A transferência concorrente do FocusRuntime passou nesta execução, mas sua instabilidade histórica permanece aberta. Avisos observados: `NO_COLOR` ignorado por coexistir com `FORCE_COLOR`, mensagens de preload em testes, aviso Motion de reduced motion e `EBUSY` do watcher ao encerrar; nenhum cenário terminou reprovado. A verificação geométrica do BottomSheet aceita até 1 CSS px para arredondamento subpixel do Chromium.

**Build e carregamento medido:** build de produção emitiu 1.372.284 B JS (gzip estimado local: 424.858 B), chunk `NotesTiptapEditor` 549.587 B (gzip 165.372 B), chunk principal 359.610 B e 74.241 B CSS (gzip estimado 13.836 B). O aviso Vite de chunk acima de 500 kB continua. No preview local de produção, Chromium 1366×768, APIs simuladas e cinco sessões frias independentes: sem limitação, JS transferido mediano 170.005 B, CSS 3.052 B, quatro requisições e interatividade mediana 854 ms (487–870); com CPU 4×, RTT 100 ms e 1,6 Mbps, os mesmos bytes e requisições, interatividade 1.644 ms (1.550–1.683). A definição de interatividade foi editor ProseMirror visível; tempo para realce de TypeScript foi medido separadamente: 861 ms e 1.874 ms medianos. Na reabertura no mesmo contexto SPA já carregado, medianas 47 ms e 92 ms, sem novas transferências. Isso mede custo/abertura desta rota nesta máquina e build, com API simulada; não é medição de produção, LCP, INP ou memória total.

**Capturas reais:** imagens Chromium sintéticas ignoradas pelo Git estão em `nexus-frontend/test-results/`: `an73b-tiptap-desktop.png`, `an73b-tiptap-contextual-toolbar.png`, `an73b-tiptap-link-popover.png`, `an73b-tiptap-command-menu.png`, `an73b-tiptap-command-menu-viewport-edge.png`, `an73b-tiptap-code.png`, `an73b-tiptap-focus-mode.png`, `an73b-tiptap-mobile.png`, `an73b-tiptap-mobile-insert-sheet.png`, `an73b-tiptap-mobile-placeholder.png` e `an73b-tiptap-mobile-code.png`.

**Limites:** a decisão tecnológica aprovada não significa aprovação visual final do proprietário nem prontidão do módulo para persistência. A demonstração não chama a API, não faz autosave/importação e não escreve notas reais. Emulação Chromium não substitui teclado virtual/dispositivos físicos, leitores de tela reais ou validação jurídica. O chunk do editor excede 500 kB e permanece como custo a acompanhar. A AN.8 não foi iniciada.

## Auditoria visual complementar — 15/12/2026

| Problema | Causa comprovada | Correção | Evidência visual / regressão | Estado |
|---|---|---|---|---|
| Cursor começava na linha abaixo do placeholder | Regras concorrentes faziam o pseudo-elemento deixar o fluxo em altura zero e depois convertiam-no em bloco de altura própria; o `<br>` de linha vazia do ProseMirror ficava depois desse bloco. | Mantido o padrão de pseudo-elemento flutuante de altura zero; reservadas duas linhas para o texto longo do parágrafo em viewport estreita. | `test-results/an73b-empty-paragraph-placeholder-mobile.png`; E2E mede o retângulo do trailing break contra a primeira linha, altura reservada e ausência de sobreposição. | Corrigido e verificado no Chromium. |
| Placeholder não era contextual em listas e código | O callback inferia os pais por ID/renderização e o NodeView próprio do código não recebia a decoração da extensão genérica. | A hierarquia é lida pela posição do nó no documento; o NodeView de código recebe atributos visuais apenas na view quando vazio. Títulos, listas, checklist, citação, callout e código recebem textos próprios. | `an73b-empty-{heading,bullets,numbered,checklist,quote,code,callout}.png`; E2E verifica o contexto e a geometria dos tipos, e digitação/apagar no parágrafo. | Corrigido; o placeholder não integra o adaptador nem a serialização NEXUS. |
| Pastas/Tags não ocupavam a área útil no desktop e tinham margem mobile | A tela desktop herdava `min-height: 560px`, `rounded-2xl` e borda completa; no mobile havia padding horizontal próprio. | Wrapper desktop usa a altura do shell (`h-full min-h-0`), sem raio externo e com divisões internas; mobile ocupa a largura útil. | `an73b-folders-{desktop,mobile}.png`, `an73b-tags-{desktop,mobile}.png` e `an73b-all-{desktop,mobile}.png`; teste compara geometrias com `#dashboard-main` para Todas, Recentes, Favoritas, Fixadas, Pastas, Tags, Arquivadas e Lixeira em ambos os breakpoints. | Corrigido em Pastas e Tags; as outras seções usam o shell compartilhado já dimensionado. O Dashboard não foi alterado. |
| Ações de criação indisponíveis pareciam primárias | Botões desabilitados de pasta/tag mantinham o fundo verde de ação primária. | Aparência neutra, estado `disabled` e explicação acessível por `aria-describedby`. | Capturas desktop de Pastas/Tags; E2E valida desabilitação, descrição e cor computada não primária. | Corrigido. |
| Geometria do BottomSheet mobile falhava na medição | O teste lia o bounding box durante a animação de entrada e capturava o deslocamento transitório de cerca de 21 px. | O teste aguarda a condição geométrica final do diálogo e ainda exige que permaneça dentro da viewport; sem mudança de animação, timeout global ou retry. | E2E “demonstra o Tiptap em mobile…” e `an72-tiptap-mobile-menu.png`. | Corrigido no sincronismo do teste; o componente compartilhado não precisou de mudança. |

As capturas foram produzidas no Chromium com conteúdo sintético e estão em
`nexus-frontend/test-results/` (ignoradas pelo Git). A inspeção confirmou o
full bleed de Pastas/Tags e os textos contextuais dos blocos vazios; o
placeholder mobile quebra em duas linhas sem sobrepor o bloco seguinte. O
cursor é medido pelo trailing break do ProseMirror, como proxy geométrico da
linha do caret; isso não substitui a validação manual em dispositivos físicos.
O teste mantém prova de que o texto do placeholder não é serializado.

**Verificação desta rodada:** ESLint e typechecks passaram; Vitest 187/187,
88,58% linhas, 86,10% statements, 80,48% branches e 84,77% funções. Playwright
serial Chromium: 47/47 em 5,6 min, sem retries; os oito cenários axe passaram.
Build: 1.373.217 B JS e 74.366 B CSS; chunk máximo do editor 550.231 B (gzip
indicado pelo build: 167,61 kB). Contra a baseline da etapa, JavaScript total
cresceu 933 B, chunk do editor 644 B e CSS total 125 B; permanece o aviso Vite
acima de 500 kB.
Nenhuma dependência foi adicionada. Avisos desta rodada: preload do Vite,
`NO_COLOR` junto de `FORCE_COLOR` e Motion com Reduced Motion; nenhum teste da
execução final falhou. A inspeção ampliada das rotas foi feita por navegação
SPA para preservar a sessão em memória; recarregamentos integrais repetidos no
ensaio inicial deixavam a autenticação em “Preparando seu espaço” e expiravam
o teste, sem indicar falha do layout. A instabilidade histórica do FocusRuntime segue
registrada, apesar do teste de transferência passar nesta execução.

A aprovação visual continua pendente do proprietário. A suíte usa APIs
simuladas e não valida teclados virtuais reais, dispositivos físicos, zoom do
sistema ou leitores de tela físicos. AN.8 não foi iniciada.
