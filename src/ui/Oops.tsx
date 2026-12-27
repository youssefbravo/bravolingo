/* Shown instead of a blank page if a screen breaks. Progress is already saved. */
import { Component, type ReactNode } from "react";

export class Oops extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="oops">
        <h1>Something went wrong</h1>
        <p>Your progress is saved. Open the app again to go on.</p>
        <button className="btn btn-primary btn-big" onClick={() => location.reload()}>Open again</button>
      </main>
    );
  }
}
