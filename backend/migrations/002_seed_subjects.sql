-- ============================================================
--  LearnWithFlow — Seed: Subjects
--  Migration: 002_seed_subjects.sql
-- ============================================================

INSERT INTO subjects (slug, name, description, icon, color, sort_order) VALUES
  ('java',       'Java',                   'From OOP fundamentals to advanced Java concepts, Collections, Streams, Multithreading and more.',      'Coffee',         '#E25A1C', 1),
  ('html-css',   'HTML & CSS',             'Web structure and styling: semantic HTML5, Flexbox, Grid, animations, responsive design.',              'Layout',         '#E44D26', 2),
  ('javascript', 'JavaScript',             'Core JS, ES6+, async/await, DOM, event loop, closures, prototypes and browser APIs.',                  'Braces',         '#F7DF1E', 3),
  ('sql',        'SQL & Databases',        'Relational databases, queries, joins, indexes, transactions, normalization, PostgreSQL & MySQL.',       'Database',       '#336791', 4),
  ('nodejs',     'Node.js & Express.js',   'Server-side JS: modules, file system, HTTP, REST APIs, middleware, authentication, deployment.',       'Server',         '#68A063', 5),
  ('python',     'Python',                 'Python syntax, data structures, OOP, file handling, libraries: NumPy, pandas basics.',                 'Code',           '#3776AB', 6),
  ('dsa',        'DSA',                    'Data Structures & Algorithms: Arrays, Linked Lists, Trees, Graphs, Sorting, Searching, DP.',           'GitBranch',      '#8B5CF6', 7),
  ('oops',       'OOP Concepts',           'Object-Oriented Programming: encapsulation, inheritance, polymorphism, abstraction with examples.',    'Boxes',          '#EC4899', 8),
  ('react',      'React',                  'React fundamentals to advanced: hooks, state management, context, React Router, performance.',         'Atom',           '#61DAFB', 9),
  ('verbal',     'Verbal & Non-Verbal',    'Reasoning: analogies, series, coding-decoding, blood relations, directions, puzzles.',                 'Brain',          '#10B981', 10),
  ('aptitude',   'Quantitative Aptitude',  'Numbers, percentages, profit/loss, time-speed-distance, probability, permutations for placements.',   'Calculator',     '#F59E0B', 11),
  ('sysdesign',  'System Design',          'Design scalable systems: load balancers, databases, caches, microservices — for senior interviews.',   'Network',        '#6366F1', 12),
  ('interview',  'Interview Prep',         'Company-specific preparation: TCS, Infosys, Wipro, Cognizant, Google, Amazon, Meta, Apple.',           'Briefcase',      '#14B8A6', 13)
ON CONFLICT (slug) DO NOTHING;
