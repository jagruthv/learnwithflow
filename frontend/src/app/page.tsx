'use client';
import Link from 'next/link';
import { ArrowRight, Code2, BookOpen, Trophy, Zap, CheckCircle2 } from 'lucide-react';

const subjects = [
  { name: 'Java', color: '#E25A1C', topics: 12, questions: 150 },
  { name: 'DSA', color: '#8B5CF6', topics: 15, questions: 150 },
  { name: 'JavaScript', color: '#F7DF1E', topics: 10, questions: 130 },
  { name: 'Python', color: '#3776AB', topics: 10, questions: 130 },
  { name: 'SQL', color: '#336791', topics: 8, questions: 120 },
  { name: 'React', color: '#61DAFB', topics: 8, questions: 120 },
  { name: 'OOPs', color: '#EC4899', topics: 6, questions: 100 },
  { name: 'Node.js', color: '#68A063', topics: 7, questions: 110 },
  { name: 'Aptitude', color: '#F59E0B', topics: 10, questions: 150 },
  { name: 'Verbal', color: '#10B981', topics: 8, questions: 130 },
  { name: 'HTML & CSS', color: '#E44D26', topics: 6, questions: 100 },
  { name: 'System Design', color: '#6366F1', topics: 5, questions: 80 },
];

const companies = ['TCS', 'Infosys', 'Wipro', 'Cognizant', 'Google', 'Amazon', 'Meta', 'Apple', 'Microsoft'];

const features = [
  { icon: BookOpen, title: 'Chapter-wise Learning', desc: 'Structured volumes → chapters → concepts with rich content and code examples' },
  { icon: Zap, title: 'Formula Quick Revision', desc: 'Key formulas and cheat sheets after every chapter for fast revision before exams' },
  { icon: Code2, title: 'In-browser Code Editor', desc: 'Write and run Java, Python, JavaScript, C++ code directly in the browser' },
  { icon: Trophy, title: 'Placement-focused Q&A', desc: '120–150 questions per topic: Easy → Medium → Hard, tagged by company' },
  { icon: CheckCircle2, title: 'Track Your Progress', desc: 'Visual progress rings, weak area detection, and accuracy stats per subject' },
  { icon: ArrowRight, title: 'Timed Exam Mode', desc: 'Full-length timed exams with instant post-exam analysis and explanations' },
];

export default function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#000', color: '#fff' }}>
      {/* ── Top Nav ─────────────────────────────────────────── */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #111' }}>
        <div style={{ margin: '0 auto', maxWidth: '1100px', padding: '0 24px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '30px', height: '30px', background: '#fff', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: '#000', fontWeight: 900, fontSize: '11px' }}>LF</span>
            </div>
            <span style={{ fontWeight: 700, fontSize: '15px' }}>LearnWithFlow</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
            <Link href="/register" className="btn btn-primary btn-sm">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────── */}
      <section style={{ paddingTop: '180px', paddingBottom: '100px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Background glow */}
        <div style={{ position: 'absolute', top: '80px', left: '50%', transform: 'translateX(-50%)', width: '600px', height: '400px', background: 'radial-gradient(ellipse, rgba(255,255,255,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ margin: '0 auto', maxWidth: '800px', padding: '0 24px', position: 'relative' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '999px', border: '1px solid #222', fontSize: '12px', color: '#888', marginBottom: '32px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80', display: 'inline-block' }} />
            1500+ questions across 13 subjects — free forever
          </div>

          <h1 style={{ fontSize: 'clamp(48px, 8vw, 80px)', fontWeight: 900, lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: '24px' }}>
            From Zero to<br />
            <span style={{ color: '#fff' }}>Placement Ready.</span>
          </h1>

          <p style={{ fontSize: '18px', color: '#888', lineHeight: 1.7, maxWidth: '560px', margin: '0 auto 40px' }}>
            Learn concepts chapter-by-chapter, practice 100–150 questions per topic,
            write and run code in the browser, and ace TCS, Infosys, Google &amp; FAANG interviews.
          </p>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/register" className="btn btn-primary btn-lg">
              Start Learning Free <ArrowRight size={18} />
            </Link>
            <Link href="/subjects" className="btn btn-secondary btn-lg">
              Browse Subjects
            </Link>
          </div>

          {/* Stats */}
          <div style={{ marginTop: '72px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px', maxWidth: '400px', margin: '72px auto 0' }}>
            {[['1500+', 'Questions'], ['13', 'Subjects'], ['9+', 'Companies']].map(([n, l]) => (
              <div key={l} style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '32px', fontWeight: 900, lineHeight: 1 }}>{n}</p>
                <p style={{ fontSize: '13px', color: '#555', marginTop: '6px' }}>{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Subject Grid ────────────────────────────────────── */}
      <section style={{ padding: '80px 24px', background: '#0a0a0a' }}>
        <div style={{ margin: '0 auto', maxWidth: '1100px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, textAlign: 'center', marginBottom: '8px', letterSpacing: '-0.02em' }}>All Subjects</h2>
          <p style={{ color: '#555', textAlign: 'center', marginBottom: '48px', fontSize: '15px' }}>Every topic you need to crack any placement</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
            {subjects.map((s) => (
              <Link key={s.name} href={`/subjects/${s.name.toLowerCase().replace(/[\s.&]+/g, '-')}`}
                style={{ display: 'block', background: '#111', border: '1px solid #1a1a1a', borderRadius: '12px', padding: '24px 20px', textDecoration: 'none', color: '#fff', transition: 'border-color 0.2s ease' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#fff')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#1a1a1a')}>
                <div style={{ width: '32px', height: '4px', borderRadius: '2px', background: s.color, marginBottom: '20px' }} />
                <h3 style={{ fontWeight: 700, fontSize: '14px', marginBottom: '6px' }}>{s.name}</h3>
                <p style={{ fontSize: '12px', color: '#555' }}>{s.topics} chapters · {s.questions} Qs</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────── */}
      <section style={{ padding: '80px 24px' }}>
        <div style={{ margin: '0 auto', maxWidth: '1100px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, textAlign: 'center', marginBottom: '8px', letterSpacing: '-0.02em' }}>Everything You Need</h2>
          <p style={{ color: '#555', textAlign: 'center', marginBottom: '48px', fontSize: '15px' }}>Built specifically for placement preparation</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} style={{ background: '#111', border: '1px solid #1a1a1a', borderRadius: '12px', padding: '28px 24px' }}>
                <div style={{ width: '40px', height: '40px', background: '#1a1a1a', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Icon size={18} color="#fff" />
                </div>
                <h3 style={{ fontWeight: 700, fontSize: '15px', marginBottom: '8px' }}>{title}</h3>
                <p style={{ fontSize: '13px', color: '#666', lineHeight: 1.6 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Company Prep ────────────────────────────────────── */}
      <section style={{ padding: '80px 24px', background: '#0a0a0a' }}>
        <div style={{ margin: '0 auto', maxWidth: '800px', textAlign: 'center' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px', letterSpacing: '-0.02em' }}>Crack Any Company</h2>
          <p style={{ color: '#555', marginBottom: '40px', fontSize: '15px' }}>Questions tagged and curated by company interview patterns</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px' }}>
            {companies.map((c) => (
              <span key={c} style={{ padding: '10px 20px', border: '1px solid #222', borderRadius: '8px', fontSize: '14px', fontWeight: 500, color: '#aaa', cursor: 'pointer', transition: 'all 0.15s ease' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#555'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#222'; (e.currentTarget as HTMLElement).style.color = '#aaa'; }}>
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────── */}
      <section style={{ padding: '120px 24px', textAlign: 'center' }}>
        <h2 style={{ fontSize: '48px', fontWeight: 900, marginBottom: '16px', letterSpacing: '-0.03em' }}>Ready to get placed?</h2>
        <p style={{ color: '#555', marginBottom: '40px', fontSize: '16px' }}>Free forever. No credit card. Just learn.</p>
        <Link href="/register" className="btn btn-primary btn-lg">
          Create Free Account <ArrowRight size={18} />
        </Link>
      </section>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer style={{ padding: '32px 24px', borderTop: '1px solid #111', textAlign: 'center', fontSize: '12px', color: '#444' }}>
        © 2025 LearnWithFlow. Built for students, by students.
      </footer>
    </div>
  );
}
