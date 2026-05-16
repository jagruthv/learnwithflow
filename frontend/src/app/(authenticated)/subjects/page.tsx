'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { ArrowRight, BookOpen } from 'lucide-react';

const COLORS: Record<string, string> = {
  java: '#E25A1C', 'html-css': '#E44D26', javascript: '#F7DF1E', sql: '#336791',
  nodejs: '#68A063', python: '#3776AB', dsa: '#8B5CF6', oops: '#EC4899',
  react: '#61DAFB', verbal: '#10B981', aptitude: '#F59E0B', 'system-design': '#6366F1',
  sysdesign: '#6366F1', interview: '#14B8A6',
};

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/subjects').then(r => setSubjects(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ padding: '40px 48px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '36px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginBottom: '8px', letterSpacing: '-0.02em' }}>All Subjects</h1>
        <p style={{ fontSize: '15px', color: '#555' }}>Choose a subject to start learning chapter by chapter</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
        {loading
          ? [...Array(12)].map((_, i) => (
            <div key={i} style={{ height: '160px', background: '#111', borderRadius: '14px', border: '1px solid #1a1a1a', opacity: 0.5 }} />
          ))
          : subjects.map((s) => (
            <Link key={s.slug} href={`/subjects/${s.slug}`}
              style={{
                display: 'flex', flexDirection: 'column',
                background: '#111', border: '1px solid #1a1a1a', borderRadius: '14px',
                padding: '24px', textDecoration: 'none', color: '#fff',
                transition: 'border-color 0.2s, transform 0.2s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#333'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1a1a1a'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}>
              <div style={{ width: '36px', height: '5px', borderRadius: '3px', background: COLORS[s.slug] || '#555', marginBottom: '20px' }} />
              <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '8px' }}>{s.name}</h3>
              <p style={{ fontSize: '13px', color: '#555', lineHeight: 1.5, flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: '16px' }}>
                {s.description}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <span style={{ fontSize: '12px', color: '#444', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <BookOpen size={11} /> {s.chapter_count} ch
                  </span>
                  <span style={{ fontSize: '12px', color: '#444' }}>{s.question_count} Qs</span>
                </div>
                <ArrowRight size={14} color="#333" />
              </div>
            </Link>
          ))
        }
      </div>
    </div>
  );
}
