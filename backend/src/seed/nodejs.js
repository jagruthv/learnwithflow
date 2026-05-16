const seedNodeJS = async (client) => {
  console.log('  ▶ Seeding NodeJS Complete Curriculum...');

  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='nodejs'`);
  const sid = subject.id;

  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Volume 1: Node.js Architecture']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Volume 2: Express & APIs'])
  ]);
  const v1 = vols[0].rows[0].id;
  const v2 = vols[1].rows[0].id;

  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'Event Loop & Non-Blocking I/O']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v2, sid, 'Middleware & Routing'])
  ]);
  const [c_eventloop, c_express] = chaps.map(c => c.rows[0].id);

  const concepts = [
    {
      ch: c_eventloop, title: 'The Event Loop (Libuv)', code_language: 'javascript',
      content: `Node.js is single-threaded but supports concurrency via the Event Loop and asynchronous I/O.\n\nWhen a non-blocking operation (like reading a file or making a network request) is called, Node offloads it to the C++ Libuv thread pool. The main thread continues executing. Once the background task finishes, its callback is pushed to the Event Queue, which the Event Loop eventually picks up and executes on the main thread.\n\n**FAANG Tip:** Never run CPU-intensive tasks (like heavy mathematical computations) on the main thread, or you will block the Event Loop and bring down the entire server for all users!`,
      code_example: `const fs = require('fs');\n\nconsole.log('1. Start');\n\n// Asynchronous non-blocking\nfs.readFile('data.txt', (err, data) => {\n  console.log('3. File Read Complete');\n});\n\nconsole.log('2. End');\n\n// Output:\n// 1. Start\n// 2. End\n// 3. File Read Complete`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, code_example, code_language, sort_order) VALUES($1,$2,$3,$4,$5,1)`, [c.ch, c.title, c.content, c.code_example, c.code_language]);
  }

  const qs = [
    {
      ch: c_eventloop, type: 'mcq_single', diff: 'medium',
      q: 'Which library does Node.js use to implement its Event Loop and asynchronous I/O?',
      options: [{id:'a',text:'V8 Engine'}, {id:'b',text:'Libuv'}, {id:'c',text:'Nginx'}, {id:'d',text:'Express'}],
      ans: ['b'],
      exp: 'Libuv is a multi-platform C library that provides support for asynchronous I/O based on event loops. V8 is just the JS execution engine.',
      company_tags: ['amazon', 'tcs', 'cognizant']
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, code_language, options, correct_answers, explanation, company_tags) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [q.ch, sid, q.type, q.diff, q.q, q.code_language, q.options?JSON.stringify(q.options):null, q.ans, q.exp, q.company_tags]
    );
  }

  console.log(`     NodeJS fully seeded.`);
};
module.exports = seedNodeJS;
