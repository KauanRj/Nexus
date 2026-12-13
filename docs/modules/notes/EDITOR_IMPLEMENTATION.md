# Implementação do editor por blocos — AN.7

**Estado:** protótipo interativo integrado à página `/notes/prototype`; não é persistido e não substitui a visualização somente leitura das notas legadas. A adoção em produção e a integração remota seguem pendentes para AN.8.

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
