'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import Link from 'next/link';
import { ArrowRight, BookOpen, Zap, Target, TrendingUp, Clock, AlertTriangle } from 'lucide-react';

interface SubjectStat {
  subject_slug: string; subject_name: string;
  completion_pct: number; questions_attempted: number; questions_correct: number;
}
interface DashboardData {
  subjects: SubjectStat[];
  recent_activity: any[];
  active_days_30: number;
}

function CircleProgress({ pct, size = 52 }: { pct: number; size?: number }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * (pct / 100);
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1a1a1a" strokeWidth="4" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="white" strokeWidth="4"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.6s ease' }} />
    </svg>
  );
}

const card: React.CSSProperties = {
  background: '#111', border: '1px solid #1a1a1a', borderRadius: '14px',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [weakAreas, setWeakAreas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/progress/dashboard'),
      api.get('/progress/weak-areas'),
    ]).then(([d, w]) => {
      setData(d.data);
      setWeakAreas(w.data);
    }).finally(() => setLoading(false));
  }, []);

  const totalAttempted = data?.subjects.reduce((s, r) => s + r.questions_attempted, 0) || 0;
  const totalCorrect = data?.subjects.reduce((s, r) => s + r.questions_correct, 0) || 0;
  const accuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

  const stats = [
    { label: 'Questions Done', value: totalAttempted, icon: Zap, color: '#a78bfa' },
    { label: 'Accuracy', value: `${accuracy}%`, icon: Target, color: '#34d399' },
    { label: 'Active Days', value: `${data?.active_days_30 || 0}/30`, icon: Clock, color: '#60a5fa' },
    { label: 'Subjects Started', value: data?.subjects.filter(s => s.questions_attempted > 0).length || 0, icon: BookOpen, color: '#f472b6' },
  ];

  return (
    <div style={{ padding: '40px 48px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginBottom: '8px', letterSpacing: '-0.02em' }}>
          Welcome back, {user?.name.split(' ')[0]} 👋
        </h1>
        <p style={{ fontSize: '15px', color: '#555' }}>Keep going — every question gets you closer to your dream company.</p>
      </div>

      {/* Stats strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} style={{ ...card, padding: '24px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <Icon size={18} color={color} />
            </div>
            <p style={{ fontSize: '32px', fontWeight: 900, color: '#fff', lineHeight: 1, marginBottom: '6px' }}>
              {loading ? '—' : value}
            </p>
            <p style={{ fontSize: '13px', color: '#555' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '20px', alignItems: 'start' }}>
        {/* Subject Progress */}
        <div style={{ ...card, padding: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}>Subject Progress</h2>
            <Link href="/subjects" style={{ fontSize: '13px', color: '#555', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = '#fff')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = '#555')}>
              All subjects <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[...Array(5)].map((_, i) => (
                <div key={i} style={{ height: '48px', background: '#1a1a1a', borderRadius: '8px', opacity: 0.5 }} />
              ))}
            </div>
          ) : !data?.subjects.length ? (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <p style={{ color: '#444', fontSize: '15px', marginBottom: '20px' }}>No progress yet. Pick a subject to start!</p>
              <Link href="/subjects" className="btn btn-primary btn-sm">Pick a Subject</Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {(data?.subjects || []).slice(0, 8).map((s) => (
                <Link key={s.subject_slug} href={`/subjects/${s.subject_slug}`}
                  style={{ display: 'flex', alignItems: 'center', gap: '16px', textDecoration: 'none' }}>
                  <CircleProgress pct={s.completion_pct || 0} size={52} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <p style={{ fontSize: '14px', fontWeight: 600, color: '#ddd' }}>{s.subject_name}</p>
                      <span style={{ fontSize: '13px', color: '#555' }}>{s.completion_pct || 0}%</span>
                    </div>
                    <div style={{ height: '4px', background: '#1a1a1a', borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${s.completion_pct || 0}%`, background: '#fff', borderRadius: '2px', transition: 'width 0.5s ease' }} />
                    </div>
                    <p style={{ fontSize: '12px', color: '#444', marginTop: '5px' }}>{s.questions_attempted} attempted</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Quick Actions */}
          <div style={{ ...card, padding: '24px' }}>
            <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '16px' }}>Quick Actions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Link href="/practice" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px', background: '#fff', borderRadius: '10px', textDecoration: 'none', color: '#000', fontWeight: 600, fontSize: '14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Zap size={15} /> Practice Now</span>
                <ArrowRight size={14} />
              </Link>
              <Link href="/subjects" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px', border: '1px solid #222', borderRadius: '10px', textDecoration: 'none', color: '#aaa', fontSize: '14px', transition: 'all 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#444'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#222'; (e.currentTarget as HTMLElement).style.color = '#aaa'; }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><BookOpen size={15} /> Start Learning</span>
                <ArrowRight size={14} />
              </Link>
              <Link href="/playground" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px', border: '1px solid #222', borderRadius: '10px', textDecoration: 'none', color: '#aaa', fontSize: '14px', transition: 'all 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#444'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#222'; (e.currentTarget as HTMLElement).style.color = '#aaa'; }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><TrendingUp size={15} /> Code Playground</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Weak Areas */}
          {weakAreas.length > 0 && (
            <div style={{ ...card, padding: '24px' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={14} color="#fbbf24" /> Weak Areas
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {weakAreas.slice(0, 4).map((w: any) => (
                  <div key={w.chapter_id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontSize: '13px', color: '#ccc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '170px' }}>{w.chapter_title}</span>
                      <span style={{ fontSize: '12px', color: '#f87171', fontWeight: 600 }}>{w.accuracy_pct}%</span>
                    </div>
                    <div style={{ height: '3px', background: '#1a1a1a', borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${w.accuracy_pct}%`, background: '#f87171', borderRadius: '2px' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
