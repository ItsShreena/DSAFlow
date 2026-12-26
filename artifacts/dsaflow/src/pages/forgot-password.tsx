import { useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { Mail } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { describeAuthError } from '@/lib/auth-context';
import { forgotPassword } from '@workspace/api-client-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);
    try {
      await forgotPassword({ email });
      // The server answers the same way whether or not the account exists, so we do too.
      setSent(true);
    } catch (err) {
      setError(describeAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account recovery"
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to choose a new one."
      footer={<Link href="/login" data-testid="link-back-to-login">Back to log in</Link>}
    >
      {sent ? (
        <p className="visualizer-notice" role="status" data-testid="status-forgot-sent">
          If an account exists for <strong>{email}</strong>, a reset link is on its way. The link expires in one hour. Check your spam folder if it doesn't arrive.
        </p>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="visualizer-input-label" htmlFor="forgot-email">Email
            <div className="search-wrap"><Mail size={15} /><input id="forgot-email" className="search-input" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} data-testid="input-forgot-email" /></div>
          </label>
          {error && <p className="visualizer-notice" role="alert" data-testid="status-forgot-error">{error}</p>}
          <button type="submit" className="button-primary auth-submit" disabled={isSubmitting} data-testid="button-forgot-submit">{isSubmitting ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
    </AuthLayout>
  );
}
