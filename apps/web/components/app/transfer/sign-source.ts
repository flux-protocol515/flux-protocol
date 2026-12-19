import type { useDAppKit } from "@mysten/dapp-kit-react";
import { Transaction, TransactionDataBuilder } from "@mysten/sui/transactions";
import { fromBase64 } from "@mysten/sui/utils";
import { isChainId, type ChainId, type QuoteView } from "@flux/domain";
import { api } from "@/lib/api";
import { TRANSFER } from "@/lib/content/app";
import { sendEvmTransfer, type EvmSigner } from "@/lib/evm";
import { isUserRejection, TransferError, UncertainSubmissionError } from "@/lib/transfer-errors";

type WalletKit = ReturnType<typeof useDAppKit>;
type SuiSource = { payload: string; transactionId: string };
type SuiResult =
  | { $kind: "Transaction"; Transaction: { digest: string } }
  | { $kind: "FailedTransaction"; FailedTransaction: { digest: string } };

export type SourceWallets = { sui: WalletKit; evm: EvmSigner };

export type SubmittedTransfer = {
  transactionId: string;
  sourceTxHash: string;
  sourceChain: ChainId;
  destinationChain: ChainId;
};

/** Tells the API which transaction to follow. False when the API could not be reached. */
export const recordSource = (transactionId: string, sourceTxHash: string): Promise<boolean> =>
  api.submitSource(transactionId, sourceTxHash).then(
    () => true,
    () => false,
  );

const isUnsupported = (error: unknown) => error instanceof Error && /not supported/i.test(error.message);

/** Asks for a signature only, so nothing can be sent yet. Null when the wallet cannot sign separately. */
async function requestSuiSignature(walletKit: WalletKit, payload: string) {
  try {
    const signed = await walletKit.signTransaction({ transaction: Transaction.from(payload) });
    if (signed?.bytes && signed?.signature) return signed;
  } catch (error) {
    if (isUnsupported(error)) return null;
  }
  throw new TransferError(TRANSFER.suiSignatureIncomplete);
}

/** For wallets that sign and send in one step, where only a clear rejection proves nothing was sent. */
async function signAndSendSui(walletKit: WalletKit, payload: string): Promise<SuiResult> {
  try {
    return await walletKit.signAndExecuteTransaction({ transaction: Transaction.from(payload) });
  } catch (error) {
    if (isUserRejection(error)) throw new TransferError(TRANSFER.suiSignatureIncomplete);
    throw new UncertainSubmissionError("sui");
  }
}

async function sendSuiTransaction(walletKit: WalletKit, source: SuiSource): Promise<SuiResult> {
  const signed = await requestSuiSignature(walletKit, source.payload);
  if (!signed) return signAndSendSui(walletKit, source.payload);
  const transaction = fromBase64(signed.bytes);
  try {
    return await walletKit.getClient().core.executeTransaction({
      transaction,
      signatures: [signed.signature],
      include: { effects: true },
    });
  } catch {
    // The digest follows from the signed bytes, so the transfer can be followed if it did go out.
    const digest = TransactionDataBuilder.getDigestFromBytes(transaction);
    await recordSource(source.transactionId, digest);
    throw new UncertainSubmissionError("sui", digest);
  }
}

async function signSuiSource(walletKit: WalletKit, source: SuiSource): Promise<string> {
  const result = await sendSuiTransaction(walletKit, source);
  if (result.$kind === "Transaction") return result.Transaction.digest;
  await recordSource(source.transactionId, result.FailedTransaction.digest);
  throw new TransferError(TRANSFER.failedOnSui);
}

/** Creates the transfer, has the source wallet sign it, and returns what was sent. */
export async function signSource(wallets: SourceWallets, quote: QuoteView): Promise<SubmittedTransfer> {
  const { sourceChain, destinationChain } = quote;
  if (!isChainId(sourceChain) || !isChainId(destinationChain))
    throw new TransferError(TRANSFER.quoteMismatch);
  const { transaction, unsignedTransaction } = await api.createTransaction(quote.id, crypto.randomUUID());
  if (unsignedTransaction?.chain !== sourceChain) throw new TransferError(TRANSFER.quoteMismatch);
  const { payload } = unsignedTransaction;
  const sourceTxHash =
    sourceChain === "robinhood"
      ? await sendEvmTransfer(wallets.evm, payload)
      : await signSuiSource(wallets.sui, { payload, transactionId: transaction.id });
  return { transactionId: transaction.id, sourceTxHash, sourceChain, destinationChain };
}
