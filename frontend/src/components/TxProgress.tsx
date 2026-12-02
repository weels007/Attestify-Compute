import type { WriteState } from "../lib/useGenLayer";

const LABELS: Record<Exclude<WriteState, "idle">, string> = {
  preparing: "Checking network",
  estimating: "Estimating fees",
  signing: "Confirm in your wallet",
  finalizing: "Waiting for consensus",
  done: "Finalized",
};

function formatElapsed(ms: number) {
  const total = Math.floor(ms / 1000);
  if (total < 60) return `${total}s`;
  return `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, "0")}s`;
}

export default function TxProgress({
  phase,
  elapsedMs,
  pending,
}: {
  phase: WriteState;
  elapsedMs: number;
  pending: boolean;
}) {
  if (!pending || phase === "idle") return null;
  const seconds = Math.floor(elapsedMs / 1000);

  return (
    <div className="tx-phase" role="status" aria-live="polite">
      <span className="tx-phase-dot" aria-hidden="true" />
      <span className="tx-phase-label">{LABELS[phase]}</span>
      {seconds >= 3 ? <span className="tx-phase-time mono">{formatElapsed(elapsedMs)}</span> : null}
    </div>
  );
}
