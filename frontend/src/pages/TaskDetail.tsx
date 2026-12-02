import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { RefreshCw, Shield, FileCheck2, Gavel } from "lucide-react";
import { readTask } from "../lib/genlayer";
import { formatWei, shortAddr, type Task, EXPLORER_BASE } from "../lib/contract";
import { useGenLayerWrite } from "../lib/useGenLayer";
import ErrorNotice from "../components/ErrorNotice";
import TxProgress from "../components/TxProgress";
import { useAccount } from "wagmi";

export default function TaskDetail() {
  const { id } = useParams();
  const taskId = Number(id);
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [primaryUrl, setPrimaryUrl] = useState("");
  const [secondaryUrl, setSecondaryUrl] = useState("");
  const [artifactHash, setArtifactHash] = useState("");
  const { address } = useAccount();
  const { write, pending, error, result, phase, elapsedMs } = useGenLayerWrite();

  const load = useCallback(async () => {
    if (!Number.isFinite(taskId)) return;
    setLoading(true); setLoadError(null);
    try {
      const t = await readTask(taskId);
      setTask(t);
      setPrimaryUrl(t.primary_url || "");
      setSecondaryUrl(t.secondary_url || "");
      setArtifactHash(t.artifact_hash || "");
    } catch (e: any) { setLoadError(e?.message || String(e)); }
    finally { setLoading(false); }
  }, [taskId]);

  useEffect(() => { load(); }, [load]);

  const run = async (fn: any, args: any[]) => {
    try { await write(fn, args); await load(); } catch {}
  };

  const isRequester = address && task && address.toLowerCase() === task.requester.toLowerCase();
  const isWorker = address && task && address.toLowerCase() === task.worker.toLowerCase();

  return (
    <div className="page">
      <div className="container dossier">
        <div className="section-head">
          <div>
            <span className="eyebrow"><Shield size={14} /> Verification dossier</span>
            <h2 style={{fontSize:"2.4rem", marginTop:"1rem"}}>Task #{Number.isFinite(taskId) ? taskId : "?"}</h2>
            <p>On-chain evidence, adjudication verdict, and settlement controls.</p>
          </div>
          <button className="btn btn-secondary" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
        </div>

        <ErrorNotice message={loadError} />
        {loading ? <div className="notice">Loading on-chain task...</div> : null}

        {task && (
          <>
            <div className="verdict-banner glass">
              <div>
                <div style={{display:"flex", gap:".6rem", flexWrap:"wrap", marginBottom:".6rem"}}>
                  <span className={`pill status-${task.status}`}>{task.status}</span>
                  <span className="pill mono">Reward {formatWei(task.reward)} GEN</span>
                  <span className="pill mono">Attempts {task.attempts}</span>
                </div>
                <div className="muted">Requester {shortAddr(task.requester)} {isRequester ? "(you)" : ""} · Worker {shortAddr(task.worker)} {isWorker ? "(you)" : ""}</div>
              </div>
              <div className={`verdict-stamp stamp-${task.verdict}`}>{task.verdict}</div>
            </div>

            <div className="dossier-grid">
              <div className="glass card">
                <div className="panel-head">
                  <h3><FileCheck2 size={16} style={{verticalAlign:"-2px"}} /> Evidence & Spec</h3>
                  <span className="tag">On-chain read</span>
                </div>

                <div className="verdict-metric">
                  <div className="metric"><div className="k">Confidence</div><div className="v">{task.confidence}</div></div>
                  <div className="metric"><div className="k">Verdict</div><div className="v" style={{fontSize:"1.1rem"}}>{task.verdict}</div></div>
                  <div className="metric"><div className="k">Deadline</div><div className="v" style={{fontSize:"1rem"}}>{task.deadline}</div></div>
                </div>

                <div className="evidence-block"><div className="k">Task Specification</div><div className="v" style={{fontFamily:"inherit", whiteSpace:"pre-wrap"}}>{task.spec}</div></div>
                <div className="evidence-block"><div className="k">Primary Evidence URL</div><div className="v">{task.primary_url || "-"}</div></div>
                <div className="evidence-block"><div className="k">Secondary Evidence URL</div><div className="v">{task.secondary_url || "-"}</div></div>
                <div className="evidence-block"><div className="k">Artifact Hash</div><div className="v">{task.artifact_hash || "-"}</div></div>
                <div className="evidence-block"><div className="k">Adjudication Reason</div><div className="v" style={{fontFamily:"inherit"}}>{task.reason_code || "-"} {task.summary ? `— ${task.summary}` : ""}</div></div>
              </div>

              <div className="glass card">
                <div className="panel-head">
                  <h3><Gavel size={16} style={{verticalAlign:"-2px"}} /> Actions</h3>
                  <span className="tag">Write</span>
                </div>

                <ErrorNotice message={error} />
                {result && (
                  <div className={`notice ${result.success ? "success" : "error"}`} style={{marginBottom:"1rem"}}>
                    <div>Tx: <a className="mono" href={`${EXPLORER_BASE}/transaction/${result.txHash}`} target="_blank" rel="noreferrer">{result.txHash.slice(0,14)}...</a></div>
                    <div>{result.statusName} {result.executionResultName ? `/ ${result.executionResultName}` : ""}</div>
                  </div>
                )}

                {(task.status === "OPEN" || task.status === "REJECTED") && (
                  <>
                    <div className="field"><label>Primary evidence URL</label><input className="input" value={primaryUrl} onChange={(e)=>setPrimaryUrl(e.target.value)} placeholder="https://..." /></div>
                    <div className="field"><label>Secondary evidence URL</label><input className="input" value={secondaryUrl} onChange={(e)=>setSecondaryUrl(e.target.value)} placeholder="https://..." /></div>
                    <div className="field"><label>Artifact hash</label><input className="input" value={artifactHash} onChange={(e)=>setArtifactHash(e.target.value)} placeholder="sha256:..." /></div>
                    <div className="action-stack" style={{marginBottom:".75rem"}}>
                      <button className="btn btn-primary" disabled={pending} onClick={() => run("submit_proof", [taskId, primaryUrl, secondaryUrl, artifactHash])}>{pending ? "Working..." : "Submit proof"}</button>
                    </div>
                    <div className="divider" />
                  </>
                )}

                <div className="action-stack">
                  {task.status === "SUBMITTED" && <button className="btn btn-primary" disabled={pending} onClick={() => run("resolve_task", [taskId])}>Resolve by LLM</button>}
                  {task.status === "APPROVED" && <button className="btn btn-primary" disabled={pending} onClick={() => run("claim_payment", [taskId])}>Claim payment</button>}
                  {task.status === "PAYMENT_PENDING" && <button className="btn btn-primary" disabled={pending} onClick={() => run("retry_payment", [taskId])}>Retry payment</button>}
                  {task.status === "PAYMENT_PENDING" && <button className="btn btn-secondary" disabled={pending} onClick={() => run("finalize_payment", [taskId])}>Finalize payment</button>}
                  {task.status === "OPEN" && <button className="btn btn-danger" disabled={pending} onClick={() => run("cancel_task", [taskId])}>Cancel task</button>}
                  {["OPEN","SUBMITTED","REJECTED"].includes(task.status) && <button className="btn btn-danger" disabled={pending} onClick={() => run("refund", [taskId])}>Refund</button>}
                </div>

                <TxProgress phase={phase} elapsedMs={elapsedMs} pending={pending} />

                <p className="muted" style={{marginTop:"1rem", fontSize:".82rem"}}>
                  Connected: {address ? shortAddr(address) : "not connected"}. Contract enforces requester/worker permissions and state transitions.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
