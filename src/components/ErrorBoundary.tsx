/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  resetKey?: string | number | null;
  onRetry?: () => void;
  compact?: boolean;
}

interface State {
  hasError: boolean;
  error?: Error;
}

function isChunkLoadError(error?: Error): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.name === 'ChunkLoadError' ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('loading chunk')
  );
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && this.props.resetKey !== prevProps.resetKey) {
      this.setState({ hasError: false, error: undefined });
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('AyahPulse uncaught error:', error, errorInfo);
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: undefined });
    if (this.props.onRetry) {
      this.props.onRetry();
      return;
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const chunkError = isChunkLoadError(this.state.error);
      const isCompact = Boolean(this.props.compact);

      return (
        <div
          className={`w-full flex flex-col items-center justify-center p-6 text-center theme-canvas theme-text-primary ${
            isCompact ? 'min-h-[280px] rounded-2xl' : 'h-full min-h-[300px]'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl theme-accent-soft border flex items-center justify-center mb-4 text-2xl shadow-2xs">
            🕌
          </div>
          <h2 className="text-base sm:text-lg font-extrabold theme-text-primary mb-1">
            {chunkError ? 'Unable to load this section' : 'AyahPulse encountered an issue'}
          </h2>
          <p className="text-xs sm:text-sm theme-text-muted max-w-sm mb-4 leading-relaxed">
            {chunkError
              ? 'This view requires a network connection or a fresh reload. Check your connection and try again.'
              : "We've safely protected your session. Tap below to recover smoothly."}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={this.handleReset}
              className="min-h-[44px] px-5 py-2.5 theme-accent-bg font-bold text-xs rounded-xl shadow-xs cursor-pointer transition active:scale-95"
            >
              {this.props.onRetry ? 'Try Again' : 'Reload AyahPulse'}
            </button>
            {this.props.onRetry && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-4 py-2.5 theme-surface border font-semibold text-xs theme-text-secondary hover:theme-text-primary rounded-xl cursor-pointer transition"
              >
                Reload App
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
