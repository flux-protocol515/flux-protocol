import { describe, expect, it } from "vitest";
import { isDeadlineNear } from "./reverse-delivery";

describe("isDeadlineNear", () => {
  const expiresAt = 1_797_688_985n;
  const hoursBefore = (hours: number) => new Date((Number(expiresAt) - hours * 3600) * 1000);

  it("stays quiet while a fresh authorization has most of its time left", () => {
    expect(isDeadlineNear(expiresAt, hoursBefore(22))).toBe(false);
  });

  it("alerts from twelve hours before the deadline", () => {
    expect(isDeadlineNear(expiresAt, hoursBefore(12))).toBe(true);
    expect(isDeadlineNear(expiresAt, hoursBefore(0))).toBe(true);
  });
});
