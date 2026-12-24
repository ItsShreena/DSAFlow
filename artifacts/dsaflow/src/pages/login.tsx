import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { Lock, LogIn, Mail } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { describeAuthError, useAuth } from '@/lib/auth-context';

export default function Login() {
  const { login } = useAuth();
  const [, navigate] = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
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
      eyebrow="Welcome back"
      title="Log in to DSAFlow."
      subtitle="Pick up your progress exactly where you left off."
      footer={<>New here? <Link href="/signup" data-testid="link-go-signup">Create an account</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="visualizer-input-label" htmlFor="login-email">Email
          <div className="search-wrap"><Mail size={15} /><input id="login-email" className="search-input" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} data-testid="input-login-email" /></div>
        </label>
        <label className="visualizer-input-label" htmlFor="login-password">Password
          <div className="search-wrap"><Lock size={15} /><input id="login-password" className="search-input" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} data-testid="input-login-password" /></div>
        </label>
        {error && <p className="visualizer-notice" data-testid="status-login-error">{error}</p>}
        <button type="submit" className="button-primary auth-submit" disabled={isSubmitting} data-testid="button-login-submit">
          <LogIn size={14} /> {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  );
}
