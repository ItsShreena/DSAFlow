import { useState, type FormEvent } from 'react';
import { Link, useSearch } from 'wouter';
import { Lock } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { describeAuthError } from '@/lib/auth-context';
import { resetPassword } from '@workspace/api-client-react';

export default function ResetPassword() {
  const token = new URLSearchParams(useSearch()).get('token') ?? '';
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError('');
    if (newPassword !== confirm) { setError('The two passwords do not match.'); return; }
    setIsSubmitting(true);
    try {
      await resetPassword({ token, newPassword });
      setDone(true);
    } catch (err) {
      setError(describeAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout eyebrow="Account recovery" title="This link isn't complete." subtitle="Open the link from your email exactly as it was sent." footer={<Link href="/forgot-password">Request a new link</Link>}>
        <p className="visualizer-notice" role="alert" data-testid="status-reset-missing-token">The reset link is missing its token.</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Account recovery"
      title={done ? 'Password changed.' : 'Choose a new password.'}
      subtitle={done ? 'You can now log in with your new password.' : 'At least 8 characters. This link works once.'}
      footer={<Link href="/login">Back to log in</Link>}
    >
      {done ? (
        <p className="visualizer-notice" role="status" data-testid="status-reset-done">Your password was changed, and you've been signed out everywhere. <Link href="/login">Log in</Link></p>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="visualizer-input-label" htmlFor="reset-password">New password
            <div className="search-wrap"><Lock size={15} /><input id="reset-password" className="search-input" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} data-testid="input-reset-password" /></div>
          </label>
          <label className="visualizer-input-label" htmlFor="reset-confirm">Confirm new password
            <div className="search-wrap"><Lock size={15} /><input id="reset-confirm" className="search-input" type="password" autoComplete="new-password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} data-testid="input-reset-confirm" /></div>
          </label>
          {error && <p className="visualizer-notice" role="alert" data-testid="status-reset-error">{error}</p>}
          <button type="submit" className="button-primary auth-submit" disabled={isSubmitting} data-testid="button-reset-submit">{isSubmitting ? 'Saving…' : 'Set new password'}</button>
        </form>
      )}
    </AuthLayout>
  );
}
