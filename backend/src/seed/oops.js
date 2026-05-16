const seedOOPS = async (client) => {
  console.log('  ▶ Seeding OOPS Complete Curriculum...');

  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='oops'`);
  const sid = subject.id;

  // Volumes
  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Volume 1: The Four Pillars']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Volume 2: Advanced Design'])
  ]);
  const v1 = vols[0].rows[0].id;
  const v2 = vols[1].rows[0].id;

  // Chapters
  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'Encapsulation & Abstraction']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v1, sid, 'Inheritance & Polymorphism']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v2, sid, 'SOLID Principles'])
  ]);
  const [c_encap, c_inherit, c_solid] = chaps.map(c => c.rows[0].id);

  // Concepts
  const concepts = [
    {
      ch: c_inherit, title: 'Polymorphism (Compile-time vs Run-time)', code_language: 'java',
      content: `Polymorphism means "many forms". It allows methods to do different things based on the object it is acting upon.\n\n### 1. Compile-Time Polymorphism (Method Overloading)\nMultiple methods in the same class have the same name but different parameters. The compiler decides which method to call based on the arguments passed.\n\n### 2. Run-Time Polymorphism (Method Overriding)\nA subclass provides a specific implementation of a method that is already provided by its parent class. The JVM decides which method to call at runtime based on the actual object type.\n\n**Interview Tip:** Always remember that Overloading happens in the SAME class, Overriding happens across Parent-Child classes.`,
      code_example: `// Overloading (Compile-time)\nint add(int a, int b) { return a + b; }\nint add(int a, int b, int c) { return a + b + c; }\n\n// Overriding (Run-time)\nclass Animal {\n  void sound() { System.out.println("Animal sound"); }\n}\nclass Dog extends Animal {\n  @Override\n  void sound() { System.out.println("Bark"); }\n}`
    },
    {
      ch: c_solid, title: 'S - Single Responsibility Principle (SRP)', code_language: 'java',
      content: `The Single Responsibility Principle states that a class should have one, and only one, reason to change.\n\nThis means a class should only have one job. If a class is handling User Authentication, it should NOT also be handling Database connections or Email sending.`,
      code_example: `// BAD\nclass User {\n  void login() { ... }\n  void saveToDatabase() { ... }\n  void sendEmail() { ... }\n}\n\n// GOOD\nclass UserAuth { void login() { ... } }\nclass UserRepository { void save() { ... } }\nclass EmailService { void send() { ... } }`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, code_example, code_language, sort_order) VALUES($1,$2,$3,$4,$5,1)`, [c.ch, c.title, c.content, c.code_example, c.code_language]);
  }

  // Questions
  const qs = [
    {
      ch: c_encap, type: 'mcq_single', diff: 'easy',
      q: 'Which OOP concept is achieved by using private variables and public getter/setter methods?',
      options: [{id:'a',text:'Polymorphism'}, {id:'b',text:'Encapsulation'}, {id:'c',text:'Inheritance'}, {id:'d',text:'Abstraction'}],
      ans: ['b'],
      exp: 'Encapsulation is the wrapping of data (variables) and code acting on the data (methods) together as a single unit. Private variables prevent direct access from outside, protecting the data.',
      company_tags: ['tcs', 'cognizant']
    },
    {
      ch: c_inherit, type: 'mcq_multiple', diff: 'medium',
      q: 'Which of the following statements about Abstract Classes and Interfaces are TRUE in Java? (Select all that apply)',
      options: [
        {id:'a',text:'A class can extend multiple abstract classes.'},
        {id:'b',text:'A class can implement multiple interfaces.'},
        {id:'c',text:'Abstract classes can have constructors.'},
        {id:'d',text:'Variables in interfaces are static and final by default.'}
      ],
      ans: ['b', 'c', 'd'],
      exp: 'Java does not support multiple inheritance with classes (you can only extend ONE abstract class), but you can implement multiple interfaces. Abstract classes can have constructors which are called during child class instantiation.',
      company_tags: ['infosys', 'accenture']
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, code_language, options, correct_answers, explanation, company_tags) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [q.ch, sid, q.type, q.diff, q.q, q.code_language, q.options?JSON.stringify(q.options):null, q.ans, q.exp, q.company_tags]
    );
  }

  console.log(`     OOPS fully seeded.`);
};

module.exports = seedOOPS;
