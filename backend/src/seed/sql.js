const seedSQL = async (client) => {
  console.log('  ▶ Seeding Properly Structured SQL Curriculum...');

  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='sql'`);
  const sid = subject.id;

  // ---------------------------------------------------------
  // 1. CREATE VOLUMES
  // ---------------------------------------------------------
  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Volume 1: Data Retrieval & Filtering']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Volume 2: Aggregation & Grouping']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,3) RETURNING id`, [sid, 'Volume 3: Joins & Relational Data']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,4) RETURNING id`, [sid, 'Volume 4: Advanced FAANG SQL (CTEs & Windows)'])
  ]);
  const [v1, v2, v3, v4] = vols.map(v => v.rows[0].id);

  // ---------------------------------------------------------
  // 2. CREATE 10 DISTINCT CHAPTERS
  // ---------------------------------------------------------
  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'SELECT & Aliases']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v1, sid, 'WHERE & Logical Operators']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,3) RETURNING id`, [v1, sid, 'Pattern Matching (LIKE, IN)']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v2, sid, 'Aggregate Functions (SUM, AVG)']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v2, sid, 'GROUP BY & HAVING']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v3, sid, 'INNER JOIN']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v3, sid, 'OUTER JOINS (Left, Right, Full)']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v4, sid, 'Subqueries']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v4, sid, 'Common Table Expressions (CTEs)']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,3) RETURNING id`, [v4, sid, 'Window Functions (RANK, OVER)'])
  ]);
  
  const [c_sel, c_where, c_like, c_agg, c_group, c_inner, c_outer, c_sub, c_cte, c_win] = chaps.map(c => c.rows[0].id);

  // ---------------------------------------------------------
  // 3. TEXTBOOK CONCEPTS (Properly Divided)
  // ---------------------------------------------------------
  const concepts = [
    {
      ch: c_sel, title: 'The SELECT Statement', code_language: 'sql',
      content: `The \`SELECT\` statement is used to select data from a database. The data returned is stored in a result table, called the result-set.\n\nYou can select specific columns, or use \`*\` to select all columns. You can also use the \`AS\` keyword to give a column an alias (a temporary name).`,
      code_example: `SELECT first_name AS "First Name", salary FROM Employees;`
    },
    {
      ch: c_where, title: 'Filtering with WHERE', code_language: 'sql',
      content: `The \`WHERE\` clause is used to filter records. It extracts only those records that fulfill a specified condition.\n\nYou can use operators like \`=\`, \`>\`, \`<\`, \`>=\`, \`<=\`, \`<>\` (not equal), \`AND\`, \`OR\`, and \`NOT\`.`,
      code_example: `SELECT * FROM Employees \nWHERE department = 'IT' AND salary > 50000;`
    },
    {
      ch: c_like, title: 'LIKE and Wildcards', code_language: 'sql',
      content: `The \`LIKE\` operator is used in a \`WHERE\` clause to search for a specified pattern in a column.\n\nThere are two wildcards often used in conjunction with the LIKE operator:\n- The percent sign (\`%\`) represents zero, one, or multiple characters.\n- The underscore sign (\`_\`) represents one, single character.`,
      code_example: `-- Finds any name starting with 'A' and having 'n' as the 3rd letter\nSELECT * FROM Customers WHERE name LIKE 'A_n%';`
    },
    {
      ch: c_agg, title: 'Aggregate Functions', code_language: 'sql',
      content: `Aggregate functions perform a calculation on a set of values, and return a single value.\n\n- \`MIN()\` / \`MAX()\`: Returns the smallest/largest value.\n- \`COUNT()\`: Returns the number of rows.\n- \`SUM()\`: Returns the total sum of a numeric column.\n- \`AVG()\`: Returns the average value.`,
      code_example: `SELECT AVG(salary) AS avg_salary, COUNT(*) AS total_employees \nFROM Employees;`
    },
    {
      ch: c_group, title: 'GROUP BY and HAVING', code_language: 'sql',
      content: `The \`GROUP BY\` statement groups rows that have the same values into summary rows. It is often used with aggregate functions.\n\nThe \`HAVING\` clause was added to SQL because the \`WHERE\` keyword cannot be used with aggregate functions.`,
      code_example: `SELECT department, COUNT(id) as emp_count\nFROM Employees\nGROUP BY department\nHAVING COUNT(id) > 5;`
    },
    {
      ch: c_inner, title: 'The INNER JOIN', code_language: 'sql',
      content: `An \`INNER JOIN\` keyword selects records that have matching values in both tables.\n\nThink of it as the intersection in a Venn Diagram. If a row in Table A has no match in Table B, that row is entirely dropped from the final result.`,
      code_example: `SELECT Orders.id, Customers.name\nFROM Orders\nINNER JOIN Customers ON Orders.customer_id = Customers.id;`
    },
    {
      ch: c_outer, title: 'LEFT, RIGHT, and FULL Joins', code_language: 'sql',
      content: `Outer joins preserve data from tables even if there is no match.\n\n- **LEFT JOIN**: Returns all records from the left table, and the matched records from the right table. The result is 0 records from the right side, if there is no match.\n- **RIGHT JOIN**: Reverse of Left Join.\n- **FULL JOIN**: Returns all records when there is a match in either left or right table.`,
      code_example: `-- Get ALL customers, and their orders if they have any.\nSELECT c.name, o.order_date\nFROM Customers c\nLEFT JOIN Orders o ON c.id = o.customer_id;`
    },
    {
      ch: c_cte, title: 'Common Table Expressions (CTEs)', code_language: 'sql',
      content: `A CTE is a temporary named result set that you can reference within a \`SELECT\`, \`INSERT\`, \`UPDATE\`, or \`DELETE\` statement. It makes complex queries much more readable compared to nested subqueries.\n\nYou define a CTE using the \`WITH\` keyword.`,
      code_example: `WITH IT_Employees AS (\n  SELECT id, name, salary \n  FROM Employees \n  WHERE dept = 'IT'\n)\nSELECT * FROM IT_Employees WHERE salary > 100000;`
    },
    {
      ch: c_win, title: 'Window Functions (RANK, DENSE_RANK)', code_language: 'sql',
      content: `Window functions apply aggregate and ranking functions over a particular "window" (set of rows). Unlike GROUP BY, window functions do not collapse rows.\n\n- \`ROW_NUMBER()\`: Sequential number (1, 2, 3, 4).\n- \`RANK()\`: Ranks with gaps (1, 2, 2, 4).\n- \`DENSE_RANK()\`: Ranks without gaps (1, 2, 2, 3).`,
      code_example: `SELECT name, salary,\n  DENSE_RANK() OVER(PARTITION BY department ORDER BY salary DESC) as rank\nFROM Employees;`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, code_example, code_language, sort_order) VALUES($1,$2,$3,$4,$5,1)`, [c.ch, c.title, c.content, c.code_example, c.code_language]);
  }

  // ---------------------------------------------------------
  // 4. HIGH QUALITY QUESTIONS
  // ---------------------------------------------------------
  const qs = [
    // Basics
    {
      ch: c_where, type: 'mcq_single', diff: 'easy',
      q: 'Which SQL keyword is used to filter out duplicate values in a result set?',
      options: [{id:'a',text:'UNIQUE'}, {id:'b',text:'DISTINCT'}, {id:'c',text:'DIFFERENT'}, {id:'d',text:'FILTER'}],
      ans: ['b'],
      exp: 'The DISTINCT keyword is used immediately after SELECT to remove duplicate rows from the result set.',
    },
    {
      ch: c_like, type: 'mcq_single', diff: 'medium',
      q: 'What will `WHERE name LIKE \'_a%\'` return?',
      options: [
        {id:'a',text:'Names starting with "a"'},
        {id:'b',text:'Names ending with "a"'},
        {id:'c',text:'Names where the second letter is "a"'},
        {id:'d',text:'Names containing "a" anywhere'}
      ],
      ans: ['c'],
      exp: 'The underscore (_) represents exactly one wildcard character. So "_a%" means one character, followed by "a", followed by anything.',
    },
    // Joins
    {
      ch: c_outer, type: 'mcq_single', diff: 'hard',
      q: 'You have a `Customers` table and an `Orders` table. You want to find all customers who have NEVER placed an order. Which query works?',
      options: [
        {id:'a',text:'SELECT * FROM Customers INNER JOIN Orders ON Customers.id = Orders.c_id WHERE Orders.id IS NULL'},
        {id:'b',text:'SELECT * FROM Customers LEFT JOIN Orders ON Customers.id = Orders.c_id WHERE Orders.id IS NULL'},
        {id:'c',text:'SELECT * FROM Customers RIGHT JOIN Orders ON Customers.id = Orders.c_id'},
        {id:'d',text:'SELECT * FROM Customers FULL JOIN Orders ON Customers.id = Orders.c_id'}
      ],
      ans: ['b'],
      exp: 'This is called an "Anti-Join". You use a LEFT JOIN to get all customers, and then filter WHERE the right table (Orders) is NULL, meaning no match was found.',
    },
    // CODING - CTE / Aggregation
    {
      ch: c_group, type: 'coding', diff: 'medium',
      q: 'Write a query to find the total salary paid to each department.\nTable: `Employees` (id, name, department, salary)\nFormat: Return `department` and `total_salary`.',
      code_language: 'sql',
      starter_code: JSON.stringify({ sql: `SELECT \n\nFROM Employees\n;` }),
      driver_code: JSON.stringify({
        sql: `CREATE TABLE Employees (id INT, name TEXT, department TEXT, salary INT);\nINSERT INTO Employees VALUES (1, 'Alice', 'IT', 50), (2, 'Bob', 'IT', 60), (3, 'Charlie', 'HR', 40);\n.mode csv\n.headers off\n-- Inject user query`
      }),
      test_cases: JSON.stringify([
        { input: '', expected_output: 'HR,40\nIT,110', hidden: false }
      ]),
      ans: [],
      exp: 'You must group the rows by the department column and sum the salary column.',
      approach: 'Use the SUM() aggregate function on salary, and add a GROUP BY department clause at the end of the query.',
      optimal_solution: JSON.stringify({ sql: `SELECT department, SUM(salary) AS total_salary\nFROM Employees\nGROUP BY department\nORDER BY department;` })
    },
    // CODING - Window Function
    {
      ch: c_win, type: 'coding', diff: 'hard',
      q: 'Write a query to assign a rank to each employee based on their salary, grouped by department. The highest salary in a department gets rank 1. If there is a tie, they get the same rank, and the next rank is NOT skipped.\nTable: `Employees` (id, department, salary).\nReturn: `department`, `salary`, `rank`.',
      code_language: 'sql',
      starter_code: JSON.stringify({ sql: `SELECT \n\nFROM Employees;` }),
      driver_code: JSON.stringify({
        sql: `CREATE TABLE Employees (id INT, department TEXT, salary INT);\nINSERT INTO Employees VALUES (1, 'IT', 90), (2, 'IT', 90), (3, 'IT', 80), (4, 'HR', 60), (5, 'HR', 60);\n.mode csv\n.headers off\n-- Inject user query`
      }),
      test_cases: JSON.stringify([
        { input: '', expected_output: 'HR,60,1\nHR,60,1\nIT,90,1\nIT,90,1\nIT,80,2', hidden: false }
      ]),
      ans: [],
      exp: 'DENSE_RANK() is required to ensure ranks are not skipped.',
      approach: 'Use DENSE_RANK() OVER(). To make it specific to each department, you must use PARTITION BY department inside the OVER clause, followed by ORDER BY salary DESC.',
      optimal_solution: JSON.stringify({ sql: `SELECT department, salary, DENSE_RANK() OVER(PARTITION BY department ORDER BY salary DESC) as rank\nFROM Employees;` })
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, code_language, starter_code, test_cases, driver_code, explanation, approach, optimal_solution, options, correct_answers) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [q.ch, sid, q.type, q.diff, q.q, q.code_language||null, q.starter_code||null, q.test_cases||null, q.driver_code||null, q.exp, q.approach||null, q.optimal_solution||null, q.options?JSON.stringify(q.options):null, q.ans]
    );
  }

  console.log(`     ✅ SQL completely restructured and seeded!`);
};

module.exports = seedSQL;
