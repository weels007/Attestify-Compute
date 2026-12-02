import { Routes, Route } from "react-router-dom";
import NavBar from "./components/NavBar";
import BugButton from "./components/BugButton";
import ErrorBoundary from "./components/ErrorBoundary";
import Landing from "./pages/Landing";
import Tasks from "./pages/Tasks";
import CreateTask from "./pages/CreateTask";
import TaskDetail from "./pages/TaskDetail";
import { walletConnectConfigured } from "./lib/wagmi";

function NotFound() {
  return <div className="page"><div className="container"><div className="notice">Page not found.</div></div></div>;
}

export default function App() {
  return (
    <div className="app-shell">
      <NavBar />
      {!walletConnectConfigured && (
        <div className="container" style={{marginTop:"1rem"}}>
          <div className="notice">WalletConnect project ID is not configured. Injected wallets work, but to enable 69+ EVM wallets set <span className="mono">VITE_WALLETCONNECT_PROJECT_ID</span> and allowlist your domain in Reown/WalletConnect Cloud.</div>
        </div>
      )}
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/tasks/:id" element={<TaskDetail />} />
          <Route path="/create" element={<CreateTask />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ErrorBoundary>
      <footer className="footer">
        <div className="container">Attestify Compute · GenLayer Studionet · Wallets supported via RainbowKit/EVM connectors.</div>
      </footer>
      <BugButton />
    </div>
  );
}
