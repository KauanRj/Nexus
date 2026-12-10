import { z } from 'zod'

export * from '../../tasks/schemas/taskSchemas'
export * from '../../habits/schemas/habitSchemas'
export * from '../../agenda/schemas/agendaSchemas'
export * from '../../notes/schemas/noteSchemas'
export * from '../../projects/schemas/projectSchemas'

export const DASHBOARD_WIDGET_IDS = [
  'taskSummary',
  'habits',
  'focus',
  'agenda',
  'tasks',
  'notes',
  'projects',
] as const

export const dashboardWidgetIdSchema = z.enum(DASHBOARD_WIDGET_IDS)

export const dashboardWidgetPreferenceSchema = z.object({
  id: dashboardWidgetIdSchema,
  visible: z.boolean(),
})

export const dashboardPreferencesSchema = z.object({
  widgets: z.array(dashboardWidgetPreferenceSchema),
})

export const legacyDashboardPreferencesSchema = dashboardPreferencesSchema

export type DashboardWidgetId = z.infer<typeof dashboardWidgetIdSchema>
export type DashboardWidgetPreference = z.infer<typeof dashboardWidgetPreferenceSchema>
export type DashboardPreferences = z.infer<typeof dashboardPreferencesSchema>
