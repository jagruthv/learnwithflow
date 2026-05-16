const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/questions ────────────────────────────────────────────────────────
// Query params: subject_id, chapter_id, difficulty, type, company, limit, offset
router.get('/', authenticate, async (req, res, next) => {
  try {
    const {
      subject_id, chapter_id, difficulty, type,
      company, limit = 20, offset = 0,
    } = req.query;

    const conditions = ['q.is_active = TRUE'];
    const params = [];
    let p = 1;

    if (subject_id)  { conditions.push(`q.subject_id = $${p++}`);   params.push(subject_id); }
    if (chapter_id)  { conditions.push(`q.chapter_id = $${p++}`);   params.push(chapter_id); }
    if (difficulty)  { conditions.push(`q.difficulty = $${p++}`);   params.push(difficulty); }
    if (type)        { conditions.push(`q.type = $${p++}`);         params.push(type); }
    if (company)     { conditions.push(`$${p++} = ANY(q.company_tags)`); params.push(company); }

    const where = conditions.join(' AND ');

    const result = await query(`
      SELECT
        q.id, q.type, q.difficulty, q.question_text, q.code_snippet,
        q.code_language, q.options, q.hint, q.tags, q.company_tags,
        q.starter_code, q.test_cases, q.match_pairs,
        c.title AS chapter_title, s.name AS subject_name, s.slug AS subject_slug
      FROM questions q
      JOIN chapters c ON c.id = q.chapter_id
      JOIN subjects s ON s.id = q.subject_id
      WHERE ${where}
      ORDER BY q.difficulty, RANDOM()
      LIMIT $${p++} OFFSET $${p++}
    `, [...params, parseInt(limit), parseInt(offset)]);

    const countResult = await query(
      `SELECT COUNT(*)::INT AS total FROM questions q WHERE ${where}`,
      params
    );

    res.json({
      questions: result.rows,
      total: countResult.rows[0].total,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (err) { next(err); }
});

// ── GET /api/questions/:id ────────────────────────────────────────────────────
// Includes correct_answers + explanation (full detail)
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await query(`
      SELECT q.*, c.title AS chapter_title, s.name AS subject_name, s.slug AS subject_slug
      FROM questions q
      JOIN chapters c ON c.id = q.chapter_id
      JOIN subjects s ON s.id = q.subject_id
      WHERE q.id = $1 AND q.is_active = TRUE
    `, [req.params.id]);

    if (!result.rows[0]) return res.status(404).json({ error: 'Question not found' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// ── POST /api/questions/:id/answer ────────────────────────────────────────────
// Submit an answer — returns correctness + explanation
router.post('/:id/answer', authenticate, async (req, res, next) => {
  try {
    const { session_id, submitted_answer, time_taken_secs } = req.body;

    const qResult = await query(
      'SELECT id, type, correct_answers, explanation, chapter_id, subject_id FROM questions WHERE id = $1',
      [req.params.id]
    );
    if (!qResult.rows[0]) return res.status(404).json({ error: 'Question not found' });

    const q = qResult.rows[0];
    const answers = Array.isArray(submitted_answer) ? submitted_answer : [submitted_answer];

    // Check correctness
    const correct = JSON.stringify([...answers].sort()) ===
      JSON.stringify([...q.correct_answers].sort());

    // Save answer
    await query(
      `INSERT INTO user_answers
         (user_id, session_id, question_id, submitted_answer, is_correct, time_taken_secs)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [req.user.id, session_id || null, q.id, answers, correct, time_taken_secs || null]
    );

    // Update chapter progress counters
    await query(
      `INSERT INTO chapter_progress (user_id, chapter_id, subject_id, questions_attempted, questions_correct)
       VALUES ($1, $2, $3, 1, $4)
       ON CONFLICT (user_id, chapter_id) DO UPDATE
         SET questions_attempted = chapter_progress.questions_attempted + 1,
             questions_correct   = chapter_progress.questions_correct + $4`,
      [req.user.id, q.chapter_id, q.subject_id, correct ? 1 : 0]
    );

    res.json({
      is_correct: correct,
      correct_answers: q.correct_answers,
      explanation: q.explanation,
    });
  } catch (err) { next(err); }
});

// ── GET /api/questions/:id/bookmark ──────────────────────────────────────────
router.post('/:id/bookmark', authenticate, async (req, res, next) => {
  try {
    const { note } = req.body;
    await query(
      `INSERT INTO bookmarks (user_id, question_id, note) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, question_id) DO UPDATE SET note = $3`,
      [req.user.id, req.params.id, note || null]
    );
    res.json({ bookmarked: true });
  } catch (err) { next(err); }
});

router.delete('/:id/bookmark', authenticate, async (req, res, next) => {
  try {
    await query(
      'DELETE FROM bookmarks WHERE user_id = $1 AND question_id = $2',
      [req.user.id, req.params.id]
    );
    res.json({ bookmarked: false });
  } catch (err) { next(err); }
});

module.exports = router;
