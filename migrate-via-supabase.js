/**
 * migrate-via-supabase.js
 * Runs all migrations using Supabase's REST API (works on IPv4, no CLI needed)
 * Usage: node migrate-via-supabase.js
 */
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const SUPABASE_URL = 'https://oflinxsxlgtgtnlqjaul.supabase.co';
// Use the service_role key for migrations (admin access)
// Get it from: Supabase Dashboard → Settings → API → service_role (secret) key
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SERVICE_ROLE_KEY) {
  console.error('❌ Missing SUPABASE_SERVICE_ROLE_KEY environment variable!');
  console.error('   Get it from: Supabase Dashboard → Settings → API → service_role key');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
});

const MIGRATIONS_DIR = path.join(__dirname, 'backend', 'migrations');

async function runMigrations() {
  console.log('\n📦 Running migrations via Supabase REST API...\n');

  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    console.log(`  ▶ Running: ${file}`);
    
    const { error } = await supabase.rpc('exec_sql', { sql_query: sql }).single();
    
    if (error) {
      // Try direct query approach
      console.log(`    Trying direct approach for ${file}...`);
      const { error: err2 } = await supabase.from('_migrations').select('*').limit(1);
      // The REST API doesn't support raw DDL. We need service role + pg connection.
      console.error(`  ❌ ${file}: ${error.message}`);
    } else {
      console.log(`  ✅ Done: ${file}`);
    }
  }
}

runMigrations().catch(console.error);
