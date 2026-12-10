# E2E do NEXUS

Os testes usam Chromium real com Playwright e iniciam somente o servidor Vite do frontend. Todas as chamadas HTTP para `/api/v1/**` são interceptadas por `helpers.ts` e recebem respostas simuladas. Nenhum cenário E2E se conecta ao backend ou a qualquer banco, incluindo `nexus_db` e `nexus_test_db`.

Instale o navegador uma vez com `npx playwright install chromium`. Execute a suíte com `npm run test:e2e`; abra o relatório mais recente com `npm run test:e2e:report`.

Os testes usam contexto de navegador novo por caso. Credenciais de login e tokens de resposta são gerados em memória durante a execução, sem valores persistidos em arquivos. Capturas e traces são mantidos automaticamente para falhas em `test-results/`; o relatório HTML fica em `playwright-report/`.

Sem `PLAYWRIGHT_BASE_URL`, `npm run test:e2e` inicia o Vite como processo filho direto e o encerra ao final da suíte, incluindo no Windows. Isso evita que o encerramento do `webServer` gerenciado pelo Playwright deixe o runner aguardando um processo Vite remanescente. Para reutilizar um servidor já iniciado, defina `PLAYWRIGHT_BASE_URL`; nesse caso o script não inicia nem encerra o servidor externo.
