import { configDefaults, defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(viteConfig, defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: [...configDefaults.exclude, 'e2e/**'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: [
        'src/features/{tasks,habits,agenda,notes,projects}/stores/**/*.ts',
        'src/features/{tasks,habits,agenda,notes,projects}/schemas/**/*.ts',
        'src/features/{tasks,habits,agenda,notes,projects}/components/**/*.{ts,tsx}',
        'src/features/{habits,projects}/utils/**/*.ts',
        'src/features/focus/**/*.ts',
        'src/features/projects/constants/**/*.ts',
        'src/features/auth/services/{api,authService}.ts',
        'src/features/dashboard/stores/{dashboardCommandStore,dashboardPreferencesStore}.ts',
        'src/features/dashboard/schemas/dashboardSchemas.ts',
        'src/features/dashboard/components/{AgendaCard,DashboardPreferencesModal,FocusCard,GlobalSearch,HabitsCard,ProjectsCard,TasksCard,TaskSummaryCard,RecentNotesCard}.tsx',
        'src/features/dashboard/layouts/{DashboardLayout,MobileLayout}.tsx',
        'src/features/dashboard/search/**/*.ts',
        'src/features/dashboard/data/{contracts,dashboardDataSource,localDashboardDataSource}.ts',
        'src/features/dashboard/utils/**/*.ts',
        'src/shared/components/**/*.{ts,tsx}',
        'src/shared/data/**/*.ts',
        'src/shared/hooks/**/*.{ts,tsx}',
        'src/shared/persistence/**/*.ts',
        'src/shared/schemas/**/*.ts',
      ],
    },
  },
}))
