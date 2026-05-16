'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { TrendingUp, Target, Zap, AlertTriangle } from 'lucide-react';

const card: React.CSSProperties = {
  background: '#111', border: '1px solid #1a1a1a', borderRadius: '14px', padding: '28px',
};

export default function LeaderboardPage() {
  const [data, setData] = useState<any>(null);
  const [weak, setWeak] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/progress/dashboard'),
      api.get('/progress/weak-areas'),
    ]).then(([d, w]) => { setData(d.data); setWeak(w.data); });
  }, []);

  const total = data?.subjects.reduce((s: number, r: any) => s + r.questions_attempted, 0) || 0;
  const correct = data?.subjects.reduce((s: number, r: any) => s + r.questions_correct, 0) || 0;
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <div style={{ padding: '40px 48px', maxWidth: '900px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginBottom: '8px', letterSpacing: '-0.02em' }}>Your Progress</h1>
      <p style={{ fontSize: '15px', color: '#555', marginBottom: '36px' }}>Detailed performance analytics across all subjects</p>

      {/* Overall card */}
      <div style={{ ...card, display: 'flex', alignItems: 'center', gap: '40px', marginBottom: '20px' }}>
        <div style={{ textAlign: 'center', flexShrink: 0 }}>
          <p style={{ fontSize: '56px', fontWeight: 900, color: '#fff', lineHeight: 1 }}>{pct}%</p>
          <p style={{ fontSize: '12px', color: '#555', marginTop: '6px' }}>Overall Accuracy</p>
        </div>
        <div style={{ width: '1px', height: '60px', background: '#1a1a1a', flexShrink: 0 }} />
        <div style={{ display: 'flex', gap: '40px', flex: 1 }}>
          {[
            [total, 'Questions Done', Zap, '#a78bfa'],
            [correct, 'Correct', Target, '#34d399'],
            [data?.active_days_30 || 0, 'Active Days', TrendingUp, '#60a5fa'],
          ].map(([v, l, Icon, color]: any) => (
            <div key={l} style={{ textAlign: 'center' }}>
              <Icon size={16} color={color} style={{ margin: '0 auto 8px' }} />
              <p style={{ fontSize: '24px', fontWeight: 800, color: '#fff' }}>{v}</p>
              <p style={{ fontSize: '12px', color: '#555', marginTop: '4px' }}>{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Per-subject breakdown */}
      <div style={{ ...card, marginBottom: '20px' }}>
        <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#fff', marginBottom: '24px' }}>Subject Breakdown</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {(data?.subjects || []).map((s: any) => {
            const acc = s.questions_attempted > 0
              ? Math.round((s.questions_correct / s.questions_attempted) * 100) : 0;
            return (
              <div key={s.subject_slug} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <p style={{ fontSize: '14px', fontWeight: 500, color: '#ccc', width: '140px', flexShrink: 0 }}>{s.subject_name}</p>
                <div style={{ flex: 1, height: '6px', background: '#1a1a1a', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${acc}%`, background: '#fff', borderRadius: '3px', transition: 'width 0.5s ease' }} />
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, width: '80px' }}>
                  <p style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>{acc}%</p>
                  <p style={{ fontSize: '11px', color: '#444' }}>{s.questions_attempted} done</p>
                </div>
              </div>
            );
          })}
          {!data?.subjects?.length && (
            <p style={{ fontSize: '14px', color: '#444', textAlign: 'center', padding: '32px 0' }}>No practice data yet. Start practicing!</p>
          )}
        </div>
      </div>

      {/* Weak areas */}
      {weak.length > 0 && (
        <div style={card}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#fff', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} color="#fbbf24" /> Weak Areas to Focus
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {weak.map((w: any) => (
              <div key={w.chapter_id} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '14px', fontWeight: 500, color: '#ccc' }}>{w.chapter_title}</p>
                  <p style={{ fontSize: '12px', color: '#444', marginTop: '2px' }}>{w.subject_name}</p>
                </div>
                <span style={{ fontSize: '14px', color: '#f87171', fontWeight: 700 }}>{w.accuracy_pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
