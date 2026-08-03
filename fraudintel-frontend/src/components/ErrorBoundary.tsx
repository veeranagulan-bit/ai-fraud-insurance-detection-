import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('FraudIntel UI crashed:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-navy-950 px-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-400">
            <AlertTriangle size={26} />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-white">Something went wrong on this page</h1>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              An unexpected error occurred while rendering this view. This has been logged to the console.
            </p>
            <p className="mt-1 max-w-md truncate text-xs text-slate-600">{this.state.error.message}</p>
          </div>
          <button
            onClick={() => { this.setState({ error: null }); window.location.href = '/'; }}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white"
          >
            <RefreshCw size={15} /> Back to dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
