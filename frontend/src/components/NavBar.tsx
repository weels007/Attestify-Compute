import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { Check, ChevronDown, Copy, LogOut } from "lucide-react";
import { shortAddr } from "../lib/contract";

function walletLabel(name?: string) {
  if (!name || name === "Injected") return "Browser wallet";
  return name;
}

function WalletMenu() {
  const { address, isConnected, connector } = useAccount();
  const { connect, connectors, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const wallets = useMemo(() => {
    const seen = new Set<string>();
    return connectors.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  }, [connectors]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggleMenu = () => {
    if (open) {
      setCopied(false);
      setConnectingId(null);
    }
    setOpen(!open);
  };

  const copyAddress = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  if (isConnected && address) {
    return (
      <div className="wallet-wrap" ref={wrapRef}>
        <button
          type="button"
          className="btn btn-secondary wallet-trigger"
          aria-haspopup="true"
          aria-expanded={open}
          onClick={toggleMenu}
          title={address}
        >
          <span className="wallet-live" aria-hidden="true" />
          {shortAddr(address)}
          <ChevronDown size={15} className="wallet-caret" />
        </button>
        {open && (
          <div className="wallet-menu" data-open="true">
            <div className="wallet-hint">{walletLabel(connector?.name)} · Studionet</div>
            <button type="button" className="wallet-row" onClick={copyAddress}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span className="wallet-meta">
                <b>{copied ? "Address copied" : "Copy address"}</b>
                <span className="mono">{shortAddr(address)}</span>
              </span>
            </button>
            <div className="wallet-sep" role="separator" />
            <button
              type="button"
              className="wallet-row wallet-row--danger"
              onClick={() => {
                disconnect();
                setOpen(false);
              }}
            >
              <LogOut size={16} />
              <span className="wallet-meta">
                <b>Disconnect</b>
                <span>End this wallet session</span>
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="wallet-wrap" ref={wrapRef}>
      <button
        type="button"
        className="btn btn-primary wallet-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={toggleMenu}
        disabled={isPending}
      >
        {isPending ? "Connecting..." : "Connect wallet"}
        <ChevronDown size={15} className="wallet-caret" />
      </button>
      {open && (
        <div className="wallet-menu" data-open="true">
          <div className="wallet-hint">Wallets found in this browser</div>
          {wallets.map((c) => (
            <button
              key={c.id}
              type="button"
              className="wallet-row"
              onClick={() => {
                setConnectingId(c.id);
                connect({ connector: c }, { onSuccess: () => setOpen(false) });
              }}
            >
              {c.icon ? (
                <img className="wallet-icon" src={c.icon} alt="" width={26} height={26} />
              ) : (
                <span className="wallet-icon wallet-icon--fallback" aria-hidden="true">
                  {walletLabel(c.name).slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="wallet-meta">
                <b>{walletLabel(c.name)}</b>
                <span>{c.type === "injected" ? "Browser extension" : "Injected provider"}</span>
              </span>
              {isPending && connectingId === c.id ? <span className="wallet-tag">waiting</span> : null}
            </button>
          ))}
          {wallets.length === 0 ? (
            <div className="wallet-hint">No injected wallet detected. Install Rabby or MetaMask and reload.</div>
          ) : null}
          {error ? <div className="wallet-hint wallet-hint--error">{error.message.split("\n")[0]}</div> : null}
        </div>
      )}
    </div>
  );
}

export default function NavBar() {
  const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link${isActive ? " active" : ""}`;

  return (
    <header className="nav">
      <div className="container nav-inner">
        <NavLink to="/" className="brand">
          <img
            src="/favicon.svg"
            alt="Attestify Compute logo"
            className="brand-mark"
            style={{ padding: 2, background: "transparent", boxShadow: "none" }}
          />
          <span>Attestify Compute</span>
        </NavLink>
        <nav className="nav-links">
          <NavLink to="/" className={linkClass} end>
            Home
          </NavLink>
          <NavLink to="/tasks" className={linkClass}>
            Tasks
          </NavLink>
          <NavLink to="/create" className={linkClass}>
            Create
          </NavLink>
          <WalletMenu />
        </nav>
      </div>
    </header>
  );
}