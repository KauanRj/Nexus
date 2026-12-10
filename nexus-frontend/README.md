# React + TypeScript + Vite

## Contratos e camada de dados do Dashboard

Os contratos assíncronos de tarefas, hábitos, agenda, anotações e projetos ficam em `src/features/dashboard/data/contracts.ts`. Seus modelos e entradas reutilizam os tipos inferidos dos schemas Zod em `schemas/dashboardSchemas.ts`. Preferências de interface continuam no `dashboardPreferencesStore` e não fazem parte dos repositórios de domínio.

No modo local, `localDashboardDataSource.ts` delega as operações aos stores Zustand existentes. Eles permanecem como única fonte de estado; a persistência validada, as chaves do `localStorage`, migrações, IDs legados e recuperação continuam sob responsabilidade da infraestrutura atual. O adaptador não cria cache adicional.

### Persistência, versões e falhas

`validatedPersistStorage.ts` aceita arrays legados, estado parcial e envelopes Zustand; valida coleções com os schemas Zod e mantém somente registros aceitos. Registros rejeitados e origens migradas são arquivados em `nexus_recovery_<chave>`. As coleções gravadas como array usam o marcador `nexus_version_<chave>`; as demais guardam a versão no envelope. A migração sequencial atual de 0 para 1 normaliza o contêiner sem regenerar IDs nem datas. Versões futuras, dados incompatíveis e falhas de recuperação bloqueiam gravações automáticas para preservar a origem.

Para coleções com marcador lateral, a gravação guarda os valores atuais e tenta restaurá-los se a atualização do marcador falhar. O adaptador local consulta o status de persistência após a ação Zustand; se a gravação falhar ou estiver bloqueada, restaura a coleção em memória e retorna `DataResult` com `unavailable`. Assim, comandos da interface não confirmam sucesso nem fecham seus formulários com uma alteração que não pôde ser salva. Se a gravação de recuperação falhar, a origem permanece intacta e novas gravações ficam bloqueadas.

Para integrar a API futuramente, implemente outro `DashboardDataSource` que cumpra os mesmos contratos, valide as respostas HTTP com os schemas Zod e converta erros do servidor para `DataResult`. A troca deve acontecer no ponto de composição `data/dashboardDataSource.ts`, mantendo os componentes dependentes dos contratos e sem manter simultaneamente Zustand e uma segunda coleção de domínio. Os endpoints ainda não disponíveis não são chamados. A adoção de TanStack Query permanece para uma etapa posterior.

## Testes automatizados

Execute os comandos a partir de `nexus-frontend`:

```powershell
npm test                  # Testes unitários dos stores, utilitários e componentes React (Vitest).
npm run test:coverage     # A mesma suíte com relatório de cobertura em coverage/.
npm run test:e2e:typecheck # Typecheck isolado dos testes Playwright.
npm run test:e2e          # E2E em Chromium; por padrão inicia um servidor Vite isolado.
npm run test:e2e:report   # Abre o relatório HTML mais recente do Playwright.
npm run build             # TypeScript e build de produção do frontend.
npm run lint              # ESLint no frontend.
```

Os testes Vitest usam jsdom e armazenamento em memória isolado. O Playwright cobre login e logout simulados, fluxos dos widgets, busca, Pomodoro, personalização e regressões mobile. Os endpoints `/api/v1/**` são interceptados; a suíte E2E não acessa o backend nem qualquer banco de dados. Capturas e traces de falha ficam em `test-results/`; relatórios HTML em `playwright-report/`.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
