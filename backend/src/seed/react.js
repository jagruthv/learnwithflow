const seedReact = async (client) => {
  console.log('  ▶ Seeding React Complete Curriculum...');

  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='react'`);
  const sid = subject.id;

  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Volume 1: Components & State']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Volume 2: Hooks & Side Effects'])
  ]);
  const v1 = vols[0].rows[0].id;
  const v2 = vols[1].rows[0].id;

  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'JSX & Virtual DOM']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v2, sid, 'useEffect & Component Lifecycle'])
  ]);
  const [c_jsx, c_hooks] = chaps.map(c => c.rows[0].id);

  const concepts = [
    {
      ch: c_jsx, title: 'The Virtual DOM', code_language: 'javascript',
      content: `Directly manipulating the real DOM (like using \`document.getElementById\`) is slow.\n\nReact uses a Virtual DOM—a lightweight, in-memory representation of the real DOM. When state changes, React creates a new Virtual DOM tree, compares it with the previous one (a process called "Diffing" using a heuristic O(N) algorithm), and figures out exactly which nodes changed. It then updates ONLY those specific nodes in the real DOM (Reconciliation).\n\n**Interview Tip:** Always mention "Diffing" and "Reconciliation" when asked how React is fast.`,
      code_example: `// JSX looks like HTML but compiles to React.createElement()\nconst element = <h1 className="title">Hello</h1>;\n\n// Under the hood:\n// React.createElement('h1', {className: 'title'}, 'Hello');`
    },
    {
      ch: c_hooks, title: 'The useEffect Dependency Array', code_language: 'javascript',
      content: `The dependency array controls when \`useEffect\` runs.\n- **No array**: Runs after EVERY render.\n- **Empty array \`[]\`**: Runs ONCE on mount (like componentDidMount).\n- **Array with variables \`[data]\`**: Runs on mount AND whenever \`data\` changes.\n\n**Warning:** If you update a state variable inside a useEffect without an empty dependency array, you will cause an infinite rendering loop!`,
      code_example: `useEffect(() => {\n  // This runs ONLY once when the component mounts\n  fetchData();\n}, []);`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, code_example, code_language, sort_order) VALUES($1,$2,$3,$4,$5,1)`, [c.ch, c.title, c.content, c.code_example, c.code_language]);
  }

  const qs = [
    {
      ch: c_hooks, type: 'code_output', diff: 'medium',
      q: 'If `count` is updated via a button click, what happens in this component?',
      code_snippet: `useEffect(() => {\n  console.log("Effect run");\n});\n// Note: There is NO dependency array provided`,
      code_language: 'javascript',
      options: [{id:'a',text:'It logs once on mount'}, {id:'b',text:'It logs on mount and every time count changes'}, {id:'c',text:'It causes an infinite loop'}, {id:'d',text:'It throws an error'}],
      ans: ['b'],
      exp: 'Without a dependency array, useEffect runs after EVERY single render, which includes the initial mount and any subsequent state updates.',
      company_tags: ['amazon', 'tcs', 'meta']
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, code_snippet, code_language, options, correct_answers, explanation, company_tags) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [q.ch, sid, q.type, q.diff, q.q, q.code_snippet, q.code_language, q.options?JSON.stringify(q.options):null, q.ans, q.exp, q.company_tags]
    );
  }

  console.log(`     React fully seeded.`);
};
module.exports = seedReact;
