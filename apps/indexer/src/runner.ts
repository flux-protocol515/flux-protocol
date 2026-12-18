import type { Logger } from "pino";
import type { Job } from "./jobs/types";

export type JobRunner = { start(): void; stop(): Promise<void> };

// Runs all jobs in order on every interval. A round never starts before the
// previous one finishes, and one failing job does not stop the others.
export function createJobRunner(jobs: readonly Job[], intervalMs: number, logger: Logger): JobRunner {
  let timer: NodeJS.Timeout | undefined;
  let current: Promise<void> = Promise.resolve();
  let stopped = false;

  async function runJob(job: Job) {
    try {
      await job.run(logger.child({ job: job.name }));
    } catch (error) {
      logger.error({ err: error, job: job.name }, "job failed");
    }
  }

  async function tick() {
    for (const job of jobs) await runJob(job);
    if (!stopped) timer = setTimeout(() => (current = tick()), intervalMs);
  }

  return {
    start: () => void (current = tick()),
    async stop() {
      stopped = true;
      clearTimeout(timer);
      await current;
    },
  };
}
