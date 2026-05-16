'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { ChevronDown, ChevronRight, ArrowRight, Zap, Play, BookOpen } from 'lucide-react';

const LAST_CHAPTER_KEY = (slug: string) => `lwf_last_chapter_${slug}`;

const card: React.CSSProperties = {
  background: '#111', border: '1px solid #1a1a1a', borderRadius: '14px', overflow: 'hidden',
};

export default function SubjectPage() {
  const { slug } = useParams<{ slug: string }>();
  const [subject, setSubject] = useState<any>(null);
  const [openVols, setOpenVols] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [lastChapterId, setLastChapterId] = useState<string | null>(null);

  useEffect(() => {
    api.get(`/subjects/${slug}`).then(r => {
      setSubject(r.data);
      if (r.data.volumes?.[0]) setOpenVols(new Set([r.data.volumes[0].id]));
    }).finally(() => setLoading(false));
    // Restore last visited chapter from localStorage
    if (typeof window !== 'undefined') {
      setLastChapterId(localStorage.getItem(LAST_CHAPTER_KEY(slug as string)));
    }
  }, [slug]);

  if (loading) return (
    <div style={{ padding: '40px 48px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {[...Array(6)].map((_, i) => (
        <div key={i} style={{ height: '64px', background: '#111', borderRadius: '10px', border: '1px solid #1a1a1a', opacity: 0.5 }} />
      ))}
    </div>
  );

  if (!subject) return (
    <div style={{ padding: '48px', color: '#555', textAlign: 'center' }}>Subject not found.</div>
  );

  const firstChapter = subject?.volumes?.[0]?.chapters?.[0];
  const allChapters = subject?.volumes?.flatMap((v: any) => v.chapters || []) || [];
  const lastChapter = lastChapterId ? allChapters.find((c: any) => c.id === lastChapterId) : null;
  const ctaChapter = lastChapter || firstChapter;
  const ctaLabel = lastChapter ? 'Continue Learning' : 'Start Course';
  const ctaIcon = lastChapter ? <Play size={15} /> : <BookOpen size={15} />;

  return (
    <div style={{ padding: '40px 48px', maxWidth: '900px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '40px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '24px' }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: '11px', color: '#444', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>Subject</p>
            <h1 style={{ fontSize: '36px', fontWeight: 900, color: '#fff', marginBottom: '12px', letterSpacing: '-0.03em' }}>{subject.name}</h1>
            <p style={{ fontSize: '15px', color: '#666', lineHeight: 1.6 }}>{subject.description}</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
            {ctaChapter && (
              <Link href={`/learn/${ctaChapter.id}`} style={{
                display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 22px',
                background: '#fff', borderRadius: '10px', textDecoration: 'none',
                color: '#000', fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap',
              }}>
                {ctaIcon} {ctaLabel}
              </Link>
            )}
            <Link href={`/practice?subject=${subject.id}`} style={{
              display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 22px',
              background: 'transparent', border: '1px solid #222', borderRadius: '10px',
              textDecoration: 'none', color: '#888', fontSize: '14px', whiteSpace: 'nowrap',
            }}>
              <Zap size={14} /> Practice All
            </Link>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '28px', marginTop: '28px', paddingTop: '24px', borderTop: '1px solid #111' }}>
          {[
            [subject.volumes?.length || 0, 'Volumes'],
            [allChapters.length, 'Chapters'],
          ].map(([n, l]) => (
            <div key={String(l)}>
              <span style={{ fontSize: '24px', fontWeight: 800, color: '#fff' }}>{n}</span>
              <span style={{ fontSize: '14px', color: '#555', marginLeft: '8px' }}>{l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Volume accordion */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {subject.volumes?.map((vol: any, vi: number) => {
          const open = openVols.has(vol.id);
          return (
            <div key={vol.id} style={card}>
              <button
                onClick={() => setOpenVols(prev => {
                  const next = new Set(prev);
                  open ? next.delete(vol.id) : next.add(vol.id);
                  return next;
                })}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '20px 24px', textAlign: 'left', background: 'none', border: 'none',
                  cursor: 'pointer', transition: 'background 0.15s',
                }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = '#161616')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'none')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <span style={{
                    width: '28px', height: '28px', background: '#1a1a1a', borderRadius: '6px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '12px', fontWeight: 700, color: '#555', flexShrink: 0,
                  }}>
                    {vi + 1}
                  </span>
                  <div>
                    <p style={{ fontSize: '15px', fontWeight: 600, color: '#fff' }}>{vol.title}</p>
                    <p style={{ fontSize: '12px', color: '#444', marginTop: '2px' }}>{vol.chapters?.length || 0} chapters</p>
                  </div>
                </div>
                {open ? <ChevronDown size={16} color="#444" /> : <ChevronRight size={16} color="#444" />}
              </button>

              {open && (
                <div style={{ borderTop: '1px solid #1a1a1a' }}>
                  {vol.chapters?.map((ch: any, ci: number) => (
                    <Link key={ch.id} href={`/learn/${ch.id}`}
                      onClick={() => {
                        if (typeof window !== 'undefined') {
                          localStorage.setItem(LAST_CHAPTER_KEY(slug as string), ch.id);
                          setLastChapterId(ch.id);
                        }
                      }}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '16px 24px', textDecoration: 'none', color: '#ddd',
                        borderBottom: '1px solid #161616', transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#161616'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: '11px', color: '#333', fontFamily: 'monospace', flexShrink: 0, width: '28px' }}>{vi + 1}.{ci + 1}</span>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontSize: '14px', fontWeight: 500, color: ch.id === lastChapterId ? '#fff' : '#ddd' }}>
                            {ch.id === lastChapterId && <span style={{ fontSize: '10px', color: '#60a5fa', fontWeight: 700, marginRight: '8px', textTransform: 'uppercase' }}>↩ Last visited</span>}
                            {ch.title}
                          </p>
                          {ch.description && (
                            <p style={{ fontSize: '12px', color: '#444', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ch.description}</p>
                          )}
                        </div>
                      </div>
                      <ArrowRight size={14} color="#333" style={{ flexShrink: 0, marginLeft: '16px' }} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
