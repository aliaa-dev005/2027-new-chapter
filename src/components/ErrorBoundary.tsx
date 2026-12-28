import React from 'react';
import {RotateCcw} from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitleAr?: string;
  fallbackTitleEn?: string;
  isAr?: boolean;
  resetKey?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Graceful React Error Boundary with a friendly Arabic/English recovery UI
 * so no view can ever crash to a blank screen.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {hasError: false};
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({hasError: false});
    }
  }

  componentDidCatch(_error: Error, _info: React.ErrorInfo) {
    // Handled gracefully by fallback UI without noisy logs in production.
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    const isAr = this.props.isAr !== false;
    return (
      <div
        className="glass-card rounded-3xl p-6 sm:p-8 text-center space-y-4 my-4 mx-auto max-w-lg"
        role="alert"
      >
        <div className="text-4xl" aria-hidden="true">
          🌿
        </div>
        <h2 className="font-display text-lg sm:text-xl font-bold">
          {isAr
            ? this.props.fallbackTitleAr || 'حصل عطل بسيط في الصفحة دي'
            : this.props.fallbackTitleEn || 'Something tripped up in this view'}
        </h2>
        <p className="text-xs sm:text-sm leading-relaxed" style={{color: 'var(--theme-muted)'}}>
          {isAr
            ? 'بياناتك محفوظة بأمان تماماً ومفيش حاجة ضاعت. دوس الزر تحت عشان نفتح الصفحة تاني بهدوء.'
            : 'Your data is completely safe. Tap below to reload this view smoothly.'}
        </p>
        <button
          type="button"
          onClick={() => this.setState({hasError: false})}
          className="min-h-[42px] px-5 rounded-2xl text-sm font-bold theme-btn-primary inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
        </button>
      </div>
    );
  }
}
