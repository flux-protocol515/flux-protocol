import pino from "pino";
import { describe, expect, it, vi } from "vitest";
import { createJobRunner } from "./runner";

const silentLogger = pino({ level: "silent" });

describe("createJobRunner", () => {
  it("keeps running the next job when a previous job fails", async () => {
    const order: string[] = [];
    const runner = createJobRunner(
      [
        { name: "failing", run: async () => Promise.reject(new Error("boom")) },
        { name: "succeeding", run: async () => void order.push("succeeding") },
      ],
      60_000,
      silentLogger,
    );
    runner.start();
    await runner.stop();
    expect(order).toEqual(["succeeding"]);
  });

  it("does not schedule a new round after stop", async () => {
    const run = vi.fn(async () => {});
    const runner = createJobRunner([{ name: "job", run }], 5, silentLogger);
    runner.start();
    await runner.stop();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(run).toHaveBeenCalledTimes(1);
  });
});
