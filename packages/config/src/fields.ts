import { z } from "zod";
import { NETWORKS } from "@flux/domain";

// Schema pieces shared by several services.
export const networkField = z.enum(NETWORKS);

export const urlField = z.url();

// An empty value in an env file (e.g. `RH_RPC_URL=`) is treated as unset.
export function optionalField<TSchema extends z.ZodType>(schema: TSchema) {
  return z.preprocess((value) => (value === "" ? undefined : value), schema.optional());
}

export const optionalUrlField = optionalField(z.url());

export const portField = z.coerce.number().int().min(1).max(65535);

export const positiveIntField = z.coerce.number().int().positive();

export const csvListField = z.string().transform((value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
);
