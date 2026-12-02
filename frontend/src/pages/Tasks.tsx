import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { readTasks } from "../lib/genlayer";
import { formatWei, shortAddr, type Task } from "../lib/contract";
import ErrorNotice from "../components/ErrorNotice";

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try { setTasks(await readTasks()); }
    catch (e: any) { setError(e?.message || String(e)); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="page">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">On-chain read</span>
            <h2 style={{fontSize:"2.5rem", marginTop:"1rem"}}>Tasks</h2>
            <p>Live task state read from the Attestify Compute contract on GenLayer Studionet.</p>
          </div>
          <button className="btn btn-secondary" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
        </div>
        <ErrorNotice message={error} />
        {loading ? <div className="notice">Loading tasks from contract...</div> : null}
        {!loading && !tasks.length ? <div className="notice">No tasks found yet. Create the first one.</div> : null}
        <div className="task-list" style={{marginTop:"1rem"}}>
          {tasks.map((t) => (
            <Link key={t.id} to={`/tasks/${t.id}`} className="task-row glass">
              <div>
                <div style={{display:"flex", gap:".6rem", alignItems:"center", marginBottom:".6rem", flexWrap:"wrap"}}>
                  <span className="pill mono">#{t.id}</span>
                  <span className={`pill status-${t.status}`}>{t.status}</span>
                  <span className="pill">Verdict: {t.verdict}</span>
                </div>
                <h3>{t.spec.slice(0, 110)}{t.spec.length > 110 ? "..." : ""}</h3>
                <div className="task-meta" style={{marginTop:".75rem"}}>
                  <span>Requester {shortAddr(t.requester)}</span>
                  <span>Worker {shortAddr(t.worker)}</span>
                  <span>Reward {formatWei(t.reward)} GEN</span>
                </div>
              </div>
              <div className="btn btn-secondary">View</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
