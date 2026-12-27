import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while loading Recall Buddy.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        if (parsed.error.toLowerCase().includes('quota exceeded')) {
          readable = 'Daily database quota exceeded. Quota resets at midnight Pacific time.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          readable = 'Please sign in with a verified Google account to access your saved contacts.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      if (error.message) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error): void {
    console.error('Recall Buddy boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-6 flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-full bg-error-container text-error flex items-center justify-center">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-xl font-semibold text-on-surface">
                Unable to display contacts
              </h1>
              <p className="font-body text-sm text-on-surface-variant">
                {this.state.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2.5 font-label text-sm font-semibold hover:bg-on-primary-container transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
