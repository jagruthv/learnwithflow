-- ============================================================
--  LearnWithFlow — Explanation & Best Solution Upgrade
--  Migration: 004_explain_feature.sql
-- ============================================================

-- Add approach for step-by-step thinking guidance
ALTER TABLE questions ADD COLUMN IF NOT EXISTS approach TEXT;

-- Add optimal_solution to store the HR-friendly best practice code
-- Structure: { "java": "class Solution { ... }", "python": "def ..." }
ALTER TABLE questions ADD COLUMN IF NOT EXISTS optimal_solution JSONB;
