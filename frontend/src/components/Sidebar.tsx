'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import {
  BookOpen, LayoutDashboard, Code2, Bookmark,
  Trophy, LogOut, ChevronRight, Zap,
} from 'lucide-react';

const links = [
  { href: '/dashboard',   label: 'Dashboard',   icon: LayoutDashboard },
  { href: '/subjects',    label: 'Subjects',    icon: BookOpen },
  { href: '/practice',   label: 'Practice',    icon: Zap },
  { href: '/playground', label: 'Playground',  icon: Code2 },
  { href: '/bookmarks',  label: 'Bookmarks',   icon: Bookmark },
  { href: '/leaderboard',label: 'Leaderboard', icon: Trophy },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  return (
    <aside style={{
      width: '260px', flexShrink: 0,
      background: '#0a0a0a', borderRight: '1px solid #111',
      display: 'flex', flexDirection: 'column',
      position: 'fixed', top: 0, left: 0, bottom: 0,
      overflowY: 'auto', zIndex: 40,
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 20px 18px', borderBottom: '1px solid #111' }}>
        <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <div style={{ width: '32px', height: '32px', background: '#fff', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ color: '#000', fontWeight: 900, fontSize: '12px' }}>LF</span>
          </div>
          <span style={{ fontWeight: 700, color: '#fff', fontSize: '15px', letterSpacing: '-0.01em' }}>LearnWithFlow</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link key={href} href={href} style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '10px 12px', borderRadius: '8px',
              fontSize: '14px', fontWeight: active ? 600 : 500,
              textDecoration: 'none', transition: 'all 0.15s',
              background: active ? '#fff' : 'transparent',
              color: active ? '#000' : '#666',
            }}
              onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = '#111'; (e.currentTarget as HTMLElement).style.color = '#fff'; } }}
              onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#666'; } }}>
              <Icon size={16} />
              <span style={{ flex: 1 }}>{label}</span>
              {active && <ChevronRight size={13} />}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div style={{ padding: '10px', borderTop: '1px solid #111' }}>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '8px' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%',
              background: '#222', overflow: 'hidden', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {user.avatar_url
                ? <img src={user.avatar_url} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{user.name[0].toUpperCase()}</span>
              }
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</p>
              <p style={{ fontSize: '11px', color: '#444', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</p>
            </div>
            <button onClick={logout} title="Logout" style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#444', display: 'flex', padding: '4px', borderRadius: '4px',
              transition: 'color 0.15s',
            }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = '#f87171')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = '#444')}>
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
