import { z } from 'zod'

export interface RejectedCollectionRecord {
  index: number
  value: unknown
  issues: z.ZodIssue[]
}

export interface SafeCollectionResult<T> {
  records: T[]
  rejected: RejectedCollectionRecord[]
  recoveredLegacyIndexes: number[]
  sourceWasArray: boolean
}

/** Parses records independently so a malformed item does not hide valid siblings. */
export function safeParseCollection<T>(
  schema: z.ZodType<T>,
  source: unknown,
  legacySchema?: z.ZodType<T>,
): SafeCollectionResult<T> {
  if (!Array.isArray(source)) {
    const result = z.array(z.unknown()).safeParse(source)
    return {
      records: [],
      rejected: [{ index: -1, value: source, issues: result.success ? [] : result.error.issues }],
      recoveredLegacyIndexes: [],
      sourceWasArray: false,
    }
  }

  const records: T[] = []
  const rejected: RejectedCollectionRecord[] = []
  const recoveredLegacyIndexes: number[] = []

  source.forEach((value, index) => {
    const currentResult = schema.safeParse(value)
    if (currentResult.success) {
      records.push(currentResult.data)
      return
    }

    const legacyResult = legacySchema?.safeParse(value)
    if (legacyResult?.success) {
      records.push(legacyResult.data)
      recoveredLegacyIndexes.push(index)
      return
    }

    rejected.push({
      index,
      value,
      issues: currentResult.error.issues,
    })
  })

  return { records, rejected, recoveredLegacyIndexes, sourceWasArray: true }
}
