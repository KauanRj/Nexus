import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import {
  createValidatedPersistStorage,
  getPersistenceRecoveryKey,
  getPersistenceVersionKey,
  readPersistenceRecovery,
} from './validatedPersistStorage'
import { createCollectionMigrationPlan } from './persistenceMigrations'

const storageKey = 'nexus_test_collection'
const recordSchema = z.object({ id: z.uuid(), title: z.string() })
const legacyRecordSchema = z.object({ id: z.string().min(1), title: z.string() })
type RecordItem = z.infer<typeof recordSchema>
type PersistedData = { items: RecordItem[]; transient?: string }
const validRecord: RecordItem = {
  id: 'd9428888-122b-4c7a-9c7e-9e8b6e5b4a11',
  title: 'Válido',
}

function createAdapter(writeFormat: 'array' | 'zustand' = 'array') {
  return createValidatedPersistStorage<PersistedData, RecordItem>(storageKey, {
    schema: recordSchema,
    legacySchema: legacyRecordSchema,
    writeFormat,
    migrationPlan: createCollectionMigrationPlan('items'),
  })
}

describe('validatedPersistStorage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('hidrata o formato antigo de array e mantém esse formato ao persistir', async () => {
    localStorage.setItem(storageKey, JSON.stringify([validRecord]))
    const adapter = createAdapter('array')

    expect(adapter.storage.getItem(storageKey)).toEqual({ state: { items: [validRecord] }, version: 1 })
    adapter.storage.setItem(storageKey, { state: { items: [validRecord], transient: 'não salvar' }, version: 1 })

    expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual([validRecord])
    expect(localStorage.getItem(getPersistenceVersionKey(storageKey))).toBe('1')
    expect(readPersistenceRecovery(storageKey)?.[0]).toMatchObject({ reason: 'migration', rawValue: JSON.stringify([validRecord]) })
    expect(await adapter.storage.getItem(storageKey)).toEqual({ state: { items: [validRecord] }, version: 1 })
    expect(readPersistenceRecovery(storageKey)).toHaveLength(1)
  })

  it('hidrata envelopes Zustand e grava somente o campo persistido', () => {
    localStorage.setItem(storageKey, JSON.stringify({ state: { items: [validRecord], transient: 'antigo' }, version: 0 }))
    const adapter = createAdapter('zustand')

    expect(adapter.storage.getItem(storageKey)).toEqual({ state: { items: [validRecord] }, version: 1 })
    adapter.storage.setItem(storageKey, { state: { items: [validRecord], transient: 'não salvar' }, version: 1 })

    expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual({ state: { items: [validRecord] }, version: 1 })
  })

  it('aceita o estado parcial direto legado sem exigir uma migração de versão', () => {
    localStorage.setItem(storageKey, JSON.stringify({ items: [validRecord] }))

    expect(createAdapter().storage.getItem(storageKey)).toEqual({ state: { items: [validRecord] }, version: 1 })
  })

  it('bloqueia coleções fora dos limites declarados e arquiva a origem', () => {
    const original = JSON.stringify([])
    localStorage.setItem(storageKey, original)
    const adapter = createValidatedPersistStorage<PersistedData, RecordItem>(storageKey, {
      schema: recordSchema,
      writeFormat: 'zustand',
      minimumRecords: 1,
      maximumRecords: 1,
      migrationPlan: createCollectionMigrationPlan('items'),
    })

    expect(adapter.storage.getItem(storageKey)).toBeNull()
    expect(adapter.getStatus()).toMatchObject({ writeBlocked: true, reason: 'incompatible-format' })
    expect(readPersistenceRecovery(storageKey)?.[0]?.rawValue).toBe(original)
    adapter.storage.setItem(storageKey, { state: { items: [validRecord] }, version: 1 })
    expect(localStorage.getItem(storageKey)).toBe(original)
  })

  it('migra envelopes Zustand da versão 0 sem sobrescrever a origem na hidratação', async () => {
    const original = JSON.stringify({ state: { items: [validRecord], transient: 'antigo' }, version: 0 })
    localStorage.setItem(storageKey, original)
    const adapter = createAdapter('zustand')

    expect(await adapter.storage.getItem(storageKey)).toEqual({ state: { items: [validRecord] }, version: 1 })
    expect(localStorage.getItem(storageKey)).toBe(original)
    expect(readPersistenceRecovery(storageKey)?.[0]).toMatchObject({ sourceVersion: 0, reason: 'migration', rawValue: original })

    adapter.storage.setItem(storageKey, { state: { items: [validRecord] }, version: 1 })
    expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual({ state: { items: [validRecord] }, version: 1 })
  })

  it('mantém válidos de coleções mistas e arquiva os rejeitados antes de permitir sobrescrita', async () => {
    const legacy = { id: 'registro-antigo', title: 'Legado sem UUID' }
    const invalid = { id: 'id quebrado', title: 3 }
    const source = [validRecord, legacy, invalid]
    const raw = JSON.stringify(source)
    localStorage.setItem(storageKey, raw)
    const adapter = createAdapter()

    const hydrated = await adapter.storage.getItem(storageKey)
    expect(hydrated?.state.items).toEqual([validRecord, legacy])
    expect(localStorage.getItem(storageKey)).toBe(raw)

    const recovery = readPersistenceRecovery(storageKey)
    expect(recovery).toHaveLength(1)
    expect(recovery?.[0]).toMatchObject({
      sourceKey: storageKey,
      reason: 'migration',
      rawValue: raw,
      rejected: [{ index: 2, value: invalid }],
    })

    const hydratedItems = hydrated?.state.items
    if (!hydratedItems) throw new Error('A hidratação não retornou os itens válidos esperados.')
    adapter.storage.setItem(storageKey, { state: { items: hydratedItems }, version: 1 })
    expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual([validRecord, legacy])
    expect(readPersistenceRecovery(storageKey)?.[0].rawValue).toBe(raw)
  })

  it('não duplica snapshots quando a mesma coleção inválida é hidratada de novo', async () => {
    localStorage.setItem(storageKey, JSON.stringify([{ id: 'bad', title: 5 }]))
    const adapter = createAdapter()

    await adapter.storage.getItem(storageKey)
    await adapter.storage.getItem(storageKey)

    expect(readPersistenceRecovery(storageKey)).toHaveLength(1)
  })

  it.each([
    ['JSON corrompido', '{json inválido', 'invalid-json'],
    ['versão futura', JSON.stringify({ state: { items: [validRecord] }, version: 99 }), 'future-version'],
    ['envelope incompleto', JSON.stringify({ state: { other: [] }, version: 0 }), 'incompatible-format'],
  ])('conserva a origem incompatível (%s) e bloqueia gravações automáticas', (_label, raw, reason) => {
    localStorage.setItem(storageKey, raw)
    const adapter = createAdapter()

    expect(adapter.storage.getItem(storageKey)).toBeNull()
    adapter.storage.setItem(storageKey, { state: { items: [validRecord] }, version: 1 })

    expect(localStorage.getItem(storageKey)).toBe(raw)
    expect(adapter.getStatus()).toMatchObject({ writeBlocked: true, reason })
    expect(readPersistenceRecovery(storageKey)?.[0]).toMatchObject({ reason, rawValue: raw })
  })

  it('arquiva itens rejeitados de uma coleção já versionada antes de salvá-la normalizada', async () => {
    const invalid = { id: 'inválido', title: 4 }
    const raw = JSON.stringify({ state: { items: [validRecord, invalid] }, version: 1 })
    localStorage.setItem(storageKey, raw)
    const adapter = createAdapter('zustand')

    expect((await adapter.storage.getItem(storageKey))?.state.items).toEqual([validRecord])
    expect(readPersistenceRecovery(storageKey)?.[0]).toMatchObject({
      reason: 'invalid-records',
      sourceVersion: 1,
      rawValue: raw,
      rejected: [{ index: 1, value: invalid }],
    })
    expect(localStorage.getItem(storageKey)).toBe(raw)
  })

  it('bloqueia versão futura registrada no marcador de arrays', async () => {
    const raw = JSON.stringify([validRecord])
    localStorage.setItem(storageKey, raw)
    localStorage.setItem(getPersistenceVersionKey(storageKey), '9')
    const adapter = createAdapter()

    expect(await adapter.storage.getItem(storageKey)).toBeNull()
    adapter.storage.setItem(storageKey, { state: { items: [] }, version: 1 })

    expect(localStorage.getItem(storageKey)).toBe(raw)
    expect(adapter.getStatus()).toMatchObject({ writeBlocked: true, reason: 'future-version' })
    expect(readPersistenceRecovery(storageKey)?.[0]).toMatchObject({ sourceVersion: 9, reason: 'future-version' })
  })

  it('arquiva a origem e bloqueia gravação quando a migração registrada falha', async () => {
    const original = { state: { items: [validRecord] }, version: 0 }
    const raw = JSON.stringify(original)
    localStorage.setItem(storageKey, raw)
    const adapter = createValidatedPersistStorage<PersistedData, RecordItem>(storageKey, {
      schema: recordSchema,
      legacySchema: legacyRecordSchema,
      writeFormat: 'zustand',
      migrationPlan: {
        dataKey: 'items',
        currentVersion: 1,
        migrations: { 0: () => { throw new Error('migração indisponível') } },
      },
    })

    expect(await adapter.storage.getItem(storageKey)).toEqual({ state: { items: [validRecord] }, version: 1 })
    adapter.storage.setItem(storageKey, { state: { items: [] }, version: 1 })

    expect(localStorage.getItem(storageKey)).toBe(raw)
    expect(adapter.getStatus()).toMatchObject({ writeBlocked: true, reason: 'migration', lastError: 'migration-failed' })
    expect(readPersistenceRecovery(storageKey)?.[0]).toMatchObject({ reason: 'migration', rawValue: raw })
  })

  it('não sobrescreve a coleção mista se o arquivo de recuperação não puder ser escrito', async () => {
    const raw = JSON.stringify([validRecord, { id: 'broken', title: 4 }])
    localStorage.setItem(storageKey, raw)
    const originalSetItem = localStorage.setItem.bind(localStorage)
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === getPersistenceRecoveryKey(storageKey)) throw new Error('quota')
      originalSetItem(key, value)
    })
    const adapter = createAdapter()

    expect((await adapter.storage.getItem(storageKey))?.state.items).toEqual([validRecord])
    adapter.storage.setItem(storageKey, { state: { items: [validRecord] }, version: 1 })

    expect(localStorage.getItem(storageKey)).toBe(raw)
    expect(adapter.getStatus()).toMatchObject({ writeBlocked: true, lastError: 'recovery-failed' })
  })

  it('trata falha de leitura sem lançar nem sobrescrever uma origem desconhecida', () => {
    localStorage.setItem(storageKey, JSON.stringify([validRecord]))
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => { throw new Error('storage indisponível') })
    const adapter = createAdapter()

    expect(adapter.storage.getItem(storageKey)).toBeNull()
    adapter.storage.setItem(storageKey, { state: { items: [] }, version: 1 })
    vi.restoreAllMocks()

    expect(localStorage.getItem(storageKey)).toEqual(JSON.stringify([validRecord]))
    expect(adapter.getStatus()).toMatchObject({ writeBlocked: true, lastError: 'read-failed' })
  })

  it('trata falha de escrita sem derrubar o estado e permite novas tentativas', () => {
    const adapter = createAdapter()
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('quota') })

    expect(() => adapter.storage.setItem(storageKey, { state: { items: [validRecord] }, version: 1 })).not.toThrow()
    expect(adapter.getStatus()).toMatchObject({ writeBlocked: false, lastError: 'write-failed' })

    vi.restoreAllMocks()
    adapter.storage.setItem(storageKey, { state: { items: [validRecord] }, version: 1 })
    expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual([validRecord])
    expect(adapter.getStatus().lastError).toBeUndefined()
  })

  it('preserva coleção e marcador anteriores se a escrita do marcador falhar', () => {
    const originalCollection = JSON.stringify([{ ...validRecord, title: 'Versão anterior' }])
    localStorage.setItem(storageKey, originalCollection)
    localStorage.setItem(getPersistenceVersionKey(storageKey), '0')
    const originalSetItem = localStorage.setItem.bind(localStorage)
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === getPersistenceVersionKey(storageKey)) throw new DOMException('quota', 'QuotaExceededError')
      originalSetItem(key, value)
    })
    const adapter = createAdapter('array')

    adapter.storage.setItem(storageKey, { state: { items: [validRecord] }, version: 1 })

    expect(localStorage.getItem(storageKey)).toBe(originalCollection)
    expect(localStorage.getItem(getPersistenceVersionKey(storageKey))).toBe('0')
    expect(adapter.getStatus()).toMatchObject({ lastError: 'write-failed', writeBlocked: true })
    expect(readPersistenceRecovery(storageKey)).toContainEqual(expect.objectContaining({
      reason: 'write-failed',
      rawValue: originalCollection,
    }))
  })

  it('reconhece payload atual com marcador legado e migra sem alterar IDs ou campos', async () => {
    const source = [{ ...validRecord, title: 'Payload já atual' }]
    const raw = JSON.stringify(source)
    localStorage.setItem(storageKey, raw)
    localStorage.setItem(getPersistenceVersionKey(storageKey), '0')
    const adapter = createAdapter('array')

    const hydrated = await adapter.storage.getItem(storageKey)

    expect(hydrated?.state.items).toEqual(source)
    expect(localStorage.getItem(storageKey)).toBe(raw)
    expect(readPersistenceRecovery(storageKey)?.[0]).toMatchObject({ sourceVersion: 0, rawValue: raw })
  })

  it('não lança quando o armazenamento bloqueia a remoção', () => {
    const adapter = createAdapter()
    vi.spyOn(localStorage, 'removeItem').mockImplementation(() => { throw new Error('storage indisponível') })

    expect(() => adapter.storage.removeItem(storageKey)).not.toThrow()
    expect(adapter.getStatus().lastError).toBe('write-failed')
  })
})
