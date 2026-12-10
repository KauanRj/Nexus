import type { DataResult } from '../data/dataResult'

interface DataResultFeedbackProps {
  result: DataResult | null
}

export default function DataResultFeedback({ result }: DataResultFeedbackProps) {
  if (!result || result.ok) return null

  return (
    <p
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger"
    >
      {result.error.message}
    </p>
  )
}
