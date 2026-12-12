interface OverlayLayer {
  token: symbol
  root: HTMLElement | null
  modal: boolean
}

const layers: OverlayLayer[] = []
let modalCount = 0
let previousRootInert = false
let previousBodyOverflow = ''

export function registerOverlayLayer(root: HTMLElement | null, modal: boolean) {
  const token = Symbol('nexus-overlay-layer')
  layers.push({ token, root, modal })

  if (modalCount === 0 && modal) {
    const appRoot = document.getElementById('root')
    previousRootInert = appRoot?.inert ?? false
    if (appRoot) appRoot.inert = true
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  if (modal) modalCount += 1

  const unregister = () => {
    const index = layers.findIndex((layer) => layer.token === token)
    if (index >= 0) layers.splice(index, 1)

    if (modal) {
      modalCount = Math.max(0, modalCount - 1)
      if (modalCount === 0) {
        const appRoot = document.getElementById('root')
        if (appRoot) appRoot.inert = previousRootInert
        document.body.style.overflow = previousBodyOverflow
      }
    }
  }
  return { token, unregister }
}

export function isTopOverlay(token: symbol) {
  return layers.at(-1)?.token === token
}

export function isTopModal(token: symbol) {
  return [...layers].reverse().find((layer) => layer.modal)?.token === token
}

export function getTopModalRoot() {
  return [...layers].reverse().find((layer) => layer.modal)?.root ?? null
}
