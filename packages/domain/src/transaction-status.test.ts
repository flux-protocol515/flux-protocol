import { describe, expect, it } from "vitest";
import {
  ACTIVE_STATUSES,
  InvalidTransitionError,
  assertTransition,
  canTransition,
  isTerminalStatus,
} from "./transaction-status";

describe("transaction state machine", () => {
  it("allows the happy path up to COMPLETED", () => {
    expect(canTransition("DESTINATION_SUBMITTED", "COMPLETED")).toBe(true);
  });

  it("rejects COMPLETED straight from source confirmation", () => {
    expect(canTransition("SOURCE_CONFIRMED", "COMPLETED")).toBe(false);
    expect(() => assertTransition("SOURCE_CONFIRMED", "COMPLETED")).toThrow(InvalidTransitionError);
  });

  it("treats COMPLETED and REFUNDED as terminal", () => {
    expect(isTerminalStatus("COMPLETED")).toBe(true);
    expect(isTerminalStatus("REFUNDED")).toBe(true);
    expect(ACTIVE_STATUSES).not.toContain("COMPLETED");
  });
});
