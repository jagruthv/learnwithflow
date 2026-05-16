const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const cache = require('../config/redis');

const router = express.Router();

const SUBJECTS_CACHE_KEY  = 'cache:subjects';
const SUBJECT_CACHE_KEY   = (slug) => `cache:subject:${slug}`;
const CACHE_TTL           = 600; // 10 minutes

// ── GET /api/subjects ─────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const cached = await cache.get(SUBJECTS_CACHE_KEY);
    if (cached) return res.json(cached);

    const result = await query(`
      SELECT
        s.id, s.slug, s.name, s.description, s.icon, s.color, s.sort_order,
        COUNT(DISTINCT c.id)::INT AS chapter_count,
        COUNT(DISTINCT q.id)::INT AS question_count
      FROM subjects s
      LEFT JOIN chapters c ON c.subject_id = s.id
      LEFT JOIN questions q ON q.subject_id = s.id AND q.is_active = TRUE
      WHERE s.is_active = TRUE
      GROUP BY s.id
      ORDER BY s.sort_order
    `);

    await cache.set(SUBJECTS_CACHE_KEY, result.rows, CACHE_TTL);
    res.json(result.rows);
  } catch (err) { next(err); }
});

// ── GET /api/subjects/:slug ───────────────────────────────────────────────────
router.get('/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;
    const cacheKey = SUBJECT_CACHE_KEY(slug);

    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);

    const subjectResult = await query(
      'SELECT * FROM subjects WHERE slug = $1 AND is_active = TRUE',
      [slug]
    );
    if (!subjectResult.rows[0]) {
      return res.status(404).json({ error: 'Subject not found' });
    }
    const subject = subjectResult.rows[0];

    const volumesResult = await query(
      `SELECT v.id, v.title, v.description, v.sort_order,
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'id', c.id,
            'title', c.title,
            'description', c.description,
            'sort_order', c.sort_order
          ) ORDER BY c.sort_order
        ) AS chapters
       FROM volumes v
       LEFT JOIN chapters c ON c.volume_id = v.id
       WHERE v.subject_id = $1
       GROUP BY v.id
       ORDER BY v.sort_order`,
      [subject.id]
    );

    const payload = { ...subject, volumes: volumesResult.rows };
    await cache.set(cacheKey, payload, CACHE_TTL);
    res.json(payload);
  } catch (err) { next(err); }
});

// ── GET /api/subjects/:slug/progress ─────────────────────────────────────────
router.get('/:slug/progress', authenticate, async (req, res, next) => {
  try {
    const result = await query(`
      SELECT * FROM user_subject_stats
      WHERE user_id = $1 AND subject_slug = $2
    `, [req.user.id, req.params.slug]);

    res.json(result.rows[0] || { completion_pct: 0, questions_attempted: 0 });
  } catch (err) { next(err); }
});

module.exports = router;
