import { Link } from 'wouter';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="page-content">
      <div className="card empty-state" data-testid="empty-not-found">
        <Compass size={26} />
        <strong>Page not found</strong>
        <p>That route doesn't exist — it may have moved, or the link was mistyped.</p>
        <Link href="/" className="button-primary" data-testid="link-not-found-home">
          <ArrowLeft size={14} /> Back to dashboard
        </Link>
      </div>
    </div>
  );
}
