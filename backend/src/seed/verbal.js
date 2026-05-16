const seedVerbal = async (client) => {
  console.log('  ▶ Seeding Verbal & Non-Verbal Complete Curriculum...');

  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='verbal'`);
  const sid = subject.id;

  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Volume 1: Verbal Ability']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Volume 2: Non-Verbal Reasoning'])
  ]);
  const v1 = vols[0].rows[0].id;
  const v2 = vols[1].rows[0].id;

  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'Reading Comprehension']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v1, sid, 'Sentence Correction & Grammar']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v2, sid, 'Pattern Completion & Analogy'])
  ]);
  const [c_rc, c_grammar, c_pattern] = chaps.map(c => c.rows[0].id);

  const concepts = [
    {
      ch: c_grammar, title: 'Subject-Verb Agreement Rules',
      content: `The most tested grammar rule in placement exams is Subject-Verb Agreement.\n\n### Key Rules:\n1. If two subjects are joined by "and", they require a plural verb. (e.g., *The cat and the dog are playing.*)\n2. If two subjects are joined by "or", "nor", "either...or", "neither...nor", the verb agrees with the subject CLOSER to it. (e.g., *Neither the manager nor the employees **were** present.*)\n3. Collective nouns (team, jury, family) usually take a singular verb if they act as one unit.\n\n**MNC Tip:** Watch out for "along with", "as well as", or "in addition to". They DO NOT make a singular subject plural. (e.g., *The CEO, along with his managers, **is** attending the meeting.*)`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, sort_order) VALUES($1,$2,$3,1)`, [c.ch, c.title, c.content]);
  }

  const qs = [
    {
      ch: c_grammar, type: 'mcq_single', diff: 'medium',
      q: 'Identify the segment containing a grammatical error: "Each of the students in the computer class have to type their own research paper this semester."',
      options: [
        {id:'a',text:'Each of the students'}, 
        {id:'b',text:'in the computer class'}, 
        {id:'c',text:'have to type'}, 
        {id:'d',text:'their own research paper'}
      ],
      ans: ['c'],
      exp: 'The subject is "Each", which is singular. Therefore, the verb must be singular ("has to type"), not plural ("have to type").',
      company_tags: ['tcs', 'wipro']
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, options, correct_answers, explanation, company_tags) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [q.ch, sid, q.type, q.diff, q.q, q.options?JSON.stringify(q.options):null, q.ans, q.exp, q.company_tags]
    );
  }

  console.log(`     Verbal fully seeded.`);
};
module.exports = seedVerbal;
