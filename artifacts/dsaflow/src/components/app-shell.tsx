import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { BarChart3, BookOpen, ChevronRight, Code2, Flame, LayoutDashboard, LogOut, Menu, Moon, Network, Settings2, Sun, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { getInitials } from '@/lib/utils';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/learn', label: 'Learn', icon: BookOpen },
  { href: '/practice', label: 'Practice', icon: Code2 },
  { href: '/visualize', label: 'Visualize', icon: Network },
  { href: '/progress', label: 'Progress', icon: BarChart3 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('dsaflow-theme') === 'dark');
  const { user, logout } = useAuth();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('dsaflow-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`} data-testid="sidebar-navigation">
        <div className="brand">
          <div className="brand-mark">D/</div>
          <div className="brand-name">DSA<span>Flow</span></div>
          <button className="icon-btn" style={{ marginLeft: 'auto', color: 'hsl(var(--sidebar-foreground))' }} onClick={() => setMenuOpen(false)} data-testid="button-close-menu" aria-label="Close menu"><X size={17} /></button>
        </div>
        <div className="nav-label">Workspace</div>
        <nav className="nav-list" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.href === '/' ? location === '/' : location === item.href || location.startsWith(`${item.href}/`);
            return <Link href={item.href} key={item.href} className={`nav-link ${active ? 'nav-link-active' : ''}`} onClick={() => setMenuOpen(false)} data-testid={`link-nav-${item.label.toLowerCase()}`}><Icon size={17} strokeWidth={active ? 2.3 : 1.8} /><span>{item.label}</span></Link>;
          })}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <strong><Flame size={13} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />Keep the chain going</strong>
          <p>Your next focused session is all it takes to make today count.</p>
        </div>
        <Link href="/profile" className="sidebar-footer" data-testid="link-nav-profile">
          <div className="avatar">{user ? getInitials(user.name) : '··'}</div>
          <div><strong>{user?.name ?? 'Loading…'}</strong><small>{user?.email ?? ''}</small></div>
          <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: .5 }} />
        </Link>
      </aside>
      <div className="main-wrap">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="mobile-menu-btn" onClick={() => setMenuOpen(true)} data-testid="button-open-menu" aria-label="Open menu"><Menu size={19} /></button>
            <span className="topbar-context" data-testid="text-workspace-context">Interview prep / 2025</span>
          </div>
          <div className="topbar-actions">
            <Link href="/profile" className="icon-btn" data-testid="link-profile-settings" aria-label="Profile settings"><Settings2 size={17} /></Link>
            <button className="icon-btn" onClick={() => setDark((value) => !value)} data-testid="button-toggle-theme" aria-label="Toggle light and dark mode">{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
            <button className="icon-btn" onClick={handleLogout} data-testid="button-logout" aria-label="Log out"><LogOut size={17} /></button>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}