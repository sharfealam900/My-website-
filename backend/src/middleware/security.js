import crypto from 'node:crypto';
import path from 'node:path';
const SESSION_COOKIE_NAME = 'nf_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
export function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}
export function verifyPassword(password, storedHash) {
    const parts = storedHash.split(':');
    if (parts.length !== 2)
        return false;
    const [salt, keyHex] = parts;
    if (!salt || !keyHex)
        return false;
    try {
        const keyBuf = Buffer.from(keyHex, 'hex');
        const derived = crypto.scryptSync(password, salt, keyBuf.length);
        return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
    }
    catch {
        return false;
    }
}
export function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}
export function generateOpaqueToken() {
    return crypto.randomBytes(24).toString('base64url');
}
export function signSessionToken(userId, role) {
    const payload = {
        userId,
        role,
        exp: Date.now() + SESSION_TTL_MS,
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
}
export function verifySessionToken(token) {
    if (!token || typeof token !== 'string')
        return null;
    const parts = token.split('.');
    if (parts.length !== 2)
        return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig)
        return null;
    try {
        const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest();
        const actualSig = Buffer.from(sig, 'base64url');
        if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
            return null;
        }
        const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
        if (!payload.userId || (payload.role !== 'customer' && payload.role !== 'admin'))
            return null;
        if (typeof payload.exp !== 'number' || Date.now() > payload.exp)
            return null;
        return payload;
    }
    catch {
        return null;
    }
}
export function parseCookies(cookieHeader) {
    const out = {};
    if (!cookieHeader)
        return out;
    for (const pair of cookieHeader.split(';')) {
        const idx = pair.indexOf('=');
        if (idx === -1)
            continue;
        const key = pair.slice(0, idx).trim();
        const val = pair.slice(idx + 1).trim();
        if (key)
            out[key] = decodeURIComponent(val);
    }
    return out;
}
export function setSessionCookie(req, res, token) {
    const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
    const proto = String(req.get('x-forwarded-proto') || req.protocol || 'http').toLowerCase();
    const host = String(req.get('x-forwarded-host') || req.get('host') || '').toLowerCase();
    const isHttps = proto === 'https';
    const isLocalhost = host.startsWith('localhost') || host.startsWith('127.0.0.1');
    const attrs = [
        `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        `Max-Age=${maxAgeSec}`,
    ];
    if (isHttps) {
        attrs.push('Secure', 'SameSite=None', 'Partitioned');
    }
    else if (isLocalhost) {
        // Allow local HTTP preview cookies while keeping HttpOnly protection.
        attrs.push('SameSite=Lax');
    }
    else {
        attrs.push('Secure', 'SameSite=None', 'Partitioned');
    }
    res.append('Set-Cookie', attrs.join('; '));
}
export function clearSessionCookie(req, res) {
    const proto = String(req.get('x-forwarded-proto') || req.protocol || 'http').toLowerCase();
    const isHttps = proto === 'https';
    const attrs = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
    if (isHttps) {
        attrs.push('Secure', 'SameSite=None', 'Partitioned');
    }
    else {
        attrs.push('SameSite=Lax');
    }
    res.append('Set-Cookie', attrs.join('; '));
}
export function extractSessionToken(req) {
    const authHeader = req.get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
        const bearer = authHeader.slice(7).trim();
        if (bearer)
            return bearer;
    }
    const cookies = parseCookies(req.headers.cookie);
    return cookies[SESSION_COOKIE_NAME] || null;
}
export function isAllowedCsrfOrigin(origin, host, xRequestedWith) {
    if (xRequestedWith && xRequestedWith.toLowerCase() === 'fetch')
        return true;
    if (!origin)
        return true;
    if (!host)
        return false;
    try {
        const originHost = new URL(origin).host.toLowerCase();
        const expectedHost = host.split(',')[0].trim().toLowerCase();
        return originHost === expectedHost;
    }
    catch {
        return false;
    }
}
export function csrfProtection(req, res, next) {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
        next();
        return;
    }
    const host = req.get('x-forwarded-host') || req.get('host');
    if (!isAllowedCsrfOrigin(req.get('origin'), host, req.get('x-requested-with'))) {
        res.status(403).json({ error: 'Cross-origin request blocked.' });
        return;
    }
    next();
}
export function resolveSafeChildPath(baseDir, userFilename) {
    if (!userFilename || typeof userFilename !== 'string')
        return null;
    if (userFilename.includes('\0') || userFilename.includes('/') || userFilename.includes('\\'))
        return null;
    const normalizedBase = path.resolve(baseDir);
    const resolved = path.resolve(normalizedBase, userFilename);
    if (!resolved.startsWith(normalizedBase + path.sep))
        return null;
    return resolved;
}
export function sanitizeCsvValue(value) {
    const raw = value == null ? '' : String(value);
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
}
export function escapeXml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}
export function createRateLimiter(options) {
    const buckets = new Map();
    return (req, res, next) => {
        const now = Date.now();
        const key = `${req.ip || req.socket.remoteAddress || 'anon'}:${req.path}`;
        const existing = buckets.get(key);
        if (!existing || now > existing.resetAt) {
            buckets.set(key, { count: 1, resetAt: now + options.windowMs });
            if (buckets.size > 5000) {
                for (const [k, v] of buckets.entries()) {
                    if (now > v.resetAt)
                        buckets.delete(k);
                }
            }
            next();
            return;
        }
        if (existing.count >= options.max) {
            res.status(429).json({
                error: options.message || 'Too many requests. Please try again shortly.',
            });
            return;
        }
        existing.count += 1;
        next();
    };
}
