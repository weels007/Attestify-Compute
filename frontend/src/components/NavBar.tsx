import { NavLink } from "react-router-dom";
import { ConnectButton } from "@rainbow-me/rainbowkit";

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
          <ConnectButton chainStatus="icon" showBalance={false} />
        </nav>
      </div>
    </header>
  );
}
