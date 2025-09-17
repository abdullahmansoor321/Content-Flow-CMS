const https = require('https');
const jwkToPem = require('jwk-to-pem');
const jwt = require('jsonwebtoken');

// Cache JWKS for 1 hour
let jwksCache = { keys: [], fetchedAt: 0 };
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

function fetchJwksWithHttps() {
  return new Promise((resolve, reject) => {
    https.get(JWKS_URL, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.keys || []);
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', (err) => reject(err));
  });
}

async function getJwks() {
  const now = Date.now();
  if (jwksCache.keys.length && (now - jwksCache.fetchedAt) < 60 * 60 * 1000) {
    return jwksCache.keys;
  }
  const keys = await fetchJwksWithHttps();
  jwksCache = { keys, fetchedAt: Date.now() };
  return keys;
}

module.exports = async function (req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    const token = auth.split(' ')[1];

    const decodedHeader = jwt.decode(token, { complete: true });
    if (!decodedHeader) return res.status(401).json({ error: 'Invalid token' });
    const kid = decodedHeader.header.kid;

    const keys = await getJwks();
    const jwk = keys.find(k => k.kid === kid);
    if (!jwk) return res.status(401).json({ error: 'Unable to find matching JWK' });

    const pem = jwkToPem(jwk);

    // Verify token (throws on error)
    let payload;
    try {
      payload = jwt.verify(token, pem, {
        algorithms: ['RS256'],
        issuer: `https://securetoken.google.com/${process.env.FIREBASE_PROJECT_ID}`
      });
    } catch (err) {
      return res.status(401).json({ error: 'Token verification failed', detail: err.message });
    }

    // Attach basic user info
    const uid = payload.user_id || payload.sub;
    req.user = { uid, email: payload.email };

    // Attach profile from MongoDB if possible
    try {
      const User = require('../models/User');
      const profile = await User.findOne({ uid }).lean();
      req.profile = profile || null;
    } catch (err) {
      // If DB error, log and continue without profile
      console.error('Error loading profile in auth middleware', err && err.message ? err.message : err);
      req.profile = null;
    }

    next();
  } catch (err) {
    console.error('Auth middleware error', err);
    res.status(500).json({ error: 'Internal auth error' });
  }
};
