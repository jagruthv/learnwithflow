const seedHTMLCSS = async (client) => {
  console.log('  ▶ Seeding HTML/CSS Complete Curriculum...');

  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='html-css'`);
  const sid = subject.id;

  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Volume 1: HTML5 Semantic Structure']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Volume 2: CSS Layouts (Flexbox & Grid)'])
  ]);
  const v1 = vols[0].rows[0].id;
  const v2 = vols[1].rows[0].id;

  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'Semantic Tags & SEO']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v2, sid, 'Flexbox & Positioning'])
  ]);
  const [c_html, c_css] = chaps.map(c => c.rows[0].id);

  const concepts = [
    {
      ch: c_html, title: 'Semantic HTML5', code_language: 'html',
      content: `Semantic HTML means using tags that accurately describe their purpose. Instead of using \`<div>\` for everything, you use tags like \`<header>\`, \`<nav>\`, \`<article>\`, \`<section>\`, and \`<footer>\`.\n\n**Why does it matter?**\n1. **SEO:** Search engines (like Google) use semantic tags to understand the content structure and rank your page.\n2. **Accessibility:** Screen readers rely on semantic tags to help visually impaired users navigate the page.`,
      code_example: `<!-- Bad -->\n<div class="header">My Website</div>\n<div class="content">...</div>\n\n<!-- Good -->\n<header>My Website</header>\n<main>...</main>`
    },
    {
      ch: c_css, title: 'Centering a div with Flexbox', code_language: 'css',
      content: `The absolute easiest way to perfectly center a child element both vertically and horizontally inside a parent container is using CSS Flexbox.\n\nYou simply apply \`display: flex\` to the parent, then align the items across the main axis (justify-content) and cross axis (align-items).`,
      code_example: `.parent {\n  display: flex;\n  justify-content: center; /* Horizontal Center */\n  align-items: center;     /* Vertical Center */\n  height: 100vh;\n}`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, code_example, code_language, sort_order) VALUES($1,$2,$3,$4,$5,1)`, [c.ch, c.title, c.content, c.code_example, c.code_language]);
  }

  const qs = [
    {
      ch: c_css, type: 'mcq_single', diff: 'easy',
      q: 'Which CSS property is used to change the background color of an element?',
      options: [{id:'a',text:'color'}, {id:'b',text:'bgcolor'}, {id:'c',text:'background-color'}, {id:'d',text:'bg-color'}],
      ans: ['c'],
      exp: '`background-color` is the standard CSS property for setting background colors. `color` sets the text color.',
      company_tags: ['tcs', 'cognizant']
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, options, correct_answers, explanation, company_tags) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [q.ch, sid, q.type, q.diff, q.q, q.options?JSON.stringify(q.options):null, q.ans, q.exp, q.company_tags]
    );
  }

  console.log(`     HTML/CSS fully seeded.`);
};
module.exports = seedHTMLCSS;
