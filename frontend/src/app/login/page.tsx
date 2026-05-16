'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const [tab, setTab] = useState<'login'|'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const { loginEmail, registerEmail, loginGoogle } = useAuth();
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (tab === 'register' && password.length < 8) {
      toast.error('Password must be at least 8 characters'); return;
    }
    setLoading(true);
    try {
      if (tab === 'login') await loginEmail(email, password);
      else await registerEmail(name, email, password);
      router.push('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Something went wrong');
    } finally { setLoading(false); }
  }

  async function handleGoogle() {
    setLoading(true);
    try {
      await loginGoogle();
      router.push('/dashboard');
    } catch (err: any) {
      const msg = err?.code || err?.response?.data?.error || err?.message || 'Google sign-in failed';
      toast.error(msg, { duration: 6000 });
    } finally { setLoading(false); }
  }

  const inp: React.CSSProperties = {
    width: '100%', padding: '12px 16px',
    background: '#111', color: '#fff',
    border: '1px solid #222', borderRadius: '10px',
    fontSize: '15px', fontFamily: 'inherit',
    outline: 'none', boxSizing: 'border-box',
    transition: 'border-color 0.15s',
  };

  return (
    <div style={{ minHeight: '100vh', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      {/* Background glow */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.04) 0%, transparent 60%)', pointerEvents: 'none' }} />

      <div style={{ width: '100%', maxWidth: '420px', position: 'relative' }}>
        {/* Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'center', marginBottom: '40px', textDecoration: 'none' }}>
          <div style={{ width: '36px', height: '36px', background: '#fff', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#000', fontWeight: 900, fontSize: '13px' }}>LF</span>
          </div>
          <span style={{ fontWeight: 700, color: '#fff', fontSize: '18px' }}>LearnWithFlow</span>
        </Link>

        {/* Card */}
        <div style={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '16px', padding: '32px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#fff', marginBottom: '6px', letterSpacing: '-0.02em' }}>
            {tab === 'login' ? 'Welcome back' : 'Create account'}
          </h1>
          <p style={{ fontSize: '14px', color: '#555', marginBottom: '28px' }}>
            {tab === 'login' ? 'Sign in to continue learning' : 'Start your placement journey'}
          </p>

          {/* Tab switcher */}
          <div style={{ display: 'flex', background: '#111', borderRadius: '10px', padding: '4px', marginBottom: '28px', border: '1px solid #1a1a1a' }}>
            {(['login', 'register'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                flex: 1, padding: '10px', fontSize: '14px', fontWeight: 600,
                borderRadius: '8px', border: 'none', cursor: 'pointer',
                background: tab === t ? '#fff' : 'transparent',
                color: tab === t ? '#000' : '#666',
                transition: 'all 0.15s',
              }}>
                {t === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} autoComplete="on">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {tab === 'register' && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#888', marginBottom: '8px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Full Name</label>
                  <input style={inp} placeholder="Your full name" value={name} autoComplete="name"
                    onChange={e => setName(e.target.value)} required
                    onFocus={e => (e.target.style.borderColor = '#fff')}
                    onBlur={e => (e.target.style.borderColor = '#222')} />
                </div>
              )}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#888', marginBottom: '8px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Email</label>
                <input style={inp} type="email" placeholder="you@example.com" value={email} autoComplete="email"
                  onChange={e => setEmail(e.target.value)} required
                  onFocus={e => (e.target.style.borderColor = '#fff')}
                  onBlur={e => (e.target.style.borderColor = '#222')} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#888', marginBottom: '8px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <input style={{ ...inp, paddingRight: '44px' }} type={show ? 'text' : 'password'}
                    placeholder={tab === 'register' ? 'Min 8 characters' : 'Your password'}
                    value={password} autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                    onChange={e => setPassword(e.target.value)}
                    minLength={tab === 'register' ? 8 : 1} required
                    onFocus={e => (e.target.style.borderColor = '#fff')}
                    onBlur={e => (e.target.style.borderColor = '#222')} />
                  <button type="button" onClick={() => setShow(!show)} style={{
                    position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: '#555', display: 'flex'
                  }}>
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} style={{
                width: '100%', padding: '13px', marginTop: '4px',
                background: loading ? '#333' : '#fff', color: loading ? '#666' : '#000',
                border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'background 0.15s',
              }}>
                {loading ? <Loader2 size={17} className="animate-spin" /> : tab === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </div>
          </form>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '24px 0' }}>
            <div style={{ flex: 1, height: '1px', background: '#1a1a1a' }} />
            <span style={{ fontSize: '12px', color: '#444' }}>or</span>
            <div style={{ flex: 1, height: '1px', background: '#1a1a1a' }} />
          </div>

          {/* Google */}
          <button onClick={handleGoogle} disabled={loading} style={{
            width: '100%', padding: '13px', display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: '12px',
            background: 'transparent', border: '1px solid #222', borderRadius: '10px',
            color: '#ccc', fontSize: '15px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'border-color 0.15s, color 0.15s',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#555'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#222'; (e.currentTarget as HTMLElement).style.color = '#ccc'; }}>
            <svg viewBox="0 0 24 24" style={{ width: '18px', height: '18px', flexShrink: 0 }}>
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <p style={{ textAlign: 'center', fontSize: '12px', color: '#444', marginTop: '24px' }}>
            By continuing, you agree to our{' '}
            <span style={{ color: '#666', cursor: 'pointer' }}>Terms of Service</span>
          </p>
        </div>
      </div>
    </div>
  );
}
