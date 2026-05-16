require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { pool } = require('../config/db');
const seedJava = require('./java');

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // 1. Get the java subject
    const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='java'`);
    if (subject) {
      console.log('Cleaning up old Java data (including sessions/progress)...');
      await client.query(`DELETE FROM exam_sessions WHERE chapter_id IN (SELECT id FROM chapters WHERE subject_id=$1)`, [subject.id]);
      await client.query(`DELETE FROM volumes WHERE subject_id=$1`, [subject.id]);
    } else {
      console.log('Java subject not found. Run migrations first!');
      return;
    }

    // 2. Run the seed
    await seedJava(client);

    await client.query('COMMIT');
    console.log('✅ Java seeded successfully!');
  } catch(e) {
    await client.query('ROLLBACK');
    console.error('❌ Failed:', e);
  } finally {
    client.release();
    pool.end();
  }
}

run();
