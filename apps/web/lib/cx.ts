type ClassValue = string | false | null | undefined;

/** Joins class names and skips empty values. */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
