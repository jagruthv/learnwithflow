-- ============================================================
--  LearnWithFlow — Master Database Schema
--  Migration: 001_initial_schema.sql
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for full-text search

-- ============================================================
--  USERS & AUTH
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),                -- NULL for Google-only users
  firebase_uid  VARCHAR(128) UNIQUE,         -- for Google OAuth
  avatar_url    TEXT,
  role          VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_firebase_uid ON users(firebase_uid);

-- ============================================================
--  CONTENT HIERARCHY: Subject → Volume → Chapter → Concept
-- ============================================================

CREATE TABLE IF NOT EXISTS subjects (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug        VARCHAR(60) UNIQUE NOT NULL,   -- e.g. 'java', 'dsa', 'react'
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  icon        VARCHAR(50),                   -- lucide icon name
  color       VARCHAR(7),                    -- hex color e.g. '#E25A1C'
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS volumes (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id  UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_volumes_subject ON volumes(subject_id);

CREATE TABLE IF NOT EXISTS chapters (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  volume_id   UUID NOT NULL REFERENCES volumes(id) ON DELETE CASCADE,
  subject_id  UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  estimated_minutes SMALLINT DEFAULT 30,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chapters_volume ON chapters(volume_id);
CREATE INDEX idx_chapters_subject ON chapters(subject_id);

CREATE TABLE IF NOT EXISTS concepts (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chapter_id  UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  title       VARCHAR(300) NOT NULL,
  content     TEXT NOT NULL,               -- Markdown content
  code_example TEXT,                       -- Code snippet (if applicable)
  code_language VARCHAR(30),              -- 'java', 'python', 'js', 'sql', etc.
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_concepts_chapter ON concepts(chapter_id);

-- ============================================================
--  FORMULAS (Quick Revision after each chapter)
-- ============================================================

CREATE TABLE IF NOT EXISTS formulas (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chapter_id  UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  subject_id  UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title       VARCHAR(300) NOT NULL,
  formula     TEXT NOT NULL,              -- LaTeX or plain text formula
  explanation TEXT,
  example     TEXT,
  tags        TEXT[],
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_formulas_chapter ON formulas(chapter_id);
CREATE INDEX idx_formulas_subject ON formulas(subject_id);

-- ============================================================
--  QUESTION BANK
-- ============================================================

CREATE TYPE question_type AS ENUM (
  'mcq_single',       -- Single correct MCQ
  'mcq_multiple',     -- Multiple correct MCQ
  'true_false',       -- True / False
  'fill_blank',       -- Fill in the blank
  'code_output',      -- Predict the output
  'coding',           -- Write code (runs via Judge0)
  'drag_match'        -- Drag and match pairs
);

CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard');

CREATE TABLE IF NOT EXISTS questions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chapter_id      UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  type            question_type NOT NULL,
  difficulty      difficulty_level NOT NULL,
  question_text   TEXT NOT NULL,
  code_snippet    TEXT,                   -- code to show before MCQ (optional)
  code_language   VARCHAR(30),
  options         JSONB,                  -- [{ id: 'a', text: '...' }, ...]
  correct_answers TEXT[],                 -- array of correct option IDs or answer strings
  explanation     TEXT NOT NULL,          -- Always required — shown after answer
  hint            TEXT,
  tags            TEXT[],
  -- Coding question specifics
  starter_code    JSONB,                  -- { java: '...', python: '...', js: '...' }
  test_cases      JSONB,                  -- [{ input: '...', expected_output: '...' }]
  -- Drag-match specifics
  match_pairs     JSONB,                  -- [{ left: '...', right: '...' }]
  -- Metadata
  company_tags    TEXT[],                 -- ['google', 'amazon', 'tcs', 'infosys']
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_chapter ON questions(chapter_id);
CREATE INDEX idx_questions_subject ON questions(subject_id);
CREATE INDEX idx_questions_difficulty ON questions(difficulty);
CREATE INDEX idx_questions_type ON questions(type);
CREATE INDEX idx_questions_company_tags ON questions USING GIN(company_tags);
CREATE INDEX idx_questions_tags ON questions USING GIN(tags);

-- ============================================================
--  EXAM SESSIONS (Solo / Group)
-- ============================================================

CREATE TABLE IF NOT EXISTS exam_sessions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id      UUID REFERENCES subjects(id),
  chapter_id      UUID REFERENCES chapters(id),
  title           VARCHAR(200),
  question_ids    UUID[] NOT NULL,         -- ordered list of question IDs
  duration_minutes SMALLINT NOT NULL DEFAULT 30,
  mode            VARCHAR(20) NOT NULL DEFAULT 'practice' CHECK (mode IN ('practice', 'exam', 'flashcard')),
  difficulty_filter difficulty_level[],
  status          VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exam_sessions_creator ON exam_sessions(creator_id);

-- ============================================================
--  USER PROGRESS & ANSWERS
-- ============================================================

CREATE TABLE IF NOT EXISTS user_answers (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id      UUID REFERENCES exam_sessions(id) ON DELETE SET NULL,
  question_id     UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  submitted_answer TEXT[],                 -- user's chosen option IDs or text
  is_correct      BOOLEAN NOT NULL,
  time_taken_secs SMALLINT,
  code_submitted  TEXT,                    -- for coding questions
  judge0_result   JSONB,                   -- raw Judge0 response
  answered_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_answers_user ON user_answers(user_id);
CREATE INDEX idx_user_answers_question ON user_answers(question_id);
CREATE INDEX idx_user_answers_session ON user_answers(session_id);

-- ============================================================
--  CHAPTER PROGRESS (for dashboard progress rings)
-- ============================================================

CREATE TABLE IF NOT EXISTS chapter_progress (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chapter_id      UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  concepts_read   INT NOT NULL DEFAULT 0,
  total_concepts  INT NOT NULL DEFAULT 0,
  questions_attempted INT NOT NULL DEFAULT 0,
  questions_correct   INT NOT NULL DEFAULT 0,
  total_questions     INT NOT NULL DEFAULT 0,
  is_completed    BOOLEAN NOT NULL DEFAULT FALSE,
  last_accessed   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, chapter_id)
);

CREATE INDEX idx_chapter_progress_user ON chapter_progress(user_id);
CREATE INDEX idx_chapter_progress_subject ON chapter_progress(user_id, subject_id);

-- ============================================================
--  BOOKMARKS / SAVED QUESTIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS bookmarks (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, question_id)
);

CREATE INDEX idx_bookmarks_user ON bookmarks(user_id);

-- ============================================================
--  CODE SNIPPETS (saved by user in Playground)
-- ============================================================

CREATE TABLE IF NOT EXISTS code_snippets (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  language    VARCHAR(30) NOT NULL,
  code        TEXT NOT NULL,
  is_public   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_code_snippets_user ON code_snippets(user_id);

-- ============================================================
--  AUTO-UPDATE updated_at TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_code_snippets_updated_at
  BEFORE UPDATE ON code_snippets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
--  VIEWS (for dashboard queries)
-- ============================================================

-- Subject-level stats per user
CREATE OR REPLACE VIEW user_subject_stats AS
SELECT
  cp.user_id,
  cp.subject_id,
  s.name AS subject_name,
  s.slug AS subject_slug,
  COUNT(cp.chapter_id) AS total_chapters,
  SUM(CASE WHEN cp.is_completed THEN 1 ELSE 0 END) AS completed_chapters,
  SUM(cp.questions_attempted) AS questions_attempted,
  SUM(cp.questions_correct) AS questions_correct,
  ROUND(
    100.0 * SUM(CASE WHEN cp.is_completed THEN 1 ELSE 0 END) / NULLIF(COUNT(cp.chapter_id), 0)
  , 1) AS completion_pct
FROM chapter_progress cp
JOIN subjects s ON s.id = cp.subject_id
GROUP BY cp.user_id, cp.subject_id, s.name, s.slug;
