import { createClient, isSuccessful } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { CONTRACT_ADDRESS, toTask, type Task, type VerdictView } from "./contract";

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

export async function ensureStudionet(client: any) {
  if (typeof client.connect === "function") {
    await client.connect("studionet");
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

export async function writeContractMethod(params: {
  account: `0x${string}`;
  provider: any;
  functionName: WriteMethod;
  args: any[];
  value?: bigint;
}): Promise<WriteResult> {
  const client = getWriteClient(params.account, params.provider);
  await ensureStudionet(client);

  const write = {
    address: CONTRACT_ADDRESS,
    functionName: params.functionName,
    args: params.args,
    ...(params.value !== undefined ? { value: params.value } : {}),
  };

  const estimate = await client.estimateTransactionFeesForWrite(write);
  const txHash = await client.writeContract({
    ...write,
    fees: {
      distribution: estimate.distribution,
      feeValue: estimate.feeValue,
    },
  });

  const receipt = await client.waitForFinalization({ hash: txHash });
  const success = typeof isSuccessful === "function" ? !!isSuccessful(receipt) : true;
  return {
    txHash,
    receipt,
    success,
    statusName: receipt?.statusName,
    executionResultName: receipt?.txExecutionResultName,
  };
}
