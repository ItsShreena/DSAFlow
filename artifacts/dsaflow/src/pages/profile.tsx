
import { useState, type FormEvent } from 'react';
import { useLocation } from 'wouter';
import { Check, LockKeyhole, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useRemoteProgress } from '@/hooks/use-remote-progress';
import { computeDashboardStats } from '@/lib/progress-selectors';
import { usePreferences, WEEKLY_GOAL_RANGE } from '@/lib/preferences';
import { getInitials } from '@/lib/utils';
import { useChangePassword } from '@workspace/api-client-react';

export default function Profile() {
  const { user, logout } = useAuth();
  const { progress } = useRemoteProgress();
  const stats = computeDashboardStats(progress);
  const { preferences, update } = usePreferences(user?.id);
  const [, navigate] = useLocation();

  const passwordMutation = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [profileDetailsOpen, setProfileDetailsOpen] = useState(false);

  const handlePasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordNotice('');
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setPasswordError('Password must contain between 8 and 128 characters.');
      return;
    }

    try {
      await passwordMutation.mutateAsync({
        data: { currentPassword, newPassword },
      });
      setPasswordNotice('Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : 'Unable to change password. Please try again.',
      );
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Account</p>
          <h1 className="page-title">Your study profile.</h1>
          <p className="page-subtitle">
            Manage your account, security and learning preferences.
          </p>
        </div>
      </div>

      <div className="profile-grid">
        <section className="card profile-card" data-testid="card-user-profile">
          <div className="profile-large-avatar">
            {user ? getInitials(user.name) : '··'}
          </div>
          <h2 data-testid="text-profile-name">{user?.name ?? 'Loading…'}</h2>
          <p data-testid="text-profile-email">{user?.email ?? ''}</p>

          <div className="profile-mini-stats">
            <div><strong>{stats.totalSolved}</strong><span>solved</span></div>
            <div><strong>{stats.overallProgressPercent}%</strong><span>mastery</span></div>
            <div><strong>{stats.currentStreak}</strong><span>day streak</span></div>
          </div>

          <button
            type="button"
            className="button-secondary"
            style={{ marginTop: 22, width: '100%' }}
            onClick={() => setProfileDetailsOpen((open) => !open)}
            data-testid="button-edit-profile"
            aria-expanded={profileDetailsOpen}
          >
            <UserRound size={14} />
            {profileDetailsOpen ? 'Hide account details' : 'View account details'}
          </button>

          {profileDetailsOpen && (
            <div className="settings-list" style={{ marginTop: 16 }}>
              <div className="setting-row">
                <strong>Name</strong>
                <span>{user?.name ?? 'Unavailable'}</span>
              </div>
              <div className="setting-row">
                <strong>Email</strong>
                <span>{user?.email ?? 'Unavailable'}</span>
              </div>
            </div>
          )}
        </section>

        <section className="card card-pad" data-testid="card-account-settings">
          <div className="section-heading">
            <div>
              <h2>Learning preferences</h2>
              <p>These settings are saved on this device for your account.</p>
            </div>
            <ShieldCheck size={17} className="muted" />
          </div>

          <div className="settings-list">
            <div className="setting-row">
              <div>
                <strong>Compact problem rows</strong>
                <small>Fit more practice context on screen.</small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.compactRows}
                aria-label="Compact problem rows"
                className={`toggle ${preferences.compactRows ? 'on' : ''}`}
                onClick={() => update({ compactRows: !preferences.compactRows })}
                data-testid="toggle-compact-rows"
              />
            </div>

            <div className="setting-row">
              <div>
                <strong>Weekly learning goal</strong>
                <small>Problems to solve every 7 days.</small>
              </div>
              <select
                value={preferences.weeklyGoal}
                onChange={(event) => update({ weeklyGoal: Number(event.target.value) })}
                data-testid="select-weekly-goal"
                aria-label="Weekly learning goal"
              >
                {Array.from(
                  { length: WEEKLY_GOAL_RANGE.max - WEEKLY_GOAL_RANGE.min + 1 },
                  (_, index) => WEEKLY_GOAL_RANGE.min + index,
                ).map((goal) => (
                  <option key={goal} value={goal}>
                    {goal} problems
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="card card-pad" data-testid="card-password-settings">
          <div className="section-heading">
            <div>
              <h2>Change password</h2>
              <p>Update your account password securely.</p>
            </div>
            <LockKeyhole size={17} className="muted" />
          </div>

          <form
            onSubmit={handlePasswordChange}
            data-testid="form-change-password"
            className="settings-list"
          >
            <label className="setting-row">
              <span>Current password</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                data-testid="input-current-password"
              />
            </label>

            <label className="setting-row">
              <span>New password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                data-testid="input-new-password"
              />
            </label>

            <label className="setting-row">
              <span>Confirm new password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                data-testid="input-confirm-password"
              />
            </label>

            {passwordError && (
              <p role="alert">{passwordError}</p>
            )}

            {passwordNotice && (
              <p role="status">{passwordNotice}</p>
            )}

            <button
              type="submit"
              className="button-primary"
              disabled={passwordMutation.isPending}
            >
              {passwordMutation.isPending ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </section>

        <section className="card card-pad" data-testid="card-account-details">
          <div className="section-heading">
            <div>
              <h2>Account session</h2>
              <p>Sign out when you finish studying on this device.</p>
            </div>
            <LogOut size={17} className="muted" />
          </div>

          <button
            type="button"
            className="button-secondary"
            onClick={handleLogout}
            data-testid="button-profile-logout"
          >
            <LogOut size={14} />
            Log out
          </button>
        </section>

        <section className="card card-pad" data-testid="card-execution-notice">
          <div className="section-heading">
            <div>
              <h2>Practice execution</h2>
              <p>Practice runs are simulated</p>
            </div>
          </div>
          <p>Practice runs are simulated. They are not executed by a production code judge.</p>
        </section>
      </div>
    </div>
  );
}
