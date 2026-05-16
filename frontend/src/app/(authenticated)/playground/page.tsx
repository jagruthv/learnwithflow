'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Play, Save, Trash2, Loader2, Plus, ChevronDown } from 'lucide-react';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const LANGS = ['javascript','java','python','cpp','c','sql'];
const STARTERS: Record<string,string> = {
  javascript: '// JavaScript\nconsole.log("Hello, World!");',
  java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}',
  python: '# Python\nprint("Hello, World!")',
  cpp: '#include<iostream>\nusing namespace std;\nint main(){\n    cout<<"Hello, World!"<<endl;\n    return 0;\n}',
  c: '#include<stdio.h>\nint main(){\n    printf("Hello, World!\\n");\n    return 0;\n}',
  sql: '-- SQLite\nSELECT "Hello, World!" AS greeting;',
};

export default function PlaygroundPage() {
  const [lang, setLang]       = useState('javascript');
  const [code, setCode]       = useState(STARTERS.javascript);
  const [stdin, setStdin]     = useState('');
  const [output, setOutput]   = useState('');
  const [running, setRunning] = useState(false);
  const [snippets, setSnippets] = useState<any[]>([]);
  const [saving, setSaving]   = useState(false);
  const [title, setTitle]     = useState('');
  const editorRef = useRef<any>(null);

  useEffect(() => {
    api.get('/code/snippets').then(r => setSnippets(r.data)).catch(()=>{});
  }, []);

  function changeLang(l: string) {
    setLang(l);
    setCode(STARTERS[l] || '');
    setOutput('');
  }

  async function run() {
    setRunning(true);
    setOutput('Running...');
    try {
      const { data } = await api.post('/code/run', { language: lang, source_code: code, stdin });
      let out = '';
      if (data.compile_output) out += `[Compile]\n${data.compile_output}\n`;
      if (data.stdout)         out += data.stdout;
      if (data.stderr)         out += `\n[stderr]\n${data.stderr}`;
      if (!out.trim())         out = '(no output)';
      out += `\n\n[Status: ${data.status} | Exit: ${data.exit_code ?? '?'}]`;
      setOutput(out);
    } catch (e: any) {
      setOutput(e.response?.data?.error || 'Execution failed');
    } finally { setRunning(false); }
  }

  async function save() {
    if (!title.trim()) { toast.error('Add a title first'); return; }
    setSaving(true);
    try {
      const { data } = await api.post('/code/snippets', { title, language: lang, code });
      setSnippets(p => [data, ...p]);
      toast.success('Snippet saved!');
      setTitle('');
    } catch { toast.error('Save failed'); }
    finally { setSaving(false); }
  }

  async function deleteSnippet(id: string) {
    await api.delete(`/code/snippets/${id}`);
    setSnippets(p => p.filter(s => s.id !== id));
    toast.success('Deleted');
  }

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: '100vh' }}>
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-gray-900 bg-gray-950 flex-shrink-0">
        <div className="flex items-center gap-2 bg-gray-900 rounded-md px-3 py-1.5 border border-gray-800">
          <select value={lang} onChange={e=>changeLang(e.target.value)}
            className="bg-transparent text-sm font-mono text-white outline-none cursor-pointer">
            {LANGS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
          <ChevronDown size={12} className="text-gray-500"/>
        </div>

        <input value={title} onChange={e=>setTitle(e.target.value)}
          placeholder="Snippet title..."
          className="input flex-1 max-w-xs py-1.5 text-sm"/>

        <button onClick={save} disabled={saving} className="btn btn-secondary btn-sm">
          {saving ? <Loader2 size={12} className="animate-spin"/> : <><Save size={12}/> Save</>}
        </button>

        <button onClick={run} disabled={running}
          className="btn btn-primary btn-sm ml-auto">
          {running ? <Loader2 size={12} className="animate-spin"/> : <><Play size={12}/> Run</>}
        </button>
      </div>

      {/* Main */}
      <div className="flex flex-1 overflow-hidden">
        {/* Editor */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1">
            <MonacoEditor
              height="100%"
              language={lang === 'cpp' ? 'cpp' : lang === 'sql' ? 'sql' : lang}
              value={code}
              onChange={v => setCode(v||'')}
              onMount={e => { editorRef.current = e; }}
              theme="vs-dark"
              options={{
                fontSize: 14, fontFamily: 'JetBrains Mono, monospace',
                minimap: { enabled: false },
                padding: { top: 16 }, lineNumbers: 'on',
                scrollBeyondLastLine: false, automaticLayout: true,
                tabSize: 2,
              }}
            />
          </div>
          {/* Stdin + Output */}
          <div className="flex border-t border-gray-900" style={{height:'200px'}}>
            <div className="flex-1 border-r border-gray-900 flex flex-col">
              <p className="text-xs text-gray-600 px-3 py-1.5 border-b border-gray-900 font-mono">stdin</p>
              <textarea value={stdin} onChange={e=>setStdin(e.target.value)}
                className="flex-1 bg-black text-sm font-mono text-gray-300 p-3 resize-none outline-none"
                placeholder="Input (optional)..."/>
            </div>
            <div className="flex-1 flex flex-col">
              <p className="text-xs text-gray-600 px-3 py-1.5 border-b border-gray-900 font-mono">output</p>
              <pre className={`flex-1 p-3 text-sm font-mono overflow-auto
                ${output.includes('Error')||output.includes('stderr') ? 'text-red-400' : 'text-green-400'}`}>
                {output || 'Run your code to see output here...'}
              </pre>
            </div>
          </div>
        </div>

        {/* Snippets panel */}
        {snippets.length > 0 && (
          <aside className="w-56 border-l border-gray-900 bg-gray-950 overflow-y-auto flex-shrink-0">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest px-4 py-3 border-b border-gray-900">
              Saved Snippets
            </p>
            <div className="p-2 space-y-1">
              {snippets.map(s => (
                <div key={s.id}
                  className="flex items-center gap-2 p-2 rounded hover:bg-gray-900 group transition-fast cursor-pointer"
                  onClick={() => { setLang(s.language); setCode(s.code); }}>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{s.title}</p>
                    <p className="text-xs text-gray-600 font-mono">{s.language}</p>
                  </div>
                  <button onClick={e=>{e.stopPropagation();deleteSnippet(s.id);}}
                    className="text-gray-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-fast">
                    <Trash2 size={11}/>
                  </button>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
