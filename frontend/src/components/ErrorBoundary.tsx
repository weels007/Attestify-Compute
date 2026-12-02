import { Component, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean; message?: string };

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };
  static getDerivedStateFromError(error: any) {
    return { hasError: true, message: error?.message || String(error) };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="page"><div className="container"><div className="notice error">
          <strong>UI error.</strong> {this.state.message}
          <div style={{marginTop:".75rem"}}><button className="btn btn-secondary" onClick={() => location.reload()}>Reload</button></div>
        </div></div></div>
      );
    }
    return this.props.children;
  }
}
