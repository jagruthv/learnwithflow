/**
 * Runs all SQL migration files against the database in order.
 * Usage: npm run migrate
 */
require('dotenv').config();
const fs   = require('fs');
const path = require('path');
const { pool } = require('./src/config/db');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function runMigrations() {
  const client = await pool.connect();
  console.log('\n📦 Running migrations...\n');

  try {
    // Get all .sql files sorted alphabetically (001_, 002_, ...)
    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter(f => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const filePath = path.join(MIGRATIONS_DIR, file);
      const sql = fs.readFileSync(filePath, 'utf8');
      console.log(`  ▶ Running: ${file}`);
      await client.query(sql);
      console.log(`  ✅ Done: ${file}`);
    }

    console.log('\n✅ All migrations completed successfully!\n');
  } catch (err) {
    console.error('\n❌ Migration failed:', err.message);
    console.error('   File:', err.file || 'unknown');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch(() => process.exit(1));
