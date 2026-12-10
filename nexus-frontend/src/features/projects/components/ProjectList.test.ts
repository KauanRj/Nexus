import { describe, expect, it } from 'vitest'
import { formatProjectDueDate } from '../utils/projectDates'

describe('apresentação de prazo de projeto', () => {
  it('formata o dia usando a data local sem deslocar o dia do prazo', () => {
    expect(formatProjectDueDate('2026-12-10')).toContain('10')
  })
})
