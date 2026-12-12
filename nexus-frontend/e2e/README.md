# E2E do NEXUS

Este guia resume a suíte Playwright; a estratégia central, categorias, cobertura
e limitações estão em [docs/TESTING.md](../../docs/TESTING.md).

## Execução

Dentro de `nexus-frontend`, instale Chromium quando necessário e execute:

```powershell
npx playwright install chromium
npm run test:e2e
npm run test:e2e -- e2e/auth.spec.ts
npm run test:e2e -- --grep "axe: Login"
npm run test:e2e -- --headed
npm run test:e2e:report
npx playwright show-trace "CAMINHO_DO_TRACE.zip"
```

O script `test:e2e` encaminha argumentos ao Playwright. Sem
`PLAYWRIGHT_BASE_URL`, inicia Vite em `127.0.0.1:4173` e encerra o processo ao
fim; com uma URL definida, usa o servidor externo e não o inicia nem encerra.
O Vite é o único servidor real necessário para essa suíte frontend.

## Isolamento e o que é testado

Cada caso usa contexto de navegador novo. `helpers.ts` intercepta todas as
chamadas `/api/v1/**`; usuário, senha e tokens são sintéticos, gerados em memória
e não gravados em arquivos. Os testes exercitam Chromium e a aplicação frontend
com respostas de API simuladas. **Não acessam Spring Boot, `nexus_db` nem
`nexus_test_db` e não constituem integração full-stack.** Testes de persistência
backend ficam separados em `nexus-backend` e usam exclusivamente
`nexus_test_db`.

A configuração padrão é Chromium desktop, viewport 1366×768. Cenários cobrem
320×568, 360×800/844, 390×844, 568×320 e 768×1024. Fluxos mobile selecionados
usam `isMobile`, toque emulado e DPR 1; um fluxo ativa
`prefers-reduced-motion: reduce`. Isso não equivale a aparelhos ou teclados
virtuais reais.

Seis testes `@axe-core/playwright` examinam 14 estados com regras WCAG A/AA,
incluindo WCAG 2.2 AA. Na etapa 8.7, nenhuma regra foi desativada e não houve
violações axe nos estados executados. Isso não comprova conformidade integral:
leitores de tela e validação física permanecem pendentes. Consulte
[ACCESSIBILITY_BASELINE.md](../../docs/ACCESSIBILITY_BASELINE.md).

## Artefatos

O reporter de lista vai ao terminal; o HTML fica em `playwright-report/`. Em
falhas, `test-results/` retém screenshots, traces e vídeos conforme
`playwright.config.ts` (`only-on-failure` / `retain-on-failure`). Exemplos de
diagnóstico:

```powershell
npx playwright show-trace "CAMINHO_DO_TRACE.zip"
```

`playwright-report/` e `test-results/` são artefatos locais ignorados pelo Git.
Um teste selecionado com `--grep` não substitui a execução completa antes de
uma validação apropriada ao escopo.
