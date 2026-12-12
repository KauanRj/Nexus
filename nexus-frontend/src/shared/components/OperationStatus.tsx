interface OperationStatusProps {
  message: string
}

/** Announces a completed user action without changing the visual layout. */
export default function OperationStatus({ message }: OperationStatusProps) {
  if (!message) return null
  return <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{message}</p>
}
