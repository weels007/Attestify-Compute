import { Routes, Route } from "react-router-dom";
import NavBar from "./components/NavBar";
import BugButton from "./components/BugButton";
import ErrorBoundary from "./components/ErrorBoundary";
import Landing from "./pages/Landing";
import Tasks from "./pages/Tasks";
import CreateTask from "./pages/CreateTask";
import TaskDetail from "./pages/TaskDetail";

function NotFound() {
  return <div className="page"><div className="container"><div className="notice">Page not found.</div></div></div>;
}

export default function App() {
  return (
    <div className="app-shell">
      <NavBar />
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
        <div className="container">Attestify Compute · GenLayer Studionet · Wallet connection via EIP-6963 injected providers.</div>
      </footer>
      <BugButton />
    </div>
  );
}
