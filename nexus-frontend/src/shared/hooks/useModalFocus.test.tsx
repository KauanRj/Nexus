import { useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import useModalFocus from './useModalFocus'
import useDismissibleLayer from './useDismissibleLayer'

const visibleRects = [new DOMRect(0, 0, 1, 1)] as unknown as DOMRectList

function FocusDialog({
  onEscape,
  cancelRef,
}: {
  onEscape: () => void
  cancelRef: RefObject<HTMLButtonElement | null>
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useModalFocus(true, dialogRef, { onEscape, initialFocusRef: cancelRef })
  return createPortal(
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Confirmação" tabIndex={-1}>
      <button ref={cancelRef} type="button" onClick={onEscape}>Cancelar</button>
      <button type="button">Confirmar</button>
    </div>,
    document.body,
  )
}

function ModalHarness() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>Abrir confirmação</button>
      <main id="dashboard-main" tabIndex={-1}>Conteúdo</main>
      {open && <FocusDialog onEscape={() => setOpen(false)} cancelRef={cancelRef} />}
    </>
  )
}

describe('useModalFocus', () => {
  afterEach(() => {
    document.getElementById('root')?.remove()
    vi.restoreAllMocks()
  })

  it('foca o cancelamento, contém Tab e Shift+Tab e restaura o foco após Escape', async () => {
    const user = userEvent.setup()
    const appRoot = document.createElement('div')
    appRoot.id = 'root'
    document.body.append(appRoot)
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue(visibleRects)
    render(<ModalHarness />, { container: appRoot })

    const trigger = screen.getByRole('button', { name: 'Abrir confirmação' })
    await user.click(trigger)
    const cancel = await screen.findByRole('button', { name: 'Cancelar' })
    const confirm = screen.getByRole('button', { name: 'Confirmar' })
    await waitFor(() => expect(cancel).toHaveFocus())
    expect(appRoot.inert).toBe(true)

    await user.tab()
    expect(confirm).toHaveFocus()
    await user.tab()
    expect(cancel).toHaveFocus()
    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Confirmação' })).not.toBeInTheDocument())
    expect(trigger).toHaveFocus()
    expect(appRoot.inert).toBe(false)
  })

  it('restaura para o conteúdo principal se o acionador original for removido', async () => {
    const user = userEvent.setup()
    const appRoot = document.createElement('div')
    appRoot.id = 'root'
    document.body.append(appRoot)
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue(visibleRects)

    function RemovableTriggerHarness() {
      const [open, setOpen] = useState(false)
      const [hasTrigger, setHasTrigger] = useState(true)
      const triggerRef = useRef<HTMLButtonElement>(null)
      const cancelRef = useRef<HTMLButtonElement>(null)
      return (
        <>
          {hasTrigger && <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>Excluir registro</button>}
          <main id="dashboard-main" tabIndex={-1}>Conteúdo principal</main>
          {open && <FocusDialog onEscape={() => { setOpen(false); setHasTrigger(false) }} cancelRef={cancelRef} />}
        </>
      )
    }

    render(<RemovableTriggerHarness />, { container: appRoot })
    await user.click(screen.getByRole('button', { name: 'Excluir registro' }))
    await screen.findByRole('dialog', { name: 'Confirmação' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
  })

  it('entrega Escape somente à camada modal mais alta antes do popover inferior', async () => {
    const user = userEvent.setup()
    const appRoot = document.createElement('div')
    appRoot.id = 'root'
    document.body.append(appRoot)
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue(visibleRects)
    const onDismissPopover = vi.fn()

    function LayeredHarness() {
      const [modalOpen, setModalOpen] = useState(false)
      const popoverRef = useRef<HTMLDivElement>(null)
      const cancelRef = useRef<HTMLButtonElement>(null)
      useDismissibleLayer(true, popoverRef, onDismissPopover)
      return (
        <div ref={popoverRef}>
          <button type="button" onClick={() => setModalOpen(true)}>Abrir modal</button>
          {modalOpen && <FocusDialog onEscape={() => setModalOpen(false)} cancelRef={cancelRef} />}
        </div>
      )
    }

    render(<LayeredHarness />, { container: appRoot })
    await user.click(screen.getByRole('button', { name: 'Abrir modal' }))
    await screen.findByRole('dialog', { name: 'Confirmação' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Confirmação' })).not.toBeInTheDocument())
    expect(onDismissPopover).not.toHaveBeenCalled()

    await user.keyboard('{Escape}')
    expect(onDismissPopover).toHaveBeenCalledOnce()
  })
})
