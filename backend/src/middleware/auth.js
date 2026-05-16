const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const cache = require('../config/redis');

const USER_CACHE_TTL = 300;       // 5 minutes
const TOKEN_BLOCKLIST_PREFIX = 'blocklist:';
const USER_CACHE_PREFIX = 'user:';

/**
 * Verifies JWT from Authorization: Bearer <token>
 * - Checks Redis blocklist first (logout revocation)
 * - Caches user lookup in Redis (5min TTL)
 * - Falls back to DB if Redis unavailable
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    // 1. Check if token is revoked (logged out)
    const isRevoked = await cache.exists(`${TOKEN_BLOCKLIST_PREFIX}${token.slice(-32)}`);
    if (isRevoked) {
      return res.status(401).json({ error: 'Token revoked' });
    }

    // 2. Verify JWT signature + expiry
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired' });
      }
      return res.status(401).json({ error: 'Invalid token' });
    }

    // 3. Try Redis user cache first
    const cacheKey = `${USER_CACHE_PREFIX}${decoded.id}`;
    let user = await cache.get(cacheKey);

    if (!user) {
      // 4. Cache miss — query DB and cache result
      const result = await query(
        'SELECT id, email, role, is_active FROM users WHERE id = $1',
        [decoded.id]
      );
      user = result.rows[0];

      if (!user || !user.is_active) {
        return res.status(401).json({ error: 'User not found or inactive' });
      }

      await cache.set(cacheKey, user, USER_CACHE_TTL);
    } else if (!user.is_active) {
      return res.status(401).json({ error: 'Account deactivated' });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (err) {
    console.error('[Auth] Unexpected error:', err.message);
    return res.status(500).json({ error: 'Authentication error' });
  }
}

/**
 * Invalidates user cache — call after deactivating/changing a user
 */
async function invalidateUserCache(userId) {
  await cache.del(`${USER_CACHE_PREFIX}${userId}`);
}

/**
 * Adds token to blocklist with TTL = remaining expiry
 * Called on logout
 */
async function revokeToken(token) {
  try {
    const decoded = jwt.decode(token);
    if (!decoded?.exp) return;
    const ttl = decoded.exp - Math.floor(Date.now() / 1000);
    if (ttl > 0) {
      await cache.set(`${TOKEN_BLOCKLIST_PREFIX}${token.slice(-32)}`, '1', ttl);
    }
  } catch { /* silent */ }
}

/**
 * Restricts route to admin users only
 */
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = { authenticate, requireAdmin, revokeToken, invalidateUserCache };
