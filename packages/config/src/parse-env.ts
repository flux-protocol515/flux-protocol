import type { z } from "zod";

// Env validation in one place. Error messages only name the VARIABLE,
// never its value, so secrets do not leak into logs.
export class EnvValidationError extends Error {
  constructor(readonly issues: string[]) {
    super(`Invalid env configuration:\n${issues.map((issue) => `  - ${issue}`).join("\n")}`);
    this.name = "EnvValidationError";
  }
}

export function parseEnv<TSchema extends z.ZodType>(
  schema: TSchema,
  source: Record<string, string | undefined>,
): z.infer<TSchema> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const issues = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
  throw new EnvValidationError(issues);
}
