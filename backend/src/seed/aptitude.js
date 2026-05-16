const seedAptitude = async (client) => {
  console.log('  ▶ Seeding Aptitude Complete Curriculum...');

  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='aptitude'`);
  const sid = subject.id;

  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Volume 1: Quantitative Aptitude']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Volume 2: Logical Reasoning'])
  ]);
  const v1 = vols[0].rows[0].id;
  const v2 = vols[1].rows[0].id;

  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'Time & Work']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v1, sid, 'Time, Speed & Distance']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v2, sid, 'Blood Relations']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v2, sid, 'Number Series'])
  ]);
  const [c_work, c_speed, c_blood, c_series] = chaps.map(c => c.rows[0].id);

  const concepts = [
    {
      ch: c_work, title: 'The LCM Method for Time & Work',
      content: `The easiest way to solve Time & Work problems is the LCM (Least Common Multiple) method.\n\nIf Person A takes 10 days to finish a job, and Person B takes 15 days, assume the Total Work is the LCM of (10, 15) = 30 units.\n\nNow find the efficiency (Work per day):\n- A's Efficiency = 30 / 10 = 3 units/day\n- B's Efficiency = 30 / 15 = 2 units/day\n\nCombined Efficiency = 5 units/day.\nTotal Time = Total Work / Combined Efficiency = 30 / 5 = 6 days.\n\n**TCS Tip:** Almost all TCS NQT Time & Work problems can be solved in 30 seconds using this method.`
    },
    {
      ch: c_speed, title: 'Average Speed Formula',
      content: `If a person covers a certain distance at speed \`x\` km/h and an equal distance at speed \`y\` km/h, the average speed during the whole journey is NOT \`(x+y)/2\`.\n\nThe correct formula for Average Speed over equal distances is:\n**Average Speed = (2xy) / (x + y)**`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, sort_order) VALUES($1,$2,$3,1)`, [c.ch, c.title, c.content]);
  }

  // Formulas
  await client.query(`INSERT INTO formulas(chapter_id, subject_id, title, formula, explanation, tags) VALUES($1,$2,$3,$4,$5,$6)`, [
    c_speed, sid, 'Relative Speed',
    `Same Direction: Relative Speed = |Speed A - Speed B|\nOpposite Direction: Relative Speed = Speed A + Speed B`,
    'Used extensively in Trains crossing problems.',
    ['{speed}', '{formula}']
  ]);

  const qs = [
    {
      ch: c_work, type: 'mcq_single', diff: 'medium',
      q: 'A can do a piece of work in 15 days and B in 20 days. If they work on it together for 4 days, what fraction of the work is left?',
      options: [{id:'a',text:'1/4'}, {id:'b',text:'1/10'}, {id:'c',text:'7/15'}, {id:'d',text:'8/15'}],
      ans: ['d'],
      exp: 'A\'s 1 day work = 1/15. B\'s 1 day work = 1/20. Together 1 day = (1/15 + 1/20) = 7/60. In 4 days they complete = 4 * (7/60) = 7/15. Remaining = 1 - (7/15) = 8/15.',
      company_tags: ['tcs', 'infosys']
    },
    {
      ch: c_series, type: 'mcq_single', diff: 'medium',
      q: 'Find the next number in the series: 2, 6, 12, 20, 30, ...',
      options: [{id:'a',text:'40'}, {id:'b',text:'42'}, {id:'c',text:'44'}, {id:'d',text:'48'}],
      ans: ['b'],
      exp: 'The differences are consecutive even numbers: +4, +6, +8, +10. The next difference is +12. So 30 + 12 = 42. Alternatively, pattern is 1*2, 2*3, 3*4, 4*5, 5*6, 6*7 = 42.',
      company_tags: ['wipro', 'cognizant']
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, options, correct_answers, explanation, company_tags) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [q.ch, sid, q.type, q.diff, q.q, q.options?JSON.stringify(q.options):null, q.ans, q.exp, q.company_tags]
    );
  }

  console.log(`     Aptitude fully seeded.`);
};
module.exports = seedAptitude;
