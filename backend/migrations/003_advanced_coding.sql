-- ============================================================
--  LearnWithFlow — Advanced Coding Upgrades
--  Migration: 003_advanced_coding.sql
-- ============================================================

-- Add driver_code to allow LeetCode-style function evaluation
-- Structure: { "java": "public class Main { ... }", "python": "import sys\n..." }
ALTER TABLE questions ADD COLUMN IF NOT EXISTS driver_code JSONB;
