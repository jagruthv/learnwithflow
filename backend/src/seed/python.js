const seedPython = async (client) => {
  console.log('  ▶ Seeding Python Complete Curriculum...');

  // 1. Get Subject ID
  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='python'`);
  const sid = subject.id;

  // 2. Volumes
  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Volume 1: Python Basics & Data Types']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Volume 2: Functions, OOP & Advanced Python'])
  ]);
  const v1 = vols[0].rows[0].id;
  const v2 = vols[1].rows[0].id;

  // 3. Chapters
  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'Variables & Control Flow']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v1, sid, 'Lists, Tuples & Dictionaries']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v2, sid, 'Functions & List Comprehensions']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v2, sid, 'Object Oriented Python'])
  ]);
  const [c_basics, c_ds, c_funcs, c_oop] = chaps.map(c => c.rows[0].id);

  // 4. Concepts
  const concepts = [
    {
      ch: c_ds, title: 'Lists vs Tuples', code_language: 'python',
      content: `### Lists\nLists are mutable arrays in Python. You can append, remove, and modify them.\n\n### Tuples\nTuples are immutable. Once created, you cannot change them. They are faster than lists and are used for fixed data.\n\n**Interview Tip:** Always mention memory efficiency. Tuples use less memory than lists because Python doesn't need to over-allocate memory for dynamic resizing.`,
      code_example: `my_list = [1, 2, 3]\nmy_list.append(4)\n\nmy_tuple = (1, 2, 3)\n# my_tuple[0] = 5  <-- This throws TypeError`
    },
    {
      ch: c_funcs, title: 'List Comprehensions', code_language: 'python',
      content: `List comprehensions provide a concise way to create lists based on existing lists.\nFormat: \`[expression for item in iterable if condition]\`\n\n**FAANG Tip:** Using comprehensions is considered "Pythonic". It is usually faster than using a standard for-loop due to underlying C implementation in Python.`,
      code_example: `squares = [x**2 for x in range(10) if x % 2 == 0]`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, code_example, code_language, sort_order) VALUES($1,$2,$3,$4,$5,1)`, [c.ch, c.title, c.content, c.code_example, c.code_language]);
  }

  // 5. Questions with Explain Feature
  const qs = [
    // MCQ
    {
      ch: c_basics, type: 'code_output', diff: 'medium',
      q: 'What is the output of the following code?',
      code_snippet: `a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)`,
      code_language: 'python',
      options: [{id:'a',text:'[1, 2, 3]'}, {id:'b',text:'[1, 2, 3, 4]'}, {id:'c',text:'Error'}, {id:'d',text:'[4]'}],
      ans: ['b'],
      exp: 'In Python, lists are passed by reference. Assigning `b = a` does not create a copy; it points to the same object in memory. Modifying `b` modifies `a`.',
      company_tags: ['tcs', 'cognizant']
    },
    
    // Coding Problem: Reverse String
    {
      ch: c_basics, type: 'coding', diff: 'easy',
      q: 'Write a Python function `reverse_string(s)` that takes a string and returns it reversed.',
      code_language: 'python',
      starter_code: JSON.stringify({ python: `def reverse_string(s):\n    # Write code here\n    pass` }),
      driver_code: JSON.stringify({
        python: `import sys
if __name__ == "__main__":
    input_str = sys.stdin.read().strip()
    if input_str:
        print(reverse_string(input_str), end='')`
      }),
      test_cases: JSON.stringify([
        { input: 'hello', expected_output: 'olleh', hidden: false },
        { input: 'python', expected_output: 'nohtyp', hidden: false },
        { input: 'racecar', expected_output: 'racecar', hidden: true }
      ]),
      ans: [],
      exp: 'In Python, the most efficient and Pythonic way to reverse a string is using slicing `[::-1]`.',
      approach: `**Approach:**\n1. You could use a loop to iterate from the back of the string and append to a new string, but that's slow.\n2. You could convert it to a list, use \`.reverse()\`, and \`join\` it back.\n3. **Best Way:** Python has built-in slicing syntax \`[start:stop:step]\`. If you leave start and stop blank and set step to -1, it steps backwards through the whole string!`,
      optimal_solution: JSON.stringify({
        python: `def reverse_string(s):\n    return s[::-1]`
      }),
      company_tags: ['infosys', 'wipro']
    },

    // Coding Problem: Valid Anagram
    {
      ch: c_ds, type: 'coding', diff: 'medium',
      q: 'Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.\n(Input format: two strings on two lines).',
      code_language: 'python',
      starter_code: JSON.stringify({ python: `def is_anagram(s, t):\n    # Write code here\n    pass` }),
      driver_code: JSON.stringify({
        python: `import sys
if __name__ == "__main__":
    lines = sys.stdin.read().splitlines()
    if len(lines) >= 2:
        res = is_anagram(lines[0], lines[1])
        print("true" if res else "false", end='')`
      }),
      test_cases: JSON.stringify([
        { input: 'anagram\nnagaram', expected_output: 'true', hidden: false },
        { input: 'rat\ncar', expected_output: 'false', hidden: false },
        { input: 'a\nab', expected_output: 'false', hidden: true }
      ]),
      ans: [],
      exp: 'An anagram means character frequencies match. Using a HashMap/Dict to count characters is O(N).',
      approach: `**Approach:**\n1. If lengths are different, return False immediately.\n2. **Sorting (O(N log N)):** You can sort both strings and compare them: \`sorted(s) == sorted(t)\`.\n3. **Optimal (O(N)):** Use a dictionary to count character frequencies. Python has a built-in \`collections.Counter\` which makes this incredibly easy!`,
      optimal_solution: JSON.stringify({
        python: `from collections import Counter\n\ndef is_anagram(s, t):\n    return Counter(s) == Counter(t)`
      }),
      company_tags: ['amazon', 'google']
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, code_snippet, code_language, options, correct_answers, explanation, company_tags, starter_code, test_cases, driver_code, approach, optimal_solution) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [q.ch, sid, q.type, q.diff, q.q, q.code_snippet, q.code_language, 
       q.options?JSON.stringify(q.options):null, q.ans, q.exp, q.company_tags,
       q.starter_code, q.test_cases, q.driver_code, q.approach, q.optimal_solution]
    );
  }

  console.log(`     Python fully seeded.`);
};

module.exports = seedPython;
