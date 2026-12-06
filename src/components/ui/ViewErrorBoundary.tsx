import { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw, BookOpen } from "lucide-react";

interface Props {
  children: ReactNode;
  viewName?: string;
  onFallbackToEditor?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ViewErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ViewErrorBoundary caught an error:", error, errorInfo);
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public handleBackToEditor = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onFallbackToEditor) {
      this.props.onFallbackToEditor();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 select-none">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-md text-center space-y-4">
            <div className="inline-flex p-3 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-8 h-8" />
            </div>
            
            <h2 className="text-lg font-bold">
              {this.props.viewName ? `Fehler in Ansicht: ${this.props.viewName}` : "Ansicht konnte nicht geladen werden"}
            </h2>
            
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {this.state.error?.message || "Ein unerwarteter Fehler ist beim Rendern dieser Ansicht aufgetreten."}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Erneut versuchen
              </button>
              
              {this.props.onFallbackToEditor && (
                <button
                  type="button"
                  onClick={this.handleBackToEditor}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer shadow-xs"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Zurück zum Editor
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
