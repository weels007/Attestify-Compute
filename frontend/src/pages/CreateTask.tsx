import { useState } from "react";
import { parseEther } from "viem";
import { useGenLayerWrite } from "../lib/useGenLayer";
import ErrorNotice from "../components/ErrorNotice";
import TxProgress from "../components/TxProgress";
import { formatTxError } from "../lib/genlayer";
import { EXPLORER_BASE } from "../lib/contract";

export default function CreateTask() {
  const { write, pending, error, result, isConnected, address, phase, elapsedMs } = useGenLayerWrite();
  const [spec, setSpec] = useState("");
  const [worker, setWorker] = useState("");
  const [deadline, setDeadline] = useState("");
  const [reward, setReward] = useState("0.01");
  const [localError, setLocalError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    try {
      const trimmedSpec = spec.trim();
      if (trimmedSpec.length < 20) throw new Error("Spec must be at least 20 characters.");
      if (trimmedSpec.length > 4000) throw new Error("Spec must be at most 4000 characters.");

      const workerAddr = worker.trim();
      if (!/^0x[0-9a-fA-F]{40}$/.test(workerAddr)) {
        throw new Error("Worker must be a 0x-prefixed 20-byte hex address.");
      }
      if (/^0x0{40}$/i.test(workerAddr)) throw new Error("Worker cannot be the zero address.");
      if (address && workerAddr.toLowerCase() === address.toLowerCase()) {
        throw new Error("Worker must be different from the connected wallet.");
      }

      if (!deadline) throw new Error("Deadline is required.");
      const deadlineUnix = Math.floor(new Date(deadline).getTime() / 1000);
      const soonest = Math.floor(Date.now() / 1000) + 300;
      if (!Number.isFinite(deadlineUnix) || deadlineUnix < soonest) {
        throw new Error("Deadline must be at least 5 minutes in the future.");
      }

      const value = parseEther(reward || "0");
      if (value <= 0n) throw new Error("Reward must be greater than 0.");

      await write("create_task", [trimmedSpec, deadlineUnix, workerAddr], value);
    } catch (e: any) {
      setLocalError(formatTxError(e));
    }
  };

  return (
    <div className="page">
      <div className="container grid-2">
        <div className="glass card">
          <span className="eyebrow">Write method</span>
          <h2 style={{fontSize:"2.4rem", margin:"1rem 0 .5rem"}}>Create a task</h2>
          <p className="muted">Escrow GEN and assign a worker. The contract enforces spec, deadline, and address validation.</p>
          <div className="notice" style={{marginTop:"1rem"}}>
            <strong>Contract method:</strong> <span className="mono">create_task(spec, deadline, worker)</span> with payable value.
          </div>
        </div>

        <form className="glass card" onSubmit={onSubmit}>
          <div className="field">
            <label>Task spec</label>
            <textarea className="input" value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="Describe the compute work and acceptance criteria..." />
          </div>
          <div className="field">
            <label>Worker address</label>
            <input className="input" value={worker} onChange={(e) => setWorker(e.target.value)} placeholder="0x..." />
          </div>
          <div className="grid-2" style={{gap:"1rem"}}>
            <div className="field">
              <label>Deadline</label>
              <input className="input" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            <div className="field">
              <label>Reward (GEN)</label>
              <input className="input" value={reward} onChange={(e) => setReward(e.target.value)} placeholder="0.01" />
            </div>
          </div>
          <ErrorNotice message={localError || error} />
          {result ? (
            <div className="notice success" style={{marginBottom:"1rem"}}>
              <div>Tx: <a className="mono" href={`${EXPLORER_BASE}/transaction/${result.txHash}`} target="_blank" rel="noreferrer">{result.txHash.slice(0,10)}...</a></div>
              <div>Status: {result.statusName} / {result.executionResultName || "n/a"} {result.success ? "✓" : "!"}</div>
            </div>
          ) : null}
          <button className="btn btn-primary" disabled={pending || !isConnected} type="submit">
            {pending ? <><span className="spinner" /> Submitting...</> : "Create task"}
          </button>
          <TxProgress phase={phase} elapsedMs={elapsedMs} pending={pending} />
          {!isConnected ? <p className="muted" style={{marginTop:".75rem"}}>Connect a wallet to send this write transaction.</p> : null}
        </form>
      </div>
    </div>
  );
}
