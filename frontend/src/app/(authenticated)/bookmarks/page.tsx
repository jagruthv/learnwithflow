'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Bookmark, Trash2 } from 'lucide-react';

const diffColors: Record<string, string> = {
  easy: '#34d399', medium: '#fbbf24', hard: '#f87171',
};

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/progress/bookmarks').then(r => setBookmarks(r.data)).finally(() => setLoading(false));
  }, []);

  async function remove(questionId: string) {
    await api.delete(`/questions/${questionId}/bookmark`);
    setBookmarks(p => p.filter(b => b.question_id !== questionId));
    toast.success('Removed');
  }

  return (
    <div style={{ padding: '40px 48px', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginBottom: '8px', letterSpacing: '-0.02em' }}>Bookmarks</h1>
      <p style={{ fontSize: '15px', color: '#555', marginBottom: '36px' }}>Questions you saved for later review</p>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{ height: '96px', background: '#111', borderRadius: '12px', border: '1px solid #1a1a1a', opacity: 0.5 }} />
          ))}
        </div>
      ) : bookmarks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: '#333' }}>
          <Bookmark size={40} style={{ margin: '0 auto 16px', display: 'block' }} />
          <p style={{ fontSize: '16px', fontWeight: 500, marginBottom: '8px' }}>No bookmarks yet</p>
          <p style={{ fontSize: '14px', color: '#444' }}>Bookmark questions during practice to review them here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {bookmarks.map((b: any) => (
            <div key={b.id} style={{
              display: 'flex', gap: '20px', alignItems: 'flex-start',
              background: '#111', border: '1px solid #1a1a1a', borderRadius: '12px', padding: '20px 24px',
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <span style={{
                    fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px',
                    border: `1px solid ${diffColors[b.difficulty] || '#444'}`,
                    color: diffColors[b.difficulty] || '#aaa', textTransform: 'capitalize',
                  }}>
                    {b.difficulty}
                  </span>
                  <span style={{ fontSize: '12px', color: '#555' }}>{b.subject_name}</span>
                  <span style={{ fontSize: '12px', color: '#333' }}>· {b.type?.replace('_', ' ')}</span>
                </div>
                <p style={{ fontSize: '14px', color: '#ccc', lineHeight: 1.6, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {b.question_text}
                </p>
                {b.note && <p style={{ fontSize: '12px', color: '#555', marginTop: '8px', fontStyle: 'italic' }}>Note: {b.note}</p>}
              </div>
              <button onClick={() => remove(b.question_id)} style={{
                background: 'none', border: 'none', cursor: 'pointer', padding: '4px',
                color: '#333', display: 'flex', borderRadius: '6px', transition: 'color 0.15s', flexShrink: 0,
              }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = '#f87171')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = '#333')}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
