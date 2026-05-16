'use client';
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import api from './api';

const firebaseConfig = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const firebaseEnabled = !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
if (firebaseEnabled && !getApps().length) initializeApp(firebaseConfig);
const firebaseAuth = firebaseEnabled ? getAuth() : null;

interface User { id: string; name: string; email: string; role: string; avatar_url?: string; }
interface AuthCtx {
  user: User | null;
  loading: boolean;
  loginEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (name: string, email: string, password: string) => Promise<void>;
  loginGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount: restore session from localStorage, then verify with backend
  useEffect(() => {
    const stored = localStorage.getItem('lwf_user');
    const token  = localStorage.getItem('lwf_token');

    if (stored && token) {
      // Optimistic: show user immediately, then verify in background
      try { setUser(JSON.parse(stored)); } catch {}

      api.get('/auth/me').then(r => {
        // Update user data from server (role/name may have changed)
        localStorage.setItem('lwf_user', JSON.stringify(r.data));
        setUser(r.data);
      }).catch(() => {
        // Token invalid/expired — clear session
        localStorage.removeItem('lwf_token');
        localStorage.removeItem('lwf_user');
        setUser(null);
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  function saveSession(u: User, token: string) {
    localStorage.setItem('lwf_token', token);
    localStorage.setItem('lwf_user', JSON.stringify(u));
    setUser(u);
  }

  async function loginEmail(email: string, password: string) {
    const { data } = await api.post('/auth/login', { email, password });
    saveSession(data.user, data.token);
  }

  async function registerEmail(name: string, email: string, password: string) {
    const { data } = await api.post('/auth/register', { name, email, password });
    saveSession(data.user, data.token);
  }

  async function loginGoogle() {
    if (!firebaseAuth) throw new Error('Google login is not configured.');
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(firebaseAuth, provider);
    const idToken = await result.user.getIdToken();
    const { data } = await api.post('/auth/google', { idToken });
    saveSession(data.user, data.token);
  }

  // Logout: revoke token on server (Redis blocklist), then clear local state
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch { /* ignore — clear local even if server fails */ }
    localStorage.removeItem('lwf_token');
    localStorage.removeItem('lwf_user');
    setUser(null);
    window.location.href = '/login';
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, loginEmail, registerEmail, loginGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
