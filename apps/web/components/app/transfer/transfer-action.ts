import { TRANSFER } from "@/lib/content/app";
import type { TransferFormState } from "./useTransferForm";
import type { ExecutionState } from "./useTransferExecution";
import type { Direction, RouteState } from "./useTransferRoute";

export type TransferAction = { kind: "quote" | "sign" | "reset" | "none"; label: string };

const LABELS = TRANSFER.labels;
const blocked = (label: string): TransferAction => ({ kind: "none", label });

/** What still stops the user from requesting a quote, in the order they would fix it. */
function readinessBlock(
  route: RouteState,
  direction: Direction,
  connected: boolean,
  form: TransferFormState,
): TransferAction | null {
  if (route.status === "loading") return blocked(LABELS.loading);
  if (route.status === "unavailable") return blocked(TRANSFER.unavailable.title);
  if (direction === "sui-to-rh" && !connected) return blocked(LABELS.connect);
  if (direction === "rh-to-sui" && !connected) return blocked(LABELS.connectEvm);
  if (!form.amountBaseUnits) return blocked(LABELS.amount);
  if (form.insufficientBalance) return blocked(LABELS.insufficientBalance);
  if (!form.recipientValid) return blocked(LABELS.recipient);
  return null;
}

export const STEP_ACTIONS: Record<ExecutionState["step"], TransferAction> = {
  idle: { kind: "quote", label: LABELS.quote },
  failed: { kind: "quote", label: LABELS.quote },
  quoting: blocked(LABELS.quoting),
  quoted: { kind: "sign", label: LABELS.sign },
  signing: blocked(LABELS.signing),
  uncertain: { kind: "reset", label: LABELS.checked },
  submitted: { kind: "reset", label: LABELS.again },
};

export type ActionContext = {
  route: RouteState;
  direction: Direction;
  connected: boolean;
  form: TransferFormState;
  execution: ExecutionState;
  quoteExpired: boolean;
};

/** The single primary action of the transfer form and its label. */
export function resolveAction({
  route,
  direction,
  connected,
  form,
  execution,
  quoteExpired,
}: ActionContext): TransferAction {
  if (execution.step === "submitted" || execution.step === "uncertain") return STEP_ACTIONS[execution.step];
  const block = readinessBlock(route, direction, connected, form);
  if (block) return block;
  if (execution.step === "quoted" && quoteExpired) return { kind: "quote", label: LABELS.refreshQuote };
  return STEP_ACTIONS[execution.step];
}
