import type { Logger } from "pino";

// Every indexer/status worker job has the same shape,
// so the runner does not need to know what each job does.
export type Job = {
  name: string;
  run(logger: Logger): Promise<void>;
};
