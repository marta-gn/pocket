/** Postgres error codes we turn into user-facing messages. */
export const PG_FK_VIOLATION = '23503'
export const PG_UNIQUE_VIOLATION = '23505'

export class DbError extends Error {
  readonly code: string | undefined
  constructor(message: string, code?: string) {
    super(message)
    this.name = 'DbError'
    this.code = code
  }
}

/**
 * Throws a DbError if the supabase response carries one; otherwise returns data.
 * Supabase types `data` as nullable, but it is only null on error (selects) or for
 * writes without `.select()`, where callers ignore the result.
 */
export function unwrap<T>({ data, error }: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (error) throw new DbError(error.message, error.code)
  return data as T
}

export function isFkViolation(e: unknown): boolean {
  return e instanceof DbError && e.code === PG_FK_VIOLATION
}

export function isUniqueViolation(e: unknown): boolean {
  return e instanceof DbError && e.code === PG_UNIQUE_VIOLATION
}
