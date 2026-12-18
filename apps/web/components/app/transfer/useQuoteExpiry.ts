"use client";
import { useEffect, useState } from "react";

export type QuoteExpiry = { remainingSeconds?: number; expired: boolean };

function computeRemaining(expiresAt: string | null | undefined, now: number): QuoteExpiry {
  if (!expiresAt) return { expired: false };
  const ms = Date.parse(expiresAt) - now;
  if (Number.isNaN(ms)) return { expired: false };
  const remainingSeconds = Math.max(0, Math.ceil(ms / 1000));
  return { remainingSeconds, expired: remainingSeconds === 0 };
}

/** Tracks remaining seconds until `expiresAt` while a quote is active. */
export function useQuoteExpiry(expiresAt: string | null | undefined): QuoteExpiry {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiresAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  return computeRemaining(expiresAt, now);
}
