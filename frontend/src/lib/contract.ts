export const CONTRACT_ADDRESS = "0x886C1dc14163f113f50669F0755AabbB89249D20" as const;
export const STUDIONET_CHAIN_ID = 61999;
export const STUDIONET_RPC = "https://studio.genlayer.com/api";
export const EXPLORER_BASE = "https://explorer-studio.genlayer.com";

export type TaskStatus =
  | "OPEN"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "PAYMENT_PENDING"
  | "PAID"
  | "REFUNDED"
  | "CANCELLED";

export type Verdict = "PENDING" | "PASS" | "FAIL" | "INCONCLUSIVE";

export interface Task {
  id: number;
  requester: string;
  worker: string;
  spec: string;
  reward: string;
  deadline: string;
  status: TaskStatus;
  primary_url: string;
  secondary_url: string;
  artifact_hash: string;
  verdict: Verdict;
  confidence: string;
  reason_code: string;
  summary: string;
  attempts: string;
  created_at: string;
}

export interface VerdictView {
  verdict: Verdict;
  confidence: string;
  reason_code: string;
  summary: string;
  status: TaskStatus;
}

export function toTask(id: number, raw: any): Task {
  return {
    id,
    requester: String(raw?.requester ?? ""),
    worker: String(raw?.worker ?? ""),
    spec: String(raw?.spec ?? ""),
    reward: String(raw?.reward ?? "0"),
    deadline: String(raw?.deadline ?? "0"),
    status: String(raw?.status ?? "OPEN") as TaskStatus,
    primary_url: String(raw?.primary_url ?? ""),
    secondary_url: String(raw?.secondary_url ?? ""),
    artifact_hash: String(raw?.artifact_hash ?? ""),
    verdict: String(raw?.verdict ?? "PENDING") as Verdict,
    confidence: String(raw?.confidence ?? "0"),
    reason_code: String(raw?.reason_code ?? ""),
    summary: String(raw?.summary ?? ""),
    attempts: String(raw?.attempts ?? "0"),
    created_at: String(raw?.created_at ?? "0"),
  };
}

export function shortAddr(addr?: string) {
  if (!addr) return "-";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function formatWei(value: string | bigint | number) {
  try {
    const wei = BigInt(value);
    const base = 10n ** 18n;
    const whole = wei / base;
    const frac = (wei % base).toString().padStart(18, "0").slice(0, 4).replace(/0+$/, "");
    return frac ? `${whole}.${frac}` : whole.toString();
  } catch {
    return String(value);
  }
}
