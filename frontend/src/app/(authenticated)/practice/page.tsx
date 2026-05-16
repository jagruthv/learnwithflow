'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Play, Loader2, CheckCircle2, XCircle, Lightbulb, BookmarkPlus, ChevronRight, HelpCircle, FileCode2 } from 'lucide-react';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

type Difficulty = 'easy'|'medium'|'hard'|'';
type Phase = 'config'|'quiz'|'done';

export default function PracticePage() {
  const params = useSearchParams();
  const router = useRouter();

  const [phase, setPhase]             = useState<Phase>('config');
  const [subjects, setSubjects]       = useState<any[]>([]);
  const [selSubject, setSelSubject]   = useState(params.get('subject')||'');
  const [selChapter, setSelChapter]   = useState(params.get('chapter')||'');
  const [chapters, setChapters]       = useState<any[]>([]);
  const [difficulty, setDifficulty]   = useState<Difficulty>('');
  const [count, setCount]             = useState(20);
  const [loading, setLoading]         = useState(false);

  // Quiz state
  const [session, setSession]         = useState<any>(null);
  const [questions, setQuestions]     = useState<any[]>([]);
  const [qIdx, setQIdx]               = useState(0);
  const [selected, setSelected]       = useState<string[]>([]);
  const [codeAns, setCodeAns]         = useState<string>('');
  const [result, setResult]           = useState<any>(null);
  const [showHint, setShowHint]       = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  const [showOptimal, setShowOptimal] = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [score, setScore]             = useState({ correct: 0, total: 0 });

  useEffect(() => {
    api.get('/subjects').then(r => setSubjects(r.data));
  }, []);

  useEffect(() => {
    if (!selSubject) { setChapters([]); return; }
    api.get(`/subjects/${subjects.find(s=>s.id===selSubject)?.slug || selSubject}`)
      .then(r => {
        const chs: any[] = [];
        r.data.volumes?.forEach((v: any) => v.chapters?.forEach((c: any) => chs.push(c)));
        setChapters(chs);
      }).catch(()=>{});
  }, [selSubject, subjects]);

  async function startSession() {
    setLoading(true);
    try {
      const payload: any = { mode: 'practice', question_count: count, duration_minutes: 999 };
      if (selSubject)  payload.subject_id  = selSubject;
      if (selChapter)  payload.chapter_id  = selChapter;
      if (difficulty)  payload.difficulty  = difficulty;

      const { data } = await api.post('/exams/start', payload);
      const sess = data.session;
      const full = await api.get(`/exams/${sess.id}`);
      setSession(full.data.session);
      setQuestions(full.data.questions);
      setQIdx(0);
      setScore({ correct: 0, total: 0 });
      initQuestionCode(full.data.questions[0]);
      setPhase('quiz');
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to start session');
    } finally { setLoading(false); }
  }

  function initQuestionCode(q: any) {
    if (q?.type === 'coding' && q.starter_code) {
      const lang = q.code_language || 'java';
      setCodeAns(q.starter_code[lang] || '');
    } else {
      setCodeAns('');
    }
  }

  async function submitAnswer() {
    const q = questions[qIdx];
    if (q.type !== 'coding' && selected.length === 0) return;
    if (q.type === 'coding' && !codeAns.trim()) return;

    setSubmitting(true);
    try {
      if (q.type === 'coding') {
        const { data } = await api.post('/code/submit', {
          question_id: q.id,
          language: q.code_language,
          source_code: codeAns,
          session_id: session.id
        });
        setResult(data);
        if (data.all_passed) setScore(s => ({ correct: s.correct + 1, total: s.total+1 }));
        else setScore(s => ({ ...s, total: s.total+1 }));
      } else {
        const { data } = await api.post(`/questions/${q.id}/answer`, {
          session_id: session.id,
          submitted_answer: selected,
        });
        setResult(data);
        setScore(s => ({ correct: s.correct + (data.is_correct?1:0), total: s.total+1 }));
      }
    } catch { toast.error('Failed to submit'); }
    finally { setSubmitting(false); }
  }

  async function nextQuestion() {
    if (qIdx + 1 >= questions.length) {
      await api.post(`/exams/${session.id}/complete`);
      setPhase('done');
    } else {
      setQIdx(i => i+1);
      setSelected([]);
      setResult(null);
      setShowHint(false);
      setShowExplain(false);
      setShowOptimal(false);
      initQuestionCode(questions[qIdx+1]);
    }
  }

  async function bookmark() {
    await api.post(`/questions/${questions[qIdx].id}/bookmark`);
    toast.success('Bookmarked!');
  }

  const inp2: React.CSSProperties = {
    width: '100%', padding: '12px 16px',
    background: '#111', color: '#fff',
    border: '1px solid #222', borderRadius: '10px',
    fontSize: '15px', fontFamily: 'inherit',
    outline: 'none', boxSizing: 'border-box',
  };

  // ── CONFIG SCREEN ────────────────────────────────────────
  if (phase === 'config') return (
    <div style={{ padding: '40px 48px', maxWidth: '560px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginBottom: '8px', letterSpacing: '-0.02em' }}>Practice Session</h1>
      <p style={{ fontSize: '15px', color: '#555', marginBottom: '36px' }}>Configure your practice and hit Start</p>

      <div style={{ background: '#111', border: '1px solid #1a1a1a', borderRadius: '16px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Subject (optional)</label>
          <select style={inp2} value={selSubject} onChange={e => setSelSubject(e.target.value)}>
            <option value="">All Subjects</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        {chapters.length > 0 && (
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Chapter (optional)</label>
            <select style={inp2} value={selChapter} onChange={e => setSelChapter(e.target.value)}>
              <option value="">All Chapters</option>
              {chapters.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        )}

        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#888', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Difficulty</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            {(['', 'easy', 'medium', 'hard'] as const).map(d => (
              <button key={d} onClick={() => setDifficulty(d)} style={{
                flex: 1, padding: '10px 8px', borderRadius: '8px', fontSize: '13px', fontWeight: 600,
                border: '1px solid', cursor: 'pointer', transition: 'all 0.15s',
                background: difficulty === d ? '#fff' : '#0d0d0d',
                color: difficulty === d ? '#000' : '#555',
                borderColor: difficulty === d ? '#fff' : '#222',
              }}>
                {d ? d.charAt(0).toUpperCase() + d.slice(1) : 'Mixed'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#888', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Questions: <span style={{ color: '#fff' }}>{count}</span></label>
          <input type="range" min={5} max={50} step={5} value={count}
            onChange={e => setCount(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#fff' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#444', marginTop: '6px' }}>
            <span>5</span><span>50</span>
          </div>
        </div>

        <button onClick={startSession} disabled={loading} style={{
          width: '100%', padding: '14px', background: loading ? '#222' : '#fff',
          color: loading ? '#555' : '#000', border: 'none', borderRadius: '10px',
          fontSize: '15px', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
        }}>
          {loading ? <Loader2 size={17} className="animate-spin" /> : <><Play size={15} /> Start Practice</>}
        </button>
      </div>
    </div>
  );

  // ── DONE SCREEN ──────────────────────────────────────────
  if (phase === 'done') {
    const pct = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;
    const emoji = pct >= 80 ? '🎉 Excellent!' : pct >= 60 ? '👍 Good job!' : '📚 Keep practicing!';
    return (
      <div style={{ padding: '40px 48px', maxWidth: '480px', margin: '0 auto', textAlign: 'center' }}>
        <div style={{ background: '#111', border: '1px solid #1a1a1a', borderRadius: '16px', padding: '48px 40px' }}>
          <div style={{ fontSize: '72px', fontWeight: 900, color: '#fff', lineHeight: 1, marginBottom: '12px' }}>{pct}%</div>
          <p style={{ fontSize: '16px', color: '#888', marginBottom: '8px' }}>{score.correct}/{score.total} correct</p>
          <p style={{ fontSize: '20px', marginBottom: '40px' }}>{emoji}</p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={() => { setPhase('config'); setResult(null); }} style={{
              flex: 1, padding: '13px', background: 'transparent', border: '1px solid #333',
              borderRadius: '10px', color: '#aaa', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            }}>
              New Session
            </button>
            <button onClick={() => router.push('/dashboard')} style={{
              flex: 1, padding: '13px', background: '#fff', border: 'none',
              borderRadius: '10px', color: '#000', fontSize: '14px', fontWeight: 700, cursor: 'pointer',
            }}>
              Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── QUIZ SCREEN ──────────────────────────────────────────
  const q = questions[qIdx];
  if (!q) return null;

  return (
    <div style={{ padding: '32px 40px', maxWidth: q.type === 'coding' ? '1200px' : '720px', margin: '0 auto' }}>
      {/* Progress */}
      <div className="flex items-center justify-between mb-4 text-xs text-gray-500">
        <span>{qIdx+1} / {questions.length}</span>
        <span className={`badge badge-${q.difficulty}`}>{q.difficulty}</span>
        <span className="text-green-400">{score.correct} correct</span>
      </div>
      <div className="progress-bar mb-6">
        <div className="progress-fill" style={{width:`${((qIdx)/questions.length)*100}%`}}/>
      </div>

      <div className={q.type==='coding' ? 'flex flex-col lg:flex-row gap-6' : ''}>
        
        {/* Left Column (or full width if not coding) */}
        <div className={q.type==='coding' ? 'flex-1 lg:max-w-lg space-y-4' : 'space-y-4'}>
          {/* Question */}
          <div className="card p-6">
            <p className="text-sm font-semibold leading-relaxed mb-4 whitespace-pre-wrap">{q.question_text}</p>
            {q.code_snippet && (
              <pre className="text-xs overflow-x-auto mb-4 p-3 bg-black rounded">
                <code>{q.code_snippet}</code>
              </pre>
            )}

            {/* Options */}
            {(q.type==='mcq_single'||q.type==='mcq_multiple'||q.type==='true_false'||q.type==='code_output') && (
              <div className="space-y-2">
                {q.options?.map((opt: any) => {
                  const isSelected = selected.includes(opt.id);
                  const isCorrect  = result?.correct_answers?.includes(opt.id);
                  const isWrong    = result && isSelected && !isCorrect;
                  return (
                    <button key={opt.id}
                      onClick={() => {
                        if (result) return;
                        if (q.type==='mcq_multiple') setSelected(p => p.includes(opt.id) ? p.filter(x=>x!==opt.id) : [...p, opt.id]);
                        else setSelected([opt.id]);
                      }}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-fast
                        ${result
                          ? isCorrect ? 'border-green-700 bg-green-950 text-green-300'
                            : isWrong ? 'border-red-700 bg-red-950 text-red-300'
                            : 'border-gray-800 text-gray-500'
                          : isSelected ? 'border-white bg-white text-black font-semibold'
                            : 'border-gray-800 hover:border-gray-600 text-gray-300'
                        }`}>
                      <span className="font-mono text-xs mr-3 opacity-50">{opt.id.toUpperCase()}.</span>
                      {opt.text}
                      {result && isCorrect && <CheckCircle2 size={14} className="float-right mt-0.5 text-green-400"/>}
                      {result && isWrong   && <XCircle size={14} className="float-right mt-0.5 text-red-400"/>}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Fill blank */}
            {q.type==='fill_blank' && !result && (
              <input className="input mt-2" placeholder="Type your answer..."
                value={selected[0]||''} onChange={e=>setSelected([e.target.value])}/>
            )}
          </div>

          {/* Hint */}
          {!result && q.hint && (
            <button onClick={()=>setShowHint(!showHint)}
              className="flex items-center gap-2 text-xs text-gray-500 hover:text-yellow-400 transition-fast">
              <Lightbulb size={12}/> {showHint ? q.hint : 'Show Hint'}
            </button>
          )}

          {/* Explain Feature (Coding only) */}
          {q.type === 'coding' && q.approach && (
            <div className="card border-gray-800 overflow-hidden">
              <button onClick={() => setShowExplain(!showExplain)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-900 transition-fast text-sm font-semibold">
                <span className="flex items-center gap-2 text-yellow-400"><HelpCircle size={16}/> Need Help? (Step-by-Step Approach)</span>
                <ChevronRight size={16} className={`transition-transform ${showExplain?'rotate-90':''}`}/>
              </button>
              {showExplain && (
                <div className="p-4 border-t border-gray-800 bg-gray-950">
                  <div className="prose prose-invert prose-sm max-w-none text-gray-300 whitespace-pre-wrap">
                    {q.approach}
                  </div>
                  
                  {q.optimal_solution && (
                    <div className="mt-4 pt-4 border-t border-gray-800">
                      <button onClick={() => setShowOptimal(!showOptimal)} className="btn btn-secondary btn-sm w-full">
                        {showOptimal ? 'Hide Optimal Solution' : 'Show Optimal Solution (HR Friendly)'}
                      </button>
                      {showOptimal && (
                        <pre className="mt-3 text-xs p-4 bg-black border border-gray-800 rounded-lg text-green-400 overflow-x-auto">
                          <code>{q.optimal_solution[q.code_language]}</code>
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MCQ Explanation */}
          {result && q.type !== 'coding' && (
            <div className={`card p-4 border-l-2 ${result.is_correct ? 'border-l-green-600' : 'border-l-red-600'}`}>
              <p className="text-xs font-bold mb-1 flex items-center gap-2">
                {result.is_correct
                  ? <><CheckCircle2 size={13} className="text-green-400"/> Correct!</>
                  : <><XCircle size={13} className="text-red-400"/> Incorrect</>
                }
              </p>
              <p className="text-xs text-gray-400 leading-relaxed">{result.explanation}</p>
            </div>
          )}

          {/* Actions (MCQ) */}
          {q.type !== 'coding' && (
            <div className="flex gap-3">
              {!result ? (
                <>
                  <button onClick={bookmark} className="btn btn-ghost btn-sm">
                    <BookmarkPlus size={14}/>
                  </button>
                  <button onClick={submitAnswer} disabled={selected.length===0||submitting}
                    className="btn btn-primary flex-1">
                    {submitting ? <Loader2 size={14} className="animate-spin"/> : 'Submit Answer'}
                  </button>
                </>
              ) : (
                <button onClick={nextQuestion} className="btn btn-primary w-full">
                  {qIdx+1>=questions.length ? 'Finish' : 'Next Question'} <ChevronRight size={14}/>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Code Editor & Runner */}
        {q.type === 'coding' && (
          <div className="flex-1 flex flex-col gap-4 min-h-[500px]">
            {/* Editor */}
            <div className="card flex-1 flex flex-col overflow-hidden">
              <div className="px-4 py-2 border-b border-gray-800 bg-gray-950 flex justify-between items-center">
                <span className="text-xs font-mono text-gray-500 uppercase">{q.code_language}</span>
              </div>
              <div className="flex-1 min-h-[300px]">
                <MonacoEditor
                  language={q.code_language==='cpp'?'cpp':q.code_language==='sql'?'sql':q.code_language}
                  theme="vs-dark"
                  value={codeAns}
                  onChange={v => setCodeAns(v||'')}
                  options={{ minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false }}
                />
              </div>
            </div>

            {/* Code Actions */}
            <div className="flex gap-3 justify-end">
              <button onClick={bookmark} className="btn btn-ghost btn-sm mr-auto">
                <BookmarkPlus size={14}/> Bookmark
              </button>
              
              {!result || !result.all_passed ? (
                <button onClick={submitAnswer} disabled={submitting || !codeAns.trim()} className="btn btn-primary">
                  {submitting ? <Loader2 size={16} className="animate-spin"/> : <><Play size={14}/> Run Tests</>}
                </button>
              ) : (
                <button onClick={nextQuestion} className="btn btn-primary">
                  {qIdx+1>=questions.length ? 'Finish' : 'Next Question'} <ChevronRight size={14}/>
                </button>
              )}
            </div>

            {/* Test Results Console */}
            {result && result.test_results && (
              <div className="card bg-black border-gray-800 overflow-hidden">
                <div className={`px-4 py-3 border-b border-gray-800 font-bold text-sm flex items-center gap-2
                  ${result.all_passed ? 'bg-green-950/30 text-green-400' : 'bg-red-950/30 text-red-400'}`}>
                  {result.all_passed ? <CheckCircle2 size={16}/> : <XCircle size={16}/>}
                  {result.all_passed ? 'All Test Cases Passed!' : 'Some Test Cases Failed'}
                </div>
                
                <div className="divide-y divide-gray-900 max-h-64 overflow-y-auto">
                  {result.test_results.map((tr: any, i: number) => (
                    <div key={i} className="p-4 text-xs font-mono">
                      <p className="mb-2 flex items-center gap-2">
                        <span className={`font-bold ${tr.passed ? 'text-green-400' : 'text-red-400'}`}>
                          Test Case {i+1}
                        </span>
                        {tr.passed ? <CheckCircle2 size={12} className="text-green-500"/> : <XCircle size={12} className="text-red-500"/>}
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-gray-500 mb-1">Input:</p>
                          <div className="bg-gray-900 p-2 rounded whitespace-pre-wrap">{tr.input}</div>
                        </div>
                        <div>
                          <p className="text-gray-500 mb-1">Expected Output:</p>
                          <div className="bg-gray-900 p-2 rounded whitespace-pre-wrap">{tr.expected}</div>
                        </div>
                      </div>
                      {!tr.passed && (
                        <div className="mt-3">
                          <p className="text-gray-500 mb-1">Your Output:</p>
                          <div className="bg-red-950/30 border border-red-900 p-2 rounded text-red-200 whitespace-pre-wrap">{tr.actual || tr.stderr || '(No output)'}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
