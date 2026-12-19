import type { Tone } from "@/components/ui/tone";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatPrice = (price: number): string => dollars.format(price);

/** Always signed, so the direction never depends on color alone. */
export function formatChange(percent: number): string {
  const rounded = Number(percent.toFixed(2));
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(2)}%`;
}

export function changeTone(percent: number | null): Extract<Tone, "success" | "danger" | "neutral"> {
  const rounded = Number((percent ?? 0).toFixed(2));
  if (rounded === 0) return "neutral";
  return rounded > 0 ? "success" : "danger";
}
