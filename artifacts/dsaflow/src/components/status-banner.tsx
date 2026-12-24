import { AlertTriangle, Loader2 } from 'lucide-react';

type StatusBannerProps = {
  tone: 'loading' | 'error';
  message: string;
  onRetry?: () => void;
};

/** A single, reusable inline banner for "data is loading" / "data failed to load" states. */
export function StatusBanner({ tone, message, onRetry }: StatusBannerProps) {
  return (
    <div className={`status-banner ${tone}`} role={tone === 'error' ? 'alert' : 'status'} data-testid={`status-banner-${tone}`}>
      {tone === 'error' ? <AlertTriangle size={14} /> : <Loader2 size={14} className="ai-spin" />}
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="button-quiet" onClick={onRetry} data-testid="button-status-retry">
          Retry
        </button>
      )}
    </div>
  );
}
