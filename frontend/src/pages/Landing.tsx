import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Cpu, Scale, Wallet } from "lucide-react";
import { readTaskCount } from "../lib/genlayer";
import { CONTRACT_ADDRESS, EXPLORER_BASE, shortAddr } from "../lib/contract";

export default function Landing() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    readTaskCount().then(setCount).catch(() => setCount(null));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow"><Cpu size={14} /> GenLayer Adjudicated Compute</span>
            <h1>Proof of compute, settled on-chain.</h1>
            <p>
              Attestify Compute is a decentralized marketplace where requesters escrow rewards, workers submit public evidence of off-chain computation,
              and GenLayer validators adjudicate the result before settlement.
            </p>
            <div className="hero-actions">
              <Link to="/create" className="btn btn-primary">Create task <ArrowRight size={16} /></Link>
              <Link to="/tasks" className="btn btn-secondary">Explore tasks</Link>
              <a className="btn btn-secondary" href={`${EXPLORER_BASE}/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer">Contract</a>
            </div>
            <div className="stat-grid">
              <div className="stat glass"><div className="label">Live tasks</div><div className="value">{count ?? "—"}</div></div>
              <div className="stat glass"><div className="label">Network</div><div className="value">Studionet</div></div>
              <div className="stat glass"><div className="label">Wallets</div><div className="value">69+ EVM</div></div>
            </div>
          </div>
          <div className="hero-panel glass">
            <div className="eyebrow" style={{marginBottom:"1rem"}}>On-chain contract</div>
            <h3 style={{fontSize:"1.6rem", marginBottom:".75rem"}}>Transparent adjudication flow</h3>
            <p className="muted" style={{marginTop:0}}>Every task moves through explicit states: OPEN → SUBMITTED → APPROVED/REJECTED → PAYMENT_PENDING → PAID.</p>
            <div className="notice" style={{marginTop:"1rem"}}>
              <div className="kv"><div className="k">Contract</div><div className="v mono">{shortAddr(CONTRACT_ADDRESS)}</div></div>
              <div className="kv"><div className="k">Read</div><div className="v">Task count, task details, verdicts</div></div>
              <div className="kv"><div className="k">Write</div><div className="v">Create, submit, resolve, claim, finalize, cancel, refund</div></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">How it works</span>
              <h2 style={{fontSize:"clamp(2rem,4vw,3rem)", marginTop:"1rem"}}>Trust the process, not the promise.</h2>
            </div>
            <p>Public evidence, validator consensus, and explicit on-chain state transitions.</p>
          </div>
          <div className="cards">
            <div className="card glass">
              <div className="icon-chip"><Wallet size={20} /></div>
              <h3>Escrowed request</h3>
              <p>Requesters create tasks with a spec, deadline, assigned worker, and GEN escrow reward.</p>
            </div>
            <div className="card glass">
              <div className="icon-chip"><Scale size={20} /></div>
              <h3>LLM adjudication</h3>
              <p>Validators fetch public evidence and evaluate it against the spec using GenLayer equivalence.</p>
            </div>
            <div className="card glass">
              <div className="icon-chip"><ShieldCheck size={20} /></div>
              <h3>Guarded settlement</h3>
              <p>Approved work moves to payment pending; workers claim/finalize, and refunds have safety guards.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
