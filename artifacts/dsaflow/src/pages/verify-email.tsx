import { useEffect, useRef, useState } from 'react';
import { Link, useSearch } from 'wouter';
import { AuthLayout } from '@/components/auth/auth-layout';
import { describeAuthError, useAuth } from '@/lib/auth-context';
import { verifyEmail } from '@workspace/api-client-react';

export default function VerifyEmail() {
  const token = new URLSearchParams(useSearch()).get('token') ?? '';
  const { retrySessionCheck } = useAuth();
  const [status, setStatus] = useState<'working' | 'done' | 'failed'>(token ? 'working' : 'failed');
  const [error, setError] = useState('');
  const sent = useRef(false); // the link must be used once from the page's point of view, even under React's double-mount

  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    verifyEmail({ token })
      .then(() => { setStatus('done'); void retrySessionCheck(); })
      .catch((err) => { setError(describeAuthError(err)); setStatus('failed'); });
  }, [token, retrySessionCheck]);

  return (
    <AuthLayout
      eyebrow="Email"
      title={status === 'done' ? 'Email confirmed.' : status === 'failed' ? "Couldn't confirm this email." : 'Confirming…'}
      subtitle={status === 'done' ? 'Thanks — your address is verified.' : status === 'failed' ? 'The link may have expired. Log in and request a fresh one from your profile.' : 'One moment.'}
      footer={<Link href="/">Go to DSAFlow</Link>}
    >
      {status === 'done' && <p className="visualizer-notice" role="status" data-testid="status-verify-done">Your email is verified.</p>}
      {status === 'failed' && <p className="visualizer-notice" role="alert" data-testid="status-verify-error">{error || 'This link is missing its token.'}</p>}
    </AuthLayout>
  );
}
