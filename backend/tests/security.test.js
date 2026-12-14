import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { hashPassword, isAllowedCsrfOrigin, resolveSafeChildPath, sanitizeCsvValue, signSessionToken, verifyPassword, verifySessionToken, } from '../src/middleware/security.js';
test('scrypt password hashing verifies matching passwords and rejects wrong ones', () => {
    const hash = hashPassword('StrongPass!2026');
    assert.equal(verifyPassword('StrongPass!2026', hash), true);
    assert.equal(verifyPassword('WrongPass!2026', hash), false);
    assert.equal(verifyPassword('StrongPass!2026', 'malformed'), false);
});
test('HMAC session tokens round-trip and reject tampering', () => {
    const token = signSessionToken('usr-abc123', 'admin');
    const payload = verifySessionToken(token);
    assert.ok(payload);
    assert.equal(payload.userId, 'usr-abc123');
    assert.equal(payload.role, 'admin');
    const tampered = `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;
    assert.equal(verifySessionToken(tampered), null);
});
test('CSRF origin validation enforces matching host or custom header', () => {
    assert.equal(isAllowedCsrfOrigin('https://agency.example', 'agency.example', undefined), true);
    assert.equal(isAllowedCsrfOrigin('https://evil.example', 'agency.example', undefined), false);
    assert.equal(isAllowedCsrfOrigin('https://evil.example', 'agency.example', 'fetch'), true);
});
test('resolveSafeChildPath confines uploads strictly inside base directory', () => {
    const base = path.resolve('/tmp/uploads-test');
    assert.ok(resolveSafeChildPath(base, 'image-123.png')?.startsWith(base + path.sep));
    assert.equal(resolveSafeChildPath(base, '../secret.json'), null);
    assert.equal(resolveSafeChildPath(base, 'sub/image.png'), null);
});
test('sanitizeCsvValue prefixes leading formula characters', () => {
    assert.equal(sanitizeCsvValue('+cmd'), '"\'+cmd"');
    assert.equal(sanitizeCsvValue('@risk'), '"\'@risk"');
});
