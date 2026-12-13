import React from 'react';
import { Button } from './Button';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
          <div className="bg-white border border-line rounded-lg p-8 max-w-lg text-center space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet">
              Unexpected Error
            </p>
            <h1 className="text-2xl font-display font-bold text-ink">
              Something went wrong rendering this view
            </h1>
            <p className="text-sm text-[var(--grey)]">
              {this.state.error?.message || 'Please reload the page to try again.'}
            </p>
            <Button onClick={() => window.location.reload()}>Reload page</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
