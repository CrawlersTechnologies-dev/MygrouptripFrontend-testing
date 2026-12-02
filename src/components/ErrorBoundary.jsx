import React from "react";
import { Button } from "@/components/ui/button";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Application Error:", error);
    console.error(errorInfo);

    // Future:
    // Send error to Sentry / LogRocket / API
  }

  handleReload = () => {
    window.location.reload();
  };

  handleHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white p-6 font-sans">
          <div className="w-full max-w-lg rounded-[28px] border border-slate-200 bg-white p-8 text-center shadow-[0_24px_60px_rgba(15,23,42,0.12)]">

            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-orange-50">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FF5A2C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h.01" /></svg>
            </div>

            <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-slate-900">
              Something went wrong
            </h1>

            <p className="mt-3 text-slate-600">
              This page didn't load properly. Reloading usually fixes it.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mt-8 justify-center">

              <Button onClick={this.handleReload}>
                Reload Page
              </Button>

              <Button
                variant="outline"
                onClick={this.handleHome}
              >
                Go to homepage
              </Button>

            </div>

            {(process.env.NODE_ENV !== 'production') && this.state.error && (
              <pre className="mt-8 text-left bg-muted rounded-lg p-4 overflow-auto text-xs">
                {this.state.error.toString()}
              </pre>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}