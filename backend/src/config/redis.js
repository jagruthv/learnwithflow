const Redis = require('ioredis');

let client = null;
let available = false;

/**
 * Redis client with graceful fallback.
 * If REDIS_URL is not set or connection fails,
 * all cache operations become no-ops — app keeps working.
 */
function getClient() {
  if (client) return client;

  const url = process.env.REDIS_URL;
  if (!url) {
    console.warn('[Redis] REDIS_URL not set — caching disabled');
    return null;
  }

  client = new Redis(url, {
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
    lazyConnect: true,
    tls: url.startsWith('rediss://') ? { rejectUnauthorized: false } : undefined,
  });

  client.on('connect', () => { available = true; console.log('[Redis] Connected'); });
  client.on('error', (err) => {
    if (available) console.error('[Redis] Error:', err.message);
    available = false;
  });

  client.connect().catch(() => {});
  return client;
}

async function get(key) {
  try {
    const c = getClient();
    if (!c || !available) return null;
    const val = await c.get(key);
    return val ? JSON.parse(val) : null;
  } catch { return null; }
}

async function set(key, value, ttlSeconds = 600) {
  try {
    const c = getClient();
    if (!c || !available) return;
    await c.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch { /* silent */ }
}

async function del(key) {
  try {
    const c = getClient();
    if (!c || !available) return;
    await c.del(key);
  } catch { /* silent */ }
}

async function setex(key, ttlSeconds, value) {
  return set(key, value, ttlSeconds);
}

async function exists(key) {
  try {
    const c = getClient();
    if (!c || !available) return false;
    return (await c.exists(key)) === 1;
  } catch { return false; }
}

module.exports = { getClient, get, set, del, setex, exists, isAvailable: () => available };
