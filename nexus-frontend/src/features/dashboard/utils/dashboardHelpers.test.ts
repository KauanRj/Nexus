import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readLocalCollection, writeLocalCollection } from '../../../test/localCollectionStorage'
import { calculateBestStreak, calculateCurrentStreak, getDateString, getLastSevenDays, getTodayDate } from '../../habits/utils/habitDates'
import { normalizeSearchText } from './searchText'

describe('funções auxiliares do Dashboard', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('lê e grava coleções e retorna fallback para JSON inválido ou não-array', () => {
    const fallback = [{ id: 'fallback' }]
    expect(readLocalCollection('missing', fallback)).toBe(fallback)

    localStorage.setItem('bad-json', '{')
    localStorage.setItem('wrong-shape', JSON.stringify({ items: [] }))
    expect(readLocalCollection('bad-json', fallback)).toBe(fallback)
    expect(readLocalCollection('wrong-shape', fallback)).toBe(fallback)

    writeLocalCollection('saved-items', [{ id: 'saved' }])
    expect(readLocalCollection('saved-items', [])).toEqual([{ id: 'saved' }])
  })

  it('mantém a operação utilizável quando o armazenamento lança erro', () => {
    const getItem = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('storage indisponível')
    })
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('storage indisponível')
    })

    expect(readLocalCollection('unavailable', [])).toEqual([])
    expect(() => writeLocalCollection('unavailable', [{ id: 'memory' }])).not.toThrow()
    getItem.mockRestore()
    setItem.mockRestore()
  })

  it('normaliza acentos e diferenças de caixa para a busca', () => {
    expect(normalizeSearchText(' REVISÃO Ágil ')).toBe(' revisao agil ')
    expect(normalizeSearchText('AÇÃO')).toBe('acao')
  })

  it('formata datas locais com componentes estáveis e monta os últimos sete dias', () => {
    const referenceDate = new Date(2026, 5, 15, 12)

    expect(getDateString(referenceDate)).toBe('2026-06-15')
    expect(getTodayDate(referenceDate)).toBe('2026-06-15')
    expect(getLastSevenDays(referenceDate).map(({ key }) => key)).toEqual([
      '2026-06-09', '2026-06-10', '2026-06-11', '2026-06-12', '2026-06-13', '2026-06-14', '2026-06-15',
    ])
  })

  it('calcula sequência atual considerando hoje ou ontem e sequência máxima sem duplicatas', () => {
    const today = new Date(2026, 5, 15, 12)
    expect(calculateCurrentStreak(['2026-06-15', '2026-06-14', '2026-06-13'], today)).toBe(3)
    expect(calculateCurrentStreak(['2026-06-14', '2026-06-13'], today)).toBe(2)
    expect(calculateCurrentStreak(['2026-06-10'], today)).toBe(0)
    expect(calculateBestStreak(['2026-06-01', '2026-06-02', '2026-06-02', '2026-06-04'])).toBe(2)
    expect(calculateBestStreak([])).toBe(0)
  })
})
