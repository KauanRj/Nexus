import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  createCollectionMigrationPlan,
  runSequentialMigrations,
  type PersistenceMigrationPlan,
} from './persistenceMigrations'

const itemSchema = z.object({ id: z.string(), createdAt: z.string() })

describe('persistenceMigrations', () => {
  it('executa migrações sequenciais e valida o resultado após cada etapa', () => {
    const calls: number[] = []
    const validations: unknown[] = []
    const plan: PersistenceMigrationPlan = {
      dataKey: 'items',
      currentVersion: 2,
      migrations: {
        0: (state) => {
          calls.push(0)
          return state
        },
        1: (state) => {
          calls.push(1)
          return state
        },
      },
    }
    const state = { items: [{ id: 'id-antigo', createdAt: '2025-01-01T00:00:00.000Z' }] }

    const result = runSequentialMigrations(state, 0, plan, (candidate) => {
      validations.push(candidate)
      if (typeof candidate !== 'object' || candidate === null || !('items' in candidate)) {
        return { success: false, error: new Error('estado inválido') }
      }
      const parsed = z.object({ items: z.array(itemSchema) }).safeParse(candidate)
      return parsed.success
        ? { success: true, data: parsed.data }
        : { success: false, error: parsed.error }
    })

    expect(result).toMatchObject({ success: true, version: 2, data: state })
    expect(calls).toEqual([0, 1])
    expect(validations).toHaveLength(2)
  })

  it('interrompe a cadeia quando a validação de uma etapa falha', () => {
    const plan: PersistenceMigrationPlan = {
      dataKey: 'items',
      currentVersion: 2,
      migrations: {
        0: () => ({ items: [{ id: 4, createdAt: '2025-01-01' }] }),
        1: (state) => state,
      },
    }

    const result = runSequentialMigrations({ items: [] }, 0, plan, (candidate) => {
      const parsed = z.object({ items: z.array(itemSchema) }).safeParse(candidate)
      return parsed.success
        ? { success: true, data: parsed.data }
        : { success: false, error: parsed.error }
    })

    expect(result).toMatchObject({ success: false, version: 0, error: 'validation-failed' })
  })

  it('interrompe quando uma migração falha e preserva a versão ainda não migrada', () => {
    const plan: PersistenceMigrationPlan = {
      dataKey: 'items',
      currentVersion: 1,
      migrations: { 0: () => { throw new Error('erro de migração') } },
    }
    const original = { items: [{ id: 'manter', createdAt: '2025-01-01' }] }

    expect(runSequentialMigrations(original, 0, plan, () => ({ success: true, data: original })))
      .toMatchObject({ success: false, version: 0, data: original, error: 'migration-failed' })
  })

  it('não tenta reduzir versões futuras nem aceita planos sem uma etapa sequencial', () => {
    const plan = createCollectionMigrationPlan('items')

    expect(runSequentialMigrations({ items: [] }, 2, plan, () => ({ success: true, data: { items: [] } })))
      .toMatchObject({ success: false, version: 2, error: 'future-version' })
    expect(runSequentialMigrations({ items: [] }, 1, { ...plan, currentVersion: 3 }, () => ({ success: true, data: { items: [] } })))
      .toMatchObject({ success: false, version: 1, error: 'missing-step' })
  })

  it('é determinística e preserva IDs e datas nos dados existentes', () => {
    const plan = createCollectionMigrationPlan('items')
    const original = {
      items: [{ id: 'registro-legado', createdAt: '2024-02-03T04:05:06.000Z' }],
      transient: true,
    }
    const validate = (candidate: unknown) => {
      if (typeof candidate !== 'object' || candidate === null || !('items' in candidate)) {
        return { success: false as const, error: new Error('estado inválido') }
      }
      const parsed = z.object({ items: z.array(itemSchema) }).safeParse(candidate)
      return parsed.success
        ? { success: true as const, data: parsed.data }
        : { success: false as const, error: parsed.error }
    }

    const first = runSequentialMigrations(original, 0, plan, validate)
    const repeated = runSequentialMigrations(original, 0, plan, validate)

    expect(first).toEqual(repeated)
    expect(first.data).toEqual({ items: original.items })
  })
})
