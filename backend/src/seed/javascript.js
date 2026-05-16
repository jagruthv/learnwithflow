module.exports = async function seedJS(client) {
  console.log('  ▶ Seeding JavaScript...');
  const { rows: [sub] } = await client.query(`SELECT id FROM subjects WHERE slug='javascript'`);
  const sid = sub.id;

  const { rows: [vol1] } = await client.query(
    `INSERT INTO volumes(subject_id,title,sort_order) VALUES($1,'JS Core Concepts',1) RETURNING id`,[sid]);
  const { rows: [ch1] } = await client.query(
    `INSERT INTO chapters(volume_id,subject_id,title,sort_order,estimated_minutes)
     VALUES($1,$2,'Closures, Scope & Hoisting',1,35) RETURNING id`,[vol1.id, sid]);

  const { rows: [vol2] } = await client.query(
    `INSERT INTO volumes(subject_id,title,sort_order) VALUES($1,'Async JavaScript',2) RETURNING id`,[sid]);
  const { rows: [ch2] } = await client.query(
    `INSERT INTO chapters(volume_id,subject_id,title,sort_order,estimated_minutes)
     VALUES($1,$2,'Promises, Async/Await & Event Loop',1,40) RETURNING id`,[vol2.id, sid]);

  const { rows: [vol3] } = await client.query(
    `INSERT INTO volumes(subject_id,title,sort_order) VALUES($1,'ES6+ & DOM',3) RETURNING id`,[sid]);
  const { rows: [ch3] } = await client.query(
    `INSERT INTO chapters(volume_id,subject_id,title,sort_order,estimated_minutes)
     VALUES($1,$2,'ES6+ Features',1,30) RETURNING id`,[vol3.id, sid]);

  await client.query(`INSERT INTO concepts(chapter_id,title,content,code_example,code_language,sort_order) VALUES
    ($1,'Closures','A closure gives a function access to its outer scope even after the outer function returns. Created every time a function is created.',
    'function counter() {\\n  let count = 0;\\n  return () => ++count;\\n}\\nconst c = counter();\\nc(); // 1\\nc(); // 2','javascript',1),
    ($1,'Hoisting','var declarations and function declarations are hoisted to top of scope. let/const are hoisted but NOT initialized (Temporal Dead Zone).',
    'console.log(x); // undefined (not error)\\nvar x = 5;\\nconsole.log(y); // ReferenceError\\nlet y = 5;','javascript',2)`,
    [ch1.id]);

  await client.query(`INSERT INTO concepts(chapter_id,title,content,code_example,code_language,sort_order) VALUES
    ($1,'Event Loop','JS is single-threaded. Call Stack -> Web APIs -> Callback Queue -> Event Loop. Microtasks (Promises) run before macrotasks (setTimeout).',null,null,1),
    ($1,'Promise States','Pending -> Fulfilled (resolve) or Rejected (reject). .then() for fulfilled, .catch() for rejected, .finally() for both.',
    'fetch(url)\\n  .then(res => res.json())\\n  .catch(err => console.error(err))\\n  .finally(() => setLoading(false));','javascript',2)`,
    [ch2.id]);

  await client.query(`INSERT INTO concepts(chapter_id,title,content,code_example,code_language,sort_order) VALUES
    ($1,'Destructuring & Spread','Destructuring extracts values from arrays/objects. Spread (...) expands iterables.',
    'const {name, age=25} = user;\\nconst [first, ...rest] = arr;\\nconst merged = {...obj1, ...obj2};','javascript',1),
    ($1,'Arrow Functions','No own this binding. Cannot be used as constructors. Implicit return for single expressions.',
    'const add = (a,b) => a+b;\\nconst sq = n => n*n;\\nconst greet = name => ({ message: "Hi " + name });','javascript',2)`,
    [ch3.id]);

  const qs = [
    {ch:ch1.id,type:'code_output',diff:'easy',
     q:'What is the output?',
     code:'console.log(typeof null);',lang:'javascript',
     opts:[{id:'a',text:'"null"'},{id:'b',text:'"object"'},{id:'c',text:'"undefined"'},{id:'d',text:'"string"'}],
     ans:['b'],exp:'typeof null === "object" is a famous JS bug retained for backward compatibility.',
     tags:['typeof','quirks'],co:['google','amazon']},
    {ch:ch1.id,type:'code_output',diff:'easy',
     q:'What is logged?',
     code:'var x=1;\\nfunction test(){\\n  console.log(x);\\n  var x=2;\\n}\\ntest();',lang:'javascript',
     opts:[{id:'a',text:'1'},{id:'b',text:'2'},{id:'c',text:'undefined'},{id:'d',text:'ReferenceError'}],
     ans:['c'],exp:'var x inside test() is hoisted to top of function as undefined, shadowing outer x. So console.log(x) prints undefined.',
     tags:['hoisting','var'],co:['amazon','google','meta']}
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id,subject_id,type,difficulty,question_text,code_snippet,
       code_language,options,correct_answers,explanation,tags,company_tags)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [q.ch,sid,q.type,q.diff,q.q,q.code||null,q.lang||null,
       q.opts?JSON.stringify(q.opts):null,q.ans,q.exp,q.tags||[],q.co||[]]
    );
  }
  console.log(`     JS: ${qs.length} questions seeded.`);
};
