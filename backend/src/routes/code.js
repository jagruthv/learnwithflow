/**
 * Code execution using Piston API — completely FREE, no API key needed.
 * Upgraded to support LeetCode-style execution and Hidden Test Cases.
 */
const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { executeCodeLocally } = require('../utils/executor');

const router = express.Router();

// Piston language → { language, version }
const LANG_MAP = {
  javascript: { language: 'javascript', version: '18.15.0' },
  java:       { language: 'java',       version: '15.0.2'  },
  python:     { language: 'python',     version: '3.10.0'  },
  cpp:        { language: 'c++',        version: '10.2.0'  },
  c:          { language: 'c',          version: '10.2.0'  },
  sql:        { language: 'sqlite3',    version: '3.36.0'  },
};

// ── POST /api/code/run ─────────────────────────────────────────────────────
router.post('/run', authenticate, async (req, res, next) => {
  try {
    const { language, source_code, stdin = '' } = req.body;
    const lang = LANG_MAP[language?.toLowerCase()];
    if (!lang) {
      return res.status(400).json({
        error: `Unsupported language. Supported: ${Object.keys(LANG_MAP).join(', ')}`,
      });
    }

    const result = await executeCodeLocally(lang.language, [{ name: 'main', content: source_code }], stdin);

    const { run, compile } = result;
    res.json({
      stdout:         run?.stdout || '',
      stderr:         run?.stderr || '',
      compile_output: compile?.stderr || '',
      exit_code:      run?.code,
      status:         run?.code === 0 ? 'Accepted' : 'Runtime Error',
    });
  } catch (err) {
    console.error('Local Execution Error:', err);
    next(err);
  }
});

// ── POST /api/code/submit ─────────────────────────────────────────────────
// Runs code against all test cases for a coding question
router.post('/submit', authenticate, async (req, res, next) => {
  try {
    const { question_id, language, source_code, session_id } = req.body;
    const lang = LANG_MAP[language?.toLowerCase()];
    if (!lang) return res.status(400).json({ error: 'Unsupported language' });

    const qResult = await query(
      'SELECT id, test_cases, chapter_id, subject_id, driver_code FROM questions WHERE id=$1', [question_id]
    );
    if (!qResult.rows[0]) return res.status(404).json({ error: 'Question not found' });

    const { test_cases, chapter_id, subject_id, driver_code } = qResult.rows[0];
    const results = [];
    let allPassed = true;

    for (const tc of test_cases) {
      let files = [];
      const drv = driver_code ? driver_code[language.toLowerCase()] : null;

      if (drv) {
        // LeetCode style: driver code + user function
        if (language.toLowerCase() === 'java') {
          files.push({ name: 'Solution.java', content: source_code });
          files.push({ name: 'Main.java', content: drv });
        } else if (language.toLowerCase() === 'python') {
          files.push({ name: 'solution.py', content: source_code });
          files.push({ name: 'main.py', content: 'from solution import *\n' + drv });
        } else if (language.toLowerCase() === 'javascript') {
          files.push({ name: 'solution.js', content: 'module.exports = ' + source_code });
          files.push({ name: 'main.js', content: 'const Solution = require("./solution.js");\n' + drv });
        } else if (language.toLowerCase() === 'cpp' || language.toLowerCase() === 'c++') {
          files.push({ name: 'main.cpp', content: drv.replace('// Inject user class', source_code) });
        } else if (language.toLowerCase() === 'sql' || language.toLowerCase() === 'sqlite3') {
          files.push({ name: 'main.sql', content: drv.replace('-- Inject user query', source_code) });
        } else {
          files.push({ name: 'main', content: source_code });
        }
      } else {
        // Standard execution
        files.push({ name: 'main', content: source_code });
      }

      const resp = await executeCodeLocally(lang.language, files, tc.input || '');

      const actual = (resp.run?.stdout || '').trim();
      const expected = tc.expected_output.trim();
      const passed = actual === expected && resp.run?.code === 0;
      if (!passed) allPassed = false;

      // Mask hidden test cases
      if (tc.hidden && !passed) {
        results.push({
          input: 'Hidden Test Case',
          expected: 'Hidden',
          actual: 'Hidden',
          passed,
          stderr: 'Hidden test case failed. Check your logic and edge cases.'
        });
      } else {
        results.push({ 
          input: tc.input, 
          expected, 
          actual, 
          passed,
          stderr: resp.run?.stderr || '' 
        });
      }
    }

    await query(
      `INSERT INTO user_answers(user_id,session_id,question_id,submitted_answer,is_correct,code_submitted)
       VALUES($1,$2,$3,$4,$5,$6)`,
      [req.user.id, session_id||null, question_id, [language], allPassed, source_code]
    );

    await query(
      `INSERT INTO chapter_progress(user_id,chapter_id,subject_id,questions_attempted,questions_correct)
       VALUES($1,$2,$3,1,$4)
       ON CONFLICT(user_id,chapter_id) DO UPDATE
         SET questions_attempted=chapter_progress.questions_attempted+1,
             questions_correct=chapter_progress.questions_correct+$4`,
      [req.user.id, chapter_id, subject_id, allPassed ? 1 : 0]
    );

    res.json({ all_passed: allPassed, test_results: results });
  } catch (err) { next(err); }
});

// ── Snippets ──────────────────────────────────────────────────────────────
router.get('/snippets', authenticate, async (req, res, next) => {
  try {
    const r = await query(
      'SELECT * FROM code_snippets WHERE user_id=$1 ORDER BY updated_at DESC', [req.user.id]);
    res.json(r.rows);
  } catch (err) { next(err); }
});

router.post('/snippets', authenticate, async (req, res, next) => {
  try {
    const { title, language, code, is_public=false } = req.body;
    const r = await query(
      `INSERT INTO code_snippets(user_id,title,language,code,is_public)
       VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [req.user.id, title, language, code, is_public]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) { next(err); }
});

router.delete('/snippets/:id', authenticate, async (req, res, next) => {
  try {
    await query('DELETE FROM code_snippets WHERE id=$1 AND user_id=$2',
      [req.params.id, req.user.id]);
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;
