import type { QuotesRepository, TransactionEventsRepository, TransactionsRepository } from "@flux/db";
import type { Logger } from "pino";
import type { Keeper } from "../keeper/keeper";

// Every indexer/status worker job has the same shape,
// so the runner does not need to know what each job does.
export type Job = {
  name: string;
  run(logger: Logger): Promise<void>;
};

export type KeeperJobDeps = {
  transactions: TransactionsRepository;
  quotes: QuotesRepository;
  events: TransactionEventsRepository;
  keeper: Keeper;
};
