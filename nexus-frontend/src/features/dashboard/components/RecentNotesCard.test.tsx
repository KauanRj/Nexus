import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { resetDashboardStores } from '../../../test/resetDashboardStores'
import RecentNotesCard from './RecentNotesCard'

describe('RecentNotesCard semantics', () => {
  beforeEach(resetDashboardStores)

  it('exposes recent notes as a list without a nonfunctional library button', () => {
    render(<RecentNotesCard order={0} visible />)

    expect(screen.getByRole('heading', { name: 'Anotações recentes' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Anotações recentes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir biblioteca de anotações' })).not.toBeInTheDocument()
  })
})
