// Turns a Supabase query result into data or an error in one place,
// so repositories do not repeat the same checks.
export class DbError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "DbError";
  }
}

const UNIQUE_VIOLATION = "23505";

type QueryResult<T> = { data: T | null; error: { message: string; code?: string } | null };

/** Returns the data or null when nothing matched; throws on query errors. */
export function unwrapMaybe<T>(result: QueryResult<T>): T | null {
  if (result.error) throw new DbError(result.error.message, result.error.code);
  return result.data;
}

/** Returns the data; throws on query errors and on empty results. */
export function unwrap<T>(result: QueryResult<T>): T {
  const data = unwrapMaybe(result);
  if (data === null) throw new DbError("Query returned no data");
  return data;
}

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof DbError && error.code === UNIQUE_VIOLATION;
}
