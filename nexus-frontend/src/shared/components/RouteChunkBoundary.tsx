import { Component, type ReactNode } from 'react'

interface RouteChunkBoundaryProps {
  children: ReactNode
}

interface RouteChunkBoundaryState {
  hasError: boolean
}

export class RouteChunkBoundary extends Component<
  RouteChunkBoundaryProps,
  RouteChunkBoundaryState
> {
  state: RouteChunkBoundaryState = { hasError: false }

  static getDerivedStateFromError(): RouteChunkBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.error('Falha ao carregar uma parte da aplicação:', error)
  }

  private retry = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-[100dvh] items-center justify-center bg-background px-6 text-foreground">
          <section className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-center">
            <h1 className="font-heading text-lg font-semibold">Não foi possível carregar esta tela</h1>
            <p className="mt-2 text-sm text-muted">
              Verifique sua conexão e tente novamente.
            </p>
            <button
              type="button"
              onClick={this.retry}
              className="mt-5 min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-background transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Tentar novamente
            </button>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}
