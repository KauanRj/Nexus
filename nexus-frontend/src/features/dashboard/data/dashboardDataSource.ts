import type { DashboardDataSource } from './contracts'
import { localDashboardDataSource } from './localDashboardDataSource'

/** Composition point for the active data provider. */
export const dashboardDataSource: DashboardDataSource = localDashboardDataSource
