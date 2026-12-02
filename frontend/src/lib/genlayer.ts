import { createClient, isSuccessful } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import {
  CONTRACT_ADDRESS,
  EXPLORER_BASE,
  STUDIONET_CHAIN_ID,
  STUDIONET_RPC,
  toTask,
  type Task,
  type VerdictView,
} from "./contract";

export type WriteMethod =
  | "create_task"
  | "submit_proof"
  | "resolve_task"
  | "claim_payment"
  | "retry_payment"
  | "finalize_payment"
  | "cancel_task"
  | "refund";

export function getReadClient() {
  return createClient({ chain: studionet });
}

export function getWriteClient(account: `0x${string}`, provider: any) {
  return createClient({
    chain: studionet,
    account,
    provider,
  });
}

const STUDIONET_CHAIN_ID_HEX = `0x${STUDIONET_CHAIN_ID.toString(16)}`;

function isUnknownChainError(err: any): boolean {
  const code = err?.code ?? err?.data?.originalError?.code ?? err?.cause?.code;
  if (code === 4902) return true;
  return /unrecognized chain|unknown chain|try adding the chain/i.test(String(err?.message ?? ""));
}

function studionetChainParams() {
  return [
    {
      chainId: STUDIONET_CHAIN_ID_HEX,
      chainName: studionet.name,
      rpcUrls: [STUDIONET_RPC],
      nativeCurrency: studionet.nativeCurrency,
      blockExplorerUrls: [EXPLORER_BASE],
    },
  ];
}

async function switchToStudionet(provider: any) {
  await provider.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: STUDIONET_CHAIN_ID_HEX }],
  });
}

/**
 * Puts the *connected* wallet (Rabby, MetaMask, Brave, ...) on GenLayer Studionet.
 *
 * Do NOT use genlayer-js `client.connect()` here: it is MetaMask-Snaps only
 * (`wallet_getSnaps` / `wallet_requestSnaps` on `window.ethereum`), so every
 * other injected wallet fails with "method [wallet_getSnaps] doesn't has
 * corresponding handler" before the transaction is ever signed.
 * Plain EIP-1193 add/switch chain works with any injected wallet.
 */
export async function ensureStudionet(provider: any) {
  if (!provider?.request) throw new Error("No EVM wallet provider found.");
  const current = String(await provider.request({ method: "eth_chainId" })).toLowerCase();
  if (current === STUDIONET_CHAIN_ID_HEX) return;

  try {
    await switchToStudionet(provider);
  } catch (switchErr: any) {
    if (!isUnknownChainError(switchErr)) throw switchErr;
    await provider.request({
      method: "wallet_addEthereumChain",
      params: studionetChainParams(),
    });
    await switchToStudionet(provider);
  }

  const after = String(await provider.request({ method: "eth_chainId" })).toLowerCase();
  if (after !== STUDIONET_CHAIN_ID_HEX) {
    throw new Error(
      `Wallet is on chain ${parseInt(after, 16)} but GenLayer Studionet (${STUDIONET_CHAIN_ID}) is required.`
    );
  }
}

export async function readTaskCount(): Promise<number> {
  const client = getReadClient();
  const count = await client.readContract({
    address: CONTRACT_ADDRESS,
    functionName: "get_task_count",
    args: [],
  });
  return Number(count);
}

export async function readTask(taskId: number): Promise<Task> {
  const client = getReadClient();
  const raw = await client.readContract({
    address: CONTRACT_ADDRESS,
    functionName: "get_task",
    args: [taskId],
  });
  return toTask(taskId, raw);
}

export async function readTasks(): Promise<Task[]> {
  const count = await readTaskCount();
  const ids = Array.from({ length: count }, (_, i) => count - 1 - i);
  const tasks = await Promise.all(ids.map((id) => readTask(id).catch(() => null)));
  return tasks.filter(Boolean) as Task[];
}

export async function readVerdict(taskId: number): Promise<VerdictView> {
  const client = getReadClient();
  const raw = await client.readContract({
    address: CONTRACT_ADDRESS,
    functionName: "get_verdict",
    args: [taskId],
  });
  return raw as unknown as VerdictView;
}

export interface WriteResult {
  txHash: string;
  receipt: any;
  success: boolean;
  statusName?: string;
  executionResultName?: string;
}

export type TxPhase = "preparing" | "estimating" | "signing" | "finalizing" | "done";

export interface WriteOptions {
  onPhase?: (phase: TxPhase) => void;
  /** How long to wait for consensus finalization before giving up. */
  finalizationTimeoutMs?: number;
}

const DEFAULT_FINALIZATION_TIMEOUT_MS = 4 * 60 * 1000;

export class FinalizationTimeoutError extends Error {
  readonly txHash: string;
  constructor(txHash: string, timeoutMs: number) {
    super(
      `Transaction ${txHash} was broadcast but is not finalized after ${Math.round(
        timeoutMs / 1000
      )}s. It may still land — check ${EXPLORER_BASE}/transaction/${txHash} and refresh the task list.`
    );
    this.name = "FinalizationTimeoutError";
    this.txHash = txHash;
  }
}

/**
 * GenLayer returns "execution failed" for every contract-level rejection and hides the
 * actual reason inside data.receipt.result (base64 of the GenVM error string).
 * Decode it so the UI can show "[EXPECTED] deadline must be in the future" instead of nothing.
 */
export function decodeGenLayerError(err: any): string | null {
  const receipt =
    err?.cause?.data?.receipt ??
    err?.data?.receipt ??
    err?.cause?.cause?.data?.receipt ??
    err?.info?.error?.data?.receipt;
  const raw = receipt?.result;
  if (typeof raw !== "string" || raw.length === 0) return null;
  try {
    const bytes = Uint8Array.from(atob(raw), (ch) => ch.charCodeAt(0));
    // GenVM prefixes the payload with a control byte () before the "[TAG] reason" text.
    const text = new TextDecoder()
      .decode(bytes)
      .replace(/^[\u0000-\u001f]+/, "")
      .trim();
    if (!text) return null;
    return text.replace(/^\[(EXPECTED|EXTERNAL|TRANSIENT|LLM_ERROR)\]\s*/, "");
  } catch {
    return null;
  }
}

/** Turns RPC/SDK/wallet failures into one sentence a user can act on. */
export function formatTxError(err: any): string {
  const decoded = decodeGenLayerError(err);
  if (decoded) return decoded;

  const raw = String(err?.shortMessage || err?.message || err || "");
  if (/user rejected|user denied|rejected the request|4001/i.test(raw)) {
    return "Request rejected in your wallet.";
  }
  if (/insufficient funds/i.test(raw)) {
    return "Not enough GEN to cover the escrow value and fees on Studionet.";
  }
  if (/chain .* required|unrecognized chain/i.test(raw)) {
    return raw;
  }
  return raw.split("\n")[0];
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, makeError: () => Error): Promise<T> {
  // The losing promise keeps running in the background; swallow its late rejection.
  promise.catch(() => {});
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(makeError()), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function writeContractMethod(
  params: {
    account: `0x${string}`;
    provider: any;
    functionName: WriteMethod;
    args: any[];
    value?: bigint;
  },
  opts: WriteOptions = {}
): Promise<WriteResult> {
  const { onPhase, finalizationTimeoutMs = DEFAULT_FINALIZATION_TIMEOUT_MS } = opts;

  onPhase?.("preparing");
  await ensureStudionet(params.provider);

  const client = getWriteClient(params.account, params.provider);
  const write = {
    address: CONTRACT_ADDRESS,
    functionName: params.functionName,
    args: params.args,
    ...(params.value !== undefined ? { value: params.value } : {}),
  };

  onPhase?.("estimating");
  const estimate = await client.estimateTransactionFeesForWrite(write);

  onPhase?.("signing");
  const txHash = await client.writeContract({
    ...write,
    fees: {
      distribution: estimate.distribution,
      feeValue: estimate.feeValue,
    },
  });

  onPhase?.("finalizing");
  const receipt = await withTimeout(
    client.waitForFinalization({ hash: txHash }),
    finalizationTimeoutMs,
    () => new FinalizationTimeoutError(txHash, finalizationTimeoutMs)
  );

  onPhase?.("done");
  const success = typeof isSuccessful === "function" ? !!isSuccessful(receipt) : true;
  return {
    txHash,
    receipt,
    success,
    statusName: receipt?.statusName,
    executionResultName: receipt?.txExecutionResultName,
  };
}
