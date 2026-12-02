import { useState } from "react";
import { Bug, Copy, X } from "lucide-react";
import { CONTRACT_ADDRESS, STUDIONET_CHAIN_ID } from "../lib/contract";

export default function BugButton() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const report = () => {
    const diag = {
      app: "Attestify Compute",
      url: window.location.href,
      time: new Date().toISOString(),
      userAgent: navigator.userAgent,
      contract: CONTRACT_ADDRESS,
      chainId: STUDIONET_CHAIN_ID,
      network: "studionet",
    };
    return `## Bug Report\n\nDescribe what happened:\n\n- \n\n## Diagnostics\n\`\`\`json\n${JSON.stringify(diag, null, 2)}\n\`\`\`\n`;
  };

  const copy = async () => {
    await navigator.clipboard.writeText(report());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
      <button className="bug-btn" aria-label="Report bug" onClick={() => setOpen((v) => !v)}>
        {open ? <X size={20} /> : <Bug size={20} />}
      </button>
      {open && (
        <div className="bug-panel glass">
          <h4>Found a bug?</h4>
          <p>Copy diagnostics and include what you were doing, the wallet, and any tx hash/error.</p>
          <div className="bug-actions">
            <button className="btn btn-secondary" onClick={copy}><Copy size={16} /> {copied ? "Copied" : "Copy report"}</button>
            <a className="btn btn-secondary" href="https://github.com/genlayerlabs/genlayer-js/issues" target="_blank" rel="noreferrer">GenLayerJS issues</a>
          </div>
        </div>
      )}
    </>
  );
}
