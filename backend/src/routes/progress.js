const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/progress/dashboard ───────────────────────────────────────────────
// All subject progress for the logged-in user
router.get('/dashboard', authenticate, async (req, res, next) => {
  try {
    const statsResult = await query(`
      SELECT * FROM user_subject_stats WHERE user_id = $1
    `, [req.user.id]);

    // Recent activity (last 10 answers)
    const recentResult = await query(`
      SELECT
        ua.answered_at, ua.is_correct,
        q.question_text, q.difficulty, q.type,
        s.name AS subject_name, s.slug AS subject_slug
      FROM user_answers ua
      JOIN questions q ON q.id = ua.question_id
      JOIN subjects s ON s.id = q.subject_id
      WHERE ua.user_id = $1
      ORDER BY ua.answered_at DESC
      LIMIT 10
    `, [req.user.id]);

    // Streak calculation (days with activity)
    const streakResult = await query(`
      SELECT COUNT(DISTINCT DATE(answered_at))::INT AS active_days
      FROM user_answers
      WHERE user_id = $1 AND answered_at >= NOW() - INTERVAL '30 days'
    `, [req.user.id]);

    res.json({
      subjects: statsResult.rows,
      recent_activity: recentResult.rows,
      active_days_30: streakResult.rows[0].active_days,
    });
  } catch (err) { next(err); }
});

// ── GET /api/progress/bookmarks ───────────────────────────────────────────────
router.get('/bookmarks', authenticate, async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        b.id, b.note, b.created_at,
        q.id AS question_id, q.question_text, q.type, q.difficulty,
        s.name AS subject_name, s.slug AS subject_slug
      FROM bookmarks b
      JOIN questions q ON q.id = b.question_id
      JOIN subjects s ON s.id = q.subject_id
      WHERE b.user_id = $1
      ORDER BY b.created_at DESC
    `, [req.user.id]);

    res.json(result.rows);
  } catch (err) { next(err); }
});

// ── GET /api/progress/weak-areas ─────────────────────────────────────────────
// Topics where accuracy < 60%
router.get('/weak-areas', authenticate, async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        cp.chapter_id,
        c.title AS chapter_title,
        s.name AS subject_name,
        s.slug AS subject_slug,
        cp.questions_attempted,
        cp.questions_correct,
        ROUND(100.0 * cp.questions_correct / NULLIF(cp.questions_attempted, 0), 1) AS accuracy_pct
      FROM chapter_progress cp
      JOIN chapters c ON c.id = cp.chapter_id
      JOIN subjects s ON s.id = cp.subject_id
      WHERE cp.user_id = $1
        AND cp.questions_attempted >= 5
        AND (100.0 * cp.questions_correct / NULLIF(cp.questions_attempted, 0)) < 60
      ORDER BY accuracy_pct ASC
      LIMIT 10
    `, [req.user.id]);

    res.json(result.rows);
  } catch (err) { next(err); }
});

module.exports = router;
