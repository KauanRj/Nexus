export type DataErrorCode = 'validation' | 'not-found' | 'unavailable'

export type DataResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; error: { code: DataErrorCode; message: string } }
