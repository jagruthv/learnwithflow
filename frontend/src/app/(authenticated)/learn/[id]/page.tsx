'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import {
  ChevronDown, ChevronRight, Play, Loader2,
  CheckCircle2, XCircle, Zap, BookOpen, ArrowLeft, ArrowRight,
} from 'lucide-react';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

// ── Markdown renderer ────────────────────────────────────────
function MD({ content }: { content: string }) {
  return (
    <ReactMarkdown components={{
      h1: ({ children }) => <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#fff', margin: '32px 0 12px', letterSpacing: '-0.02em' }}>{children}</h1>,
      h2: ({ children }) => <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#fff', margin: '28px 0 10px' }}>{children}</h2>,
      h3: ({ children }) => <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#e0e0e0', margin: '20px 0 8px' }}>{children}</h3>,
      p: ({ children }) => <p style={{ fontSize: '15px', color: '#aaa', lineHeight: 1.9, marginBottom: '14px' }}>{children}</p>,
      strong: ({ children }) => <strong style={{ color: '#fff', fontWeight: 700 }}>{children}</strong>,
      em: ({ children }) => <em style={{ color: '#ccc' }}>{children}</em>,
      ul: ({ children }) => <ul style={{ paddingLeft: '22px', marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>{children}</ul>,
      ol: ({ children }) => <ol style={{ paddingLeft: '22px', marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>{children}</ol>,
      li: ({ children }) => <li style={{ fontSize: '15px', color: '#aaa', lineHeight: 1.8 }}>{children}</li>,
      blockquote: ({ children }) => (
        <blockquote style={{ borderLeft: '3px solid #333', paddingLeft: '16px', margin: '16px 0', color: '#666', fontStyle: 'italic' }}>{children}</blockquote>
      ),
      code: ({ children, className }) => {
        if (className?.includes('language-')) {
          return (
            <pre style={{ background: '#0d0d0d', border: '1px solid #222', borderRadius: '10px', padding: '18px', overflowX: 'auto', margin: '12px 0 20px' }}>
              <code style={{ fontSize: '13px', fontFamily: 'monospace', color: '#86efac', lineHeight: 1.7 }}>{children}</code>
            </pre>
          );
        }
        return <code style={{ background: '#1a1a1a', border: '1px solid #222', borderRadius: '4px', padding: '2px 7px', fontSize: '13px', fontFamily: 'monospace', color: '#86efac' }}>{children}</code>;
      },
      pre: ({ children }) => <>{children}</>,
      hr: () => <hr style={{ border: 'none', borderTop: '1px solid #1a1a1a', margin: '24px 0' }} />,
    }}>{content || ''}</ReactMarkdown>
  );
}

// ── Inline code runner ───────────────────────────────────────
// Uses raw fetch() (NOT api axios) to avoid the 401→logout interceptor
// when the Piston code execution service returns an error.
function InlineRunner({ code, language }: { code: string; language: string }) {
  const [userCode, setUserCode] = useState(code);
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState(false);

  async function run() {
    setRunning(true);
    setOutput('Running...');
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('lwf_token') : '';
      const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const res = await fetch(`${baseURL}/code/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ language, source_code: userCode, stdin: '' }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setOutput(`Error: ${errData.error || res.statusText || 'Execution failed'}`);
        return;
      }
      const data = await res.json();
      let out = '';
      if (data.compile_output) out += `[Compile]\n${data.compile_output}\n`;
      if (data.stdout) out += data.stdout;
      if (data.stderr) out += `\n[stderr]\n${data.stderr}`;
      setOutput(out.trim() || '(no output)');
    } catch (e: any) {
      setOutput(`Network error: ${e.message || 'Could not reach code runner'}`);
    } finally { setRunning(false); }
  }

  return (
    <div style={{ border: '1px solid #1a1a1a', borderRadius: '12px', overflow: 'hidden', marginBottom: '28px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: '#0d0d0d', borderBottom: '1px solid #1a1a1a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontFamily: 'monospace', color: '#555', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{language}</span>
          <span style={{ fontSize: '12px', color: '#86efac', background: '#0a1f0a', border: '1px solid #1a3a1a', borderRadius: '4px', padding: '1px 8px' }}>Try it</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => setOpen(!open)} style={{ fontSize: '12px', color: '#555', background: 'none', border: 'none', cursor: 'pointer' }}>
            {open ? 'Collapse' : 'Edit & Run'}
          </button>
          <button onClick={run} disabled={running} style={{
            display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 14px',
            background: '#fff', color: '#000', border: 'none', borderRadius: '6px',
            fontSize: '12px', fontWeight: 700, cursor: 'pointer',
          }}>
            {running ? <Loader2 size={11} className="animate-spin" /> : <Play size={11} />}
            Run
          </button>
        </div>
      </div>

      {/* Read-only preview when collapsed */}
      {!open && (
        <pre style={{ background: '#0a0a0a', padding: '16px', margin: 0, overflowX: 'auto' }}>
          <code style={{ fontSize: '13px', fontFamily: 'monospace', color: '#86efac', lineHeight: 1.7 }}>{code}</code>
        </pre>
      )}

      {/* Monaco when open */}
      {open && (
        <div style={{ height: '240px' }}>
          <MonacoEditor
            height="240px"
            language={language}
            value={userCode}
            onChange={v => setUserCode(v || '')}
            theme="vs-dark"
            options={{ minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false, lineNumbers: 'on', padding: { top: 12 } }}
          />
        </div>
      )}

      {/* Output */}
      {output && (
        <pre style={{
          background: '#050505', borderTop: '1px solid #1a1a1a',
          padding: '12px 16px', margin: 0, fontSize: '13px',
          fontFamily: 'monospace', lineHeight: 1.6, maxHeight: '160px', overflowY: 'auto',
          color: output.includes('Error') || output.includes('stderr') ? '#f87171' : '#86efac',
        }}>{output}</pre>
      )}
    </div>
  );
}

// ── Inline MCQ block ─────────────────────────────────────────
function InlineMCQ({ q, idx }: { q: any; idx: number }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!selected) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/questions/${q.id}/answer`, {
        submitted_answer: [selected],
      });
      setResult(data);
    } catch { toast.error('Submit failed'); }
    finally { setSubmitting(false); }
  }

  return (
    <div style={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
      <p style={{ fontSize: '12px', color: '#555', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
        Quick Check · Q{idx + 1}
      </p>
      <p style={{ fontSize: '15px', color: '#ddd', fontWeight: 500, marginBottom: '16px', lineHeight: 1.6 }}>{q.question_text}</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
        {q.options?.map((opt: any) => {
          const isCorrect = result?.correct_answers?.includes(opt.id);
          const isWrong = result && selected === opt.id && !isCorrect;
          return (
            <button key={opt.id} onClick={() => { if (!result) setSelected(opt.id); }}
              style={{
                textAlign: 'left', padding: '11px 16px', borderRadius: '8px', border: '1px solid',
                cursor: result ? 'default' : 'pointer', fontSize: '14px', transition: 'all 0.15s',
                background: result ? (isCorrect ? '#0a1f0a' : isWrong ? '#1f0a0a' : '#0a0a0a') : selected === opt.id ? '#1a1a1a' : '#0a0a0a',
                borderColor: result ? (isCorrect ? '#34d399' : isWrong ? '#f87171' : '#1a1a1a') : selected === opt.id ? '#fff' : '#1a1a1a',
                color: result ? (isCorrect ? '#34d399' : isWrong ? '#f87171' : '#555') : selected === opt.id ? '#fff' : '#777',
              }}>
              <span style={{ fontFamily: 'monospace', fontSize: '11px', marginRight: '10px', opacity: 0.5 }}>{opt.id.toUpperCase()}.</span>
              {opt.text}
              {result && isCorrect && <CheckCircle2 size={13} style={{ float: 'right', marginTop: '2px', color: '#34d399' }} />}
              {result && isWrong && <XCircle size={13} style={{ float: 'right', marginTop: '2px', color: '#f87171' }} />}
            </button>
          );
        })}
      </div>

      {!result ? (
        <button onClick={submit} disabled={!selected || submitting} style={{
          padding: '9px 20px', background: selected ? '#fff' : '#111', color: selected ? '#000' : '#444',
          border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: selected ? 'pointer' : 'not-allowed',
        }}>
          {submitting ? 'Checking...' : 'Check Answer'}
        </button>
      ) : (
        <div style={{ background: result.is_correct ? '#0a1f0a' : '#1f0a0a', border: `1px solid ${result.is_correct ? '#1a3a1a' : '#3a1a1a'}`, borderRadius: '8px', padding: '12px 16px' }}>
          <p style={{ fontSize: '13px', fontWeight: 700, color: result.is_correct ? '#34d399' : '#f87171', marginBottom: '4px' }}>
            {result.is_correct ? '✓ Correct!' : '✗ Incorrect'}
          </p>
          {result.explanation && <p style={{ fontSize: '13px', color: '#888', lineHeight: 1.6 }}>{result.explanation}</p>}
        </div>
      )}
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────
export default function LearnPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [chapter, setChapter] = useState<any>(null);
  const [subject, setSubject] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loadingQ, setLoadingQ] = useState(false);
  const [openVols, setOpenVols] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);

  // Flat list of all chapters for prev/next
  const allChapters: any[] = subject?.volumes?.flatMap((v: any) => v.chapters || []) || [];
  const curIdx = allChapters.findIndex((c: any) => c.id === id);
  const prevChapter = curIdx > 0 ? allChapters[curIdx - 1] : null;
  const nextChapter = curIdx < allChapters.length - 1 ? allChapters[curIdx + 1] : null;

  useEffect(() => {
    setLoading(true);
    setChapter(null); setSubject(null); setQuestions([]);
    api.get(`/chapters/${id}`).then(r => {
      setChapter(r.data);
      return api.get(`/subjects/${r.data.subject_slug}`);
    }).then(r => {
      setSubject(r.data);
      // Open the volume containing this chapter
      const vol = r.data.volumes?.find((v: any) => v.chapters?.some((c: any) => c.id === id));
      if (vol) setOpenVols(new Set([vol.id]));
    }).catch(() => { }).finally(() => setLoading(false));
  }, [id]);

  // Fetch inline questions for this chapter
  useEffect(() => {
    if (!id) return;
    setLoadingQ(true);
    api.post('/exams/start', { mode: 'practice', chapter_id: id, question_count: 10, duration_minutes: 999 })
      .then(r => api.get(`/exams/${r.data.session.id}`))
      .then(r => setQuestions(r.data.questions?.filter((q: any) => q.type !== 'coding') || []))
      .catch(() => setQuestions([]))
      .finally(() => setLoadingQ(false));
  }, [id]);

  function navigate(chId: string) {
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    // Save last visited chapter per subject for "Continue Learning" on subject page
    if (chapter?.subject_slug && typeof window !== 'undefined') {
      localStorage.setItem(`lwf_last_chapter_${chapter.subject_slug}`, chId);
    }
    router.push(`/learn/${chId}`);
  }

  // Also track current chapter on load
  useEffect(() => {
    if (chapter?.subject_slug && id && typeof window !== 'undefined') {
      localStorage.setItem(`lwf_last_chapter_${chapter.subject_slug}`, id);
    }
  }, [chapter, id]);

  if (loading) return (
    <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center' }}>
      <Loader2 size={24} className="animate-spin" style={{ color: '#333' }} />
    </div>
  );

  if (!chapter) return (
    <div style={{ padding: '48px', textAlign: 'center', color: '#555' }}>Chapter not found.</div>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#050505' }}>

      {/* ── LEFT SIDEBAR — all chapters ─────────────────── */}
      <aside style={{
        width: '280px', flexShrink: 0, background: '#0a0a0a',
        borderRight: '1px solid #111', display: 'flex', flexDirection: 'column', overflowY: 'auto',
      }}>
        {/* Subject header */}
        <div style={{ padding: '16px 18px', borderBottom: '1px solid #111', flexShrink: 0 }}>
          <Link href={`/subjects/${chapter.subject_slug}`}
            style={{ fontSize: '11px', color: '#555', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = '#fff')}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = '#555')}>
            ← Back to {chapter.subject_name}
          </Link>
          <p style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{chapter.subject_name}</p>
        </div>

        {/* Chapter list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
          {subject?.volumes?.map((vol: any, vi: number) => {
            const open = openVols.has(vol.id);
            return (
              <div key={vol.id} style={{ marginBottom: '4px' }}>
                <button onClick={() => setOpenVols(prev => {
                  const n = new Set(prev); open ? n.delete(vol.id) : n.add(vol.id); return n;
                })} style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
                  padding: '8px 10px', borderRadius: '6px', background: 'none', border: 'none',
                  cursor: 'pointer', color: '#555', fontSize: '11px', fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: 'left',
                }}>
                  {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  {vi + 1}. {vol.title}
                </button>

                {open && vol.chapters?.map((ch: any) => {
                  const active = ch.id === id;
                  return (
                    <button key={ch.id} onClick={() => navigate(ch.id)} style={{
                      width: '100%', textAlign: 'left', padding: '9px 12px 9px 28px',
                      borderRadius: '6px', border: 'none', cursor: 'pointer',
                      background: active ? '#fff' : 'transparent',
                      color: active ? '#000' : '#666',
                      fontSize: '13px', fontWeight: active ? 600 : 400,
                      marginBottom: '1px', transition: 'all 0.12s',
                    }}
                      onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = '#111'; (e.currentTarget as HTMLElement).style.color = '#fff'; } }}
                      onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#666'; } }}>
                      {ch.title}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {!subject && (
            <p style={{ fontSize: '12px', color: '#333', padding: '16px' }}>Loading chapters...</p>
          )}
        </div>
      </aside>

      {/* ── CENTER — textbook content ────────────────────── */}
      <div ref={contentRef} style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '48px 48px 80px' }}>

          {/* Chapter title */}
          <div style={{ marginBottom: '40px' }}>
            <p style={{ fontSize: '11px', color: '#444', fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px' }}>
              {chapter.volume_title}
            </p>
            <h1 style={{ fontSize: '34px', fontWeight: 900, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1.15, marginBottom: '16px' }}>
              {chapter.title}
            </h1>
            {chapter.description && (
              <p style={{ fontSize: '16px', color: '#666', lineHeight: 1.7 }}>{chapter.description}</p>
            )}
            <hr style={{ border: 'none', borderTop: '1px solid #111', marginTop: '24px' }} />
          </div>

          {/* Concepts — each rendered as a full section */}
          {(chapter.concepts || []).map((concept: any, ci: number) => (
            <section key={concept.id} id={`concept-${concept.id}`}
              style={{ marginBottom: '56px', scrollMarginTop: '24px' }}>

              {/* Section heading */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <span style={{
                  width: '28px', height: '28px', borderRadius: '50%',
                  background: '#1a1a1a', border: '1px solid #222',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '12px', fontWeight: 700, color: '#555', flexShrink: 0,
                }}>{ci + 1}</span>
                <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#fff', letterSpacing: '-0.01em' }}>{concept.title}</h2>
              </div>

              {/* Content */}
              <MD content={concept.content} />

              {/* Code example with inline runner */}
              {concept.code_example && (
                <div style={{ marginTop: '20px' }}>
                  <p style={{ fontSize: '12px', color: '#555', fontWeight: 600, marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    💡 Example
                  </p>
                  <InlineRunner
                    code={concept.code_example}
                    language={concept.code_language || 'java'}
                  />
                </div>
              )}

              {/* Divider between concepts */}
              {ci < (chapter.concepts?.length || 0) - 1 && (
                <hr style={{ border: 'none', borderTop: '1px solid #0f0f0f', marginTop: '16px' }} />
              )}
            </section>
          ))}

          {/* No concepts yet */}
          {!chapter.concepts?.length && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#333' }}>
              <BookOpen size={32} style={{ margin: '0 auto 12px', display: 'block' }} />
              <p style={{ fontSize: '15px' }}>Content coming soon.</p>
            </div>
          )}

          {/* ── Practice Questions Section ─────────────── */}
          <div style={{ marginTop: '56px', paddingTop: '40px', borderTop: '2px solid #111' }}>
            <div style={{ marginBottom: '28px' }}>
              <p style={{ fontSize: '11px', color: '#555', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, marginBottom: '8px' }}>
                Practice
              </p>
              <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>
                Test Your Understanding
              </h2>
              <p style={{ fontSize: '14px', color: '#555', marginTop: '6px' }}>
                Answer these before moving on. No peeking!
              </p>
            </div>

            {loadingQ ? (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#444', padding: '20px 0' }}>
                <Loader2 size={14} className="animate-spin" /> Loading questions...
              </div>
            ) : questions.length > 0 ? (
              <div>
                {questions.slice(0, 6).map((q: any, qi: number) => (
                  <InlineMCQ key={q.id} q={q} idx={qi} />
                ))}
                <Link href={`/practice?chapter=${chapter.id}`}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '8px', marginTop: '16px',
                    padding: '12px 20px', border: '1px solid #222', borderRadius: '10px',
                    color: '#888', fontSize: '14px', textDecoration: 'none', transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#444'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#222'; (e.currentTarget as HTMLElement).style.color = '#888'; }}>
                  <Zap size={14} /> More practice questions →
                </Link>
              </div>
            ) : (
              <div style={{ background: '#0d0d0d', border: '1px dashed #1a1a1a', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
                <p style={{ fontSize: '14px', color: '#444', marginBottom: '6px' }}>📝 Questions for this topic will appear here.</p>
                <p style={{ fontSize: '13px', color: '#333' }}>Aim: 150+ MCQs · 50+ coding problems per topic</p>
              </div>
            )}
          </div>

          {/* ── Prev / Next navigation ─────────────────── */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '56px', paddingTop: '32px', borderTop: '1px solid #111' }}>
            {prevChapter ? (
              <button onClick={() => navigate(prevChapter.id)} style={{
                flex: 1, display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 20px',
                background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '12px',
                cursor: 'pointer', transition: 'border-color 0.15s', textAlign: 'left',
              }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = '#333')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = '#1a1a1a')}>
                <ArrowLeft size={16} color="#555" style={{ flexShrink: 0 }} />
                <div>
                  <p style={{ fontSize: '11px', color: '#444', marginBottom: '3px' }}>Previous</p>
                  <p style={{ fontSize: '14px', fontWeight: 600, color: '#ddd' }}>{prevChapter.title}</p>
                </div>
              </button>
            ) : <div style={{ flex: 1 }} />}

            {nextChapter ? (
              <button onClick={() => navigate(nextChapter.id)} style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px',
                padding: '16px 20px', background: '#fff', border: 'none', borderRadius: '12px',
                cursor: 'pointer', textAlign: 'right',
              }}>
                <div>
                  <p style={{ fontSize: '11px', color: '#888', marginBottom: '3px' }}>Next</p>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#000' }}>{nextChapter.title}</p>
                </div>
                <ArrowRight size={16} color="#000" style={{ flexShrink: 0 }} />
              </button>
            ) : (
              <Link href={`/practice?chapter=${chapter.id}`} style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px',
                padding: '16px 20px', background: '#fff', borderRadius: '12px',
                textDecoration: 'none', color: '#000', fontWeight: 700, fontSize: '14px',
              }}>
                <Zap size={15} /> Start Full Practice
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
