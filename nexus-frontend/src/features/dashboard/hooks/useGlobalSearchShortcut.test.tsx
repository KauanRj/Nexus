import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import useGlobalSearchShortcut from './useGlobalSearchShortcut'

function ShortcutHarness({ onOpen }: { onOpen: () => void }) {
  const [open, setOpen] = useState(false)
  useGlobalSearchShortcut(() => { onOpen(); setOpen(true) })
  return <div><input aria-label="Editor" /><button type="button">Ação</button>{open && <p role="status">Busca aberta</p>}</div>
}

describe('atalho da busca global', () => {
  it('preserva Ctrl+K em campos editáveis e abre a busca fora deles', () => {
    const onOpen = vi.fn()
    render(<ShortcutHarness onOpen={onOpen} />)
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Editor' }), { key: 'k', ctrlKey: true })
    expect(onOpen).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    fireEvent.keyDown(screen.getByRole('button', { name: 'Ação' }), { key: 'k', ctrlKey: true })
    expect(onOpen).toHaveBeenCalledOnce()
    expect(screen.getByRole('status')).toHaveTextContent('Busca aberta')
  })
})
