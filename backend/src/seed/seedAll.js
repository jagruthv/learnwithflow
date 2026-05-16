/**
 * Master seed runner — runs all seed files in order.
 * Usage: npm run seed
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { pool } = require('../config/db');

const seedJava       = require('./java');
const seedDSA        = require('./dsa');
const seedJS         = require('./javascript');
const seedPython     = require('./python');
const seedSQL        = require('./sql');
const seedOOPS       = require('./oops');
const seedReact      = require('./react');
const seedAptitude   = require('./aptitude');
const seedVerbal     = require('./verbal');
const seedNodeJS     = require('./nodejs');
const seedHTMLCSS    = require('./htmlcss');

async function seedAll() {
  const client = await pool.connect();
  console.log('\n🌱 Starting seed...\n');
  try {
    await client.query('BEGIN');

    await seedJava(client);
    await seedDSA(client);
    await seedJS(client);
    await seedPython(client);
    await seedSQL(client);
    await seedOOPS(client);
    await seedReact(client);
    await seedAptitude(client);
    await seedVerbal(client);
    await seedNodeJS(client);
    await seedHTMLCSS(client);

    await client.query('COMMIT');
    console.log('\n✅ All seed data inserted successfully.\n');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('\n❌ Seed failed, rolled back:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedAll().catch(err => {
  console.error('Unhandled error in seedAll:', err);
  process.exit(1);
});
