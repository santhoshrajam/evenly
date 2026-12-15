const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/** Strip MongoDB operator keys ($gt, $where, a.b) from user input to block NoSQL injection. */
function sanitize(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 10) return obj;
  Object.keys(obj).forEach((k) => {
    if (k.startsWith('$') || k.includes('.')) delete obj[k];
    else sanitize(obj[k], depth + 1);
  });
  return obj;
}

function mongoSanitize(req, res, next) {
  sanitize(req.body);
  sanitize(req.params);
  // req.query is a getter in Express 5 but a plain object in Express 4
  sanitize(req.query);
  next();
}

const json = (message) => ({ error: { message, code: 'RATE_LIMITED' } });

// Counted per signed-in person, so a big group on one Wi-Fi does not use up a shared limit; without a session, per network.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 900, standardHeaders: 'draft-7', legacyHeaders: false, message: json('Too many requests. Please slow down.'),
  keyGenerator: (req) => {
    const t = String(req.headers.authorization || '').replace(/^Bearer /, '');
    try { if (t) return `user:${jwt.verify(t, env.jwtSecret).sub}`; } catch (e) { /* not a valid session: use the network address */ }
    return `ip:${req.ip}`;
  },
});
// Friends at one table share one Wi-Fi address, so the tight limit is per phone number; the network gets a higher ceiling.
const otpPhoneLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false, message: json('Too many OTP requests for this number. Try again in a few minutes.'),
  keyGenerator: (req) => `otp:${String((req.body && req.body.phone) || '').replace(/\D/g, '').slice(-10) || req.ip}`,
});
const otpRequestLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 40, standardHeaders: 'draft-7', legacyHeaders: false, message: json('Too many OTP requests. Try again in a few minutes.') });
const authLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: json('Too many sign-in attempts. Try again in a few minutes.') });

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false, message: json('You have used the AI bill reader many times this hour. Please fill in the bill by hand for now.'),
  keyGenerator: (req) => `ai:${req.user ? req.user._id : req.ip}`,
});
const lookupLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: json('Too many contact lookups. Try again later.') });
const adminLoginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: json('Too many sign-in attempts. Try again in 15 minutes.') });

module.exports = { mongoSanitize, aiLimiter, apiLimiter, otpPhoneLimiter, otpRequestLimiter, authLimiter, lookupLimiter, adminLoginLimiter };
