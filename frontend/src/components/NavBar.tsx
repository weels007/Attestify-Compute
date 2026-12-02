import { NavLink } from "react-router-dom";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { shortAddr } from "../lib/contract";

function WalletButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected && address) {
    return (
      <button className="btn btn-secondary" onClick={() => disconnect()} title={address}>
        {shortAddr(address)}
      </button>
    );
  }

  const connector = connectors[0];
  return (
    <button
      className="btn btn-primary"
      onClick={() => connector && connect({ connector })}
      disabled={!connector || isPending}
    >
      {isPending ? "Connecting..." : "Connect Wallet"}
    </button>
  );
}

export default function NavBar() {
  const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? "active" : ""}`;
  return (
    <header className="nav">
      <div className="container nav-inner">
        <NavLink to="/" className="brand">
          <img src="/favicon.svg" alt="Attestify Compute logo" className="brand-mark" style={{padding: 2, background: "transparent", boxShadow: "none"}} />
          <span>Attestify Compute</span>
        </NavLink>
        <nav className="nav-links">
          <NavLink to="/" className={linkClass} end>Home</NavLink>
          <NavLink to="/tasks" className={linkClass}>Tasks</NavLink>
          <NavLink to="/create" className={linkClass}>Create</NavLink>
          <WalletButton />
        </nav>
      </div>
    </header>
  );
}
