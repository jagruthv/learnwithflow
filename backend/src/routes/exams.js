const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ── POST /api/exams/start ─────────────────────────────────────────────────────
// Creates a timed exam session with random questions
router.post('/start', authenticate, async (req, res, next) => {
  try {
    const {
      subject_id,
      chapter_id,
      mode = 'practice',        // 'practice' | 'exam' | 'flashcard'
      difficulty,               // 'easy' | 'medium' | 'hard' | undefined = mixed
      question_count = 20,
      duration_minutes = 30,
      company,                  // optional: 'google', 'tcs', etc.
    } = req.body;

    // Build question pool
    const conditions = ['q.is_active = TRUE'];
    const params = [];
    let p = 1;

    if (subject_id)  { conditions.push(`q.subject_id = $${p++}`);        params.push(subject_id); }
    if (chapter_id)  { conditions.push(`q.chapter_id = $${p++}`);        params.push(chapter_id); }
    if (difficulty)  { conditions.push(`q.difficulty = $${p++}`);        params.push(difficulty); }
    if (company)     { conditions.push(`$${p++} = ANY(q.company_tags)`); params.push(company); }

    const where = conditions.join(' AND ');
    const questionsResult = await query(`
      SELECT id FROM questions q
      WHERE ${where}
      ORDER BY RANDOM()
      LIMIT $${p}
    `, [...params, parseInt(question_count)]);

    if (questionsResult.rows.length === 0) {
      return res.status(400).json({ error: 'No questions found for the given filters' });
    }

    const questionIds = questionsResult.rows.map(r => r.id);

    const sessionResult = await query(
      `INSERT INTO exam_sessions
         (creator_id, subject_id, chapter_id, question_ids, duration_minutes, mode, difficulty_filter)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user.id,
        subject_id || null,
        chapter_id || null,
        questionIds,
        duration_minutes,
        mode,
        difficulty ? [difficulty] : null,
      ]
    );

    res.status(201).json({
      session: sessionResult.rows[0],
      question_count: questionIds.length,
    });
  } catch (err) { next(err); }
});

// ── GET /api/exams/:id ────────────────────────────────────────────────────────
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const sessionResult = await query(
      'SELECT * FROM exam_sessions WHERE id = $1 AND creator_id = $2',
      [req.params.id, req.user.id]
    );
    if (!sessionResult.rows[0]) return res.status(404).json({ error: 'Session not found' });

    const session = sessionResult.rows[0];

    // Fetch questions in order (no answers revealed in exam mode)
    const questionsResult = await query(`
      SELECT
        q.id, q.type, q.difficulty, q.question_text, q.code_snippet,
        q.code_language, q.options, q.hint, q.tags, q.company_tags,
        q.starter_code, q.test_cases, q.match_pairs
      FROM questions q
      WHERE q.id = ANY($1)
      ORDER BY array_position($1, q.id)
    `, [session.question_ids]);

    res.json({ session, questions: questionsResult.rows });
  } catch (err) { next(err); }
});

// ── POST /api/exams/:id/complete ──────────────────────────────────────────────
router.post('/:id/complete', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE exam_sessions SET status = 'completed', completed_at = NOW()
       WHERE id = $1 AND creator_id = $2 RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Session not found' });

    // Return final score summary
    const scoreResult = await query(`
      SELECT
        COUNT(*)::INT AS total_answered,
        SUM(CASE WHEN is_correct THEN 1 ELSE 0 END)::INT AS correct,
        ROUND(AVG(time_taken_secs), 1) AS avg_time_secs
      FROM user_answers
      WHERE session_id = $1 AND user_id = $2
    `, [req.params.id, req.user.id]);

    res.json({ session: result.rows[0], score: scoreResult.rows[0] });
  } catch (err) { next(err); }
});

// ── GET /api/exams/:id/results ─────────────────────────────────────────────────
// Full post-exam analysis with correct answers + explanations
router.get('/:id/results', authenticate, async (req, res, next) => {
  try {
    const sessionResult = await query(
      `SELECT * FROM exam_sessions WHERE id = $1 AND creator_id = $2 AND status = 'completed'`,
      [req.params.id, req.user.id]
    );
    if (!sessionResult.rows[0]) return res.status(404).json({ error: 'Session not found or not completed' });

    const session = sessionResult.rows[0];

    const resultsResult = await query(`
      SELECT
        q.id, q.question_text, q.type, q.difficulty, q.options,
        q.correct_answers, q.explanation, q.code_snippet, q.code_language,
        ua.submitted_answer, ua.is_correct, ua.time_taken_secs, ua.code_submitted
      FROM questions q
      LEFT JOIN user_answers ua ON ua.question_id = q.id AND ua.session_id = $1 AND ua.user_id = $2
      WHERE q.id = ANY($3)
      ORDER BY array_position($3, q.id)
    `, [req.params.id, req.user.id, session.question_ids]);

    const correct = resultsResult.rows.filter(r => r.is_correct).length;
    const total = resultsResult.rows.length;

    res.json({
      session,
      results: resultsResult.rows,
      summary: {
        total,
        correct,
        wrong: total - correct,
        score_pct: Math.round((correct / total) * 100),
      },
    });
  } catch (err) { next(err); }
});

module.exports = router;
