const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const cache = require('../config/redis');

const router = express.Router();
const CHAPTER_CACHE_KEY = (id) => `cache:chapter:${id}`;
const CACHE_TTL = 600; // 10 minutes

// ── GET /api/chapters/:id ─────────────────────────────────────────────────────
// Full chapter: concepts + formulas. Cached in Redis (10min).
// User-specific data (progress) is tracked per-user but chapter content is shared.
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const cacheKey = CHAPTER_CACHE_KEY(req.params.id);
    let chapter;

    // Try cache for chapter content (shared across users)
    const cached = await cache.get(cacheKey);
    if (cached) {
      chapter = cached;
    } else {
      const chapterResult = await query(
        `SELECT c.*, v.title AS volume_title, s.name AS subject_name, s.slug AS subject_slug
         FROM chapters c
         JOIN volumes v ON v.id = c.volume_id
         JOIN subjects s ON s.id = c.subject_id
         WHERE c.id = $1`,
        [req.params.id]
      );

      if (!chapterResult.rows[0]) {
        return res.status(404).json({ error: 'Chapter not found' });
      }

      const [conceptsResult, formulasResult] = await Promise.all([
        query('SELECT * FROM concepts WHERE chapter_id = $1 ORDER BY sort_order', [req.params.id]),
        query('SELECT * FROM formulas WHERE chapter_id = $1 ORDER BY sort_order', [req.params.id]),
      ]);

      chapter = {
        ...chapterResult.rows[0],
        concepts: conceptsResult.rows,
        formulas: formulasResult.rows,
      };

      await cache.set(cacheKey, chapter, CACHE_TTL);
    }

    // Track access per-user (fire & forget — don't block response)
    query(
      `INSERT INTO chapter_progress (user_id, chapter_id, subject_id, total_concepts)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, chapter_id) DO UPDATE
         SET last_accessed = NOW(),
             total_concepts = EXCLUDED.total_concepts`,
      [req.user.id, req.params.id, chapter.subject_id, chapter.concepts?.length || 0]
    ).catch(err => console.error('[ChapterProgress]', err.message));

    res.json(chapter);
  } catch (err) { next(err); }
});

// ── POST /api/chapters/:id/concept-read ──────────────────────────────────────
router.post('/:id/concept-read', authenticate, async (req, res, next) => {
  try {
    const { conceptsRead } = req.body;
    const chapter = await query('SELECT subject_id FROM chapters WHERE id = $1', [req.params.id]);
    if (!chapter.rows[0]) return res.status(404).json({ error: 'Chapter not found' });

    await query(
      `UPDATE chapter_progress
       SET concepts_read = $1, last_accessed = NOW()
       WHERE user_id = $2 AND chapter_id = $3`,
      [conceptsRead, req.user.id, req.params.id]
    );

    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
