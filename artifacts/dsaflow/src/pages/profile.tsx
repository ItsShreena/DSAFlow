import { useState } from 'react';
import { Bell, Check, CircleHelp, LockKeyhole, Mail, Save, ShieldCheck, UserRound } from 'lucide-react';

export default function Profile() {
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState('');
  const [settings, setSettings] = useState({ reminders: true, weekly: true, compact: false });
  const toggle = (key: keyof typeof settings) => setSettings((current) => ({ ...current, [key]: !current[key] }));
  const save = () => { setSaved(true); window.setTimeout(() => setSaved(false), 1800); };
  return <div className="page-content">
    <div className="page-heading"><div><p className="eyebrow">Account</p><h1 className="page-title">Your study profile.</h1><p className="page-subtitle">Keep your plan personal, your preferences practical, and your focus protected.</p></div><button className="button-primary" onClick={save} data-testid="button-save-profile">{saved ? <><Check size={14} /> Saved</> : <><Save size={14} /> Save changes</>}</button></div>
    {notice && <div className="card" style={{ padding: '11px 14px', marginBottom: 16, color: 'hsl(var(--primary))', fontSize: 12 }} data-testid="status-profile-notice">{notice}</div>}
    <div className="profile-grid">
      <section className="card profile-card" data-testid="card-user-profile"><div className="profile-large-avatar">AK</div><h2>Arjun Kumar</h2><p>arjun.kumar@university.edu</p><div className="profile-mini-stats"><div><strong>42</strong><span>solved</span></div><div><strong>68%</strong><span>mastery</span></div><div><strong>7</strong><span>day streak</span></div></div><button className="button-secondary" style={{ marginTop: 22, width: '100%' }} onClick={() => setNotice('Profile editing is ready for your next account update.')} data-testid="button-edit-profile"><UserRound size={14} /> Edit profile</button></section>
      <section className="card card-pad" data-testid="card-account-settings"><div className="section-heading"><div><h2>Preferences</h2><p>Small settings that keep your rhythm yours.</p></div><ShieldCheck size={17} className="muted" /></div><div className="settings-list">
        <div className="setting-row"><div><strong>Daily practice reminders</strong><small>Get a nudge at your chosen study time.</small></div><button className={`toggle ${settings.reminders ? 'on' : ''}`} onClick={() => toggle('reminders')} data-testid="toggle-practice-reminders" aria-label="Toggle daily practice reminders" /></div>
        <div className="setting-row"><div><strong>Weekly progress recap</strong><small>A short summary every Sunday evening.</small></div><button className={`toggle ${settings.weekly ? 'on' : ''}`} onClick={() => toggle('weekly')} data-testid="toggle-weekly-recap" aria-label="Toggle weekly progress recap" /></div>
        <div className="setting-row"><div><strong>Compact problem rows</strong><small>Fit more practice context on screen.</small></div><button className={`toggle ${settings.compact ? 'on' : ''}`} onClick={() => toggle('compact')} data-testid="toggle-compact-rows" aria-label="Toggle compact problem rows" /></div>
      </div></section>
      <section className="card card-pad" data-testid="card-account-details"><div className="section-heading"><div><h2>Account details</h2><p>Used only to personalize your learning space.</p></div><LockKeyhole size={17} className="muted" /></div><div className="settings-list"><div className="setting-row"><div style={{ display: 'flex', gap: 10 }}><Mail size={16} className="muted" /><div><strong>Email address</strong><small>arjun.kumar@university.edu</small></div></div><button className="button-quiet" onClick={() => setNotice('Email changes will be available in account settings soon.')} data-testid="button-change-email">Change</button></div><div className="setting-row"><div style={{ display: 'flex', gap: 10 }}><Bell size={16} className="muted" /><div><strong>Study goal</strong><small>5 focused hours per week</small></div></div><button className="button-quiet" onClick={() => setNotice('Your current goal is 5 focused hours per week.')} data-testid="button-edit-study-goal">Edit</button></div></div></section>
      <section className="card card-pad" data-testid="card-support"><div className="section-heading"><div><h2>Need a hand?</h2><p>Find your bearings without leaving your flow.</p></div><CircleHelp size={17} className="muted" /></div><button className="button-secondary" onClick={() => setNotice('Help center content will be available in the next release.')} data-testid="button-open-help">Open help center</button></section>
    </div>
  </div>;
}