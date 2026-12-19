import { timingSafeEqual } from "node:crypto";
import type { FastifyRequest } from "fastify";
import type { ApiEnv } from "@flux/config/server";
import { ERROR_CODES } from "@flux/domain";
import { AppError } from "../errors";

type AccessEnv = Pick<ApiEnv, "STOCK_BLOCKED_COUNTRIES" | "STOCK_EDGE_SECRET">;

const COUNTRY_HEADER = "x-flux-country";
const SECRET_HEADER = "x-flux-edge-secret";

/** Cloudflare uses these when it cannot tell the country: unknown, and Tor. */
const UNKNOWN_COUNTRIES = new Set(["XX", "T1"]);

/** Anything but a real country code counts as unknown, including an empty header. */
function isKnownCountry(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{2}$/.test(value) && !UNKNOWN_COUNTRIES.has(value);
}

function matchesSecret(value: unknown, secret: string): boolean {
  if (typeof value !== "string") return false;
  const [given, expected] = [Buffer.from(value), Buffer.from(secret)];
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Refuses purchases from countries where stock tokens are not offered. The country only counts when
 * our own edge proxy reports it. Missing settings and unknown countries are refused as well.
 */
export function assertStockAccess(request: Pick<FastifyRequest, "headers">, env: AccessEnv): void {
  const { STOCK_BLOCKED_COUNTRIES: blocked, STOCK_EDGE_SECRET: secret } = env;
  if (!blocked || !secret || !matchesSecret(request.headers[SECRET_HEADER], secret))
    throw new AppError(ERROR_CODES.STOCKS_UNAVAILABLE, "Stock purchases are not available", 503);
  const country = request.headers[COUNTRY_HEADER];
  if (!isKnownCountry(country) || blocked.includes(country))
    throw new AppError(ERROR_CODES.REGION_NOT_SUPPORTED, "Stocks are not available in your region", 451);
}
