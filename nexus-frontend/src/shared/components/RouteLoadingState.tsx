export function RouteLoadingState() {
  return (
    <main
      className="flex min-h-[100dvh] items-center justify-center bg-background px-6 text-foreground"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-4">
        <span
          aria-hidden="true"
          className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary"
        />
        <p className="text-sm text-muted">Carregando seu espaço...</p>
      </div>
    </main>
  )
}
