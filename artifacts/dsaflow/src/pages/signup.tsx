import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { Lock, Mail, UserPlus, UserRound } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { describeAuthError, useAuth } from '@/lib/auth-context';

export default function Signup() {
  const { signup } = useAuth();
  const [, navigate] = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await signup(name, email, password);
      const redirect = window.sessionStorage.getItem('dsaflow-redirect');
      window.sessionStorage.removeItem('dsaflow-redirect');
      const isSafeInternalPath = redirect && redirect.startsWith('/') && !redirect.startsWith('//');
      navigate(isSafeInternalPath ? redirect : '/');
    } catch (err) {
      setError(describeAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Get started"
      title="Create your account."
      subtitle="Track solved problems, streaks, and mastery across every topic."
      footer={<>Already have an account? <Link href="/login" data-testid="link-go-login">Log in</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="visualizer-input-label" htmlFor="signup-name">Name
          <div className="search-wrap"><UserRound size={15} /><input id="signup-name" className="search-input" type="text" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} data-testid="input-signup-name" /></div>
        </label>
        <label className="visualizer-input-label" htmlFor="signup-email">Email
          <div className="search-wrap"><Mail size={15} /><input id="signup-email" className="search-input" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} data-testid="input-signup-email" /></div>
        </label>
        <label className="visualizer-input-label" htmlFor="signup-password">Password
          <div className="search-wrap"><Lock size={15} /><input id="signup-password" className="search-input" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} data-testid="input-signup-password" /></div>
        </label>
        <p className="auth-hint">At least 8 characters.</p>
        {error && <p className="visualizer-notice" data-testid="status-signup-error">{error}</p>}
        <button type="submit" className="button-primary auth-submit" disabled={isSubmitting} data-testid="button-signup-submit">
          <UserPlus size={14} /> {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
