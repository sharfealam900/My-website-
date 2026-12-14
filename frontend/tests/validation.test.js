import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWhatsAppUrl, enquirySchema, escapeCsvCell, estimateReadTimeMinutes, normalizeTrafficSource, sanitizeUrl, slugify, } from '../src/utils/validation.js';
test('enquirySchema accepts valid quotation payload and rejects short description', () => {
    const valid = enquirySchema.safeParse({
        fullName: 'Maya Patel',
        email: 'maya@example.com',
        phone: '+1 415 555 0102',
        companyName: 'Patel Dental',
        service: 'Business Website Development',
        budget: '$3,000 – $6,000',
        description: 'We need a clean, fast 8-page website with booking requests.',
    });
    assert.equal(valid.success, true);
    const invalid = enquirySchema.safeParse({
        fullName: 'M',
        email: 'not-an-email',
        phone: '12',
        service: '',
        budget: '',
        description: 'too short',
    });
    assert.equal(invalid.success, false);
});
test('sanitizeUrl allows http, https, and relative paths while blocking javascript/data URLs', () => {
    assert.equal(sanitizeUrl('https://example.com/work'), 'https://example.com/work');
    assert.equal(sanitizeUrl('/src/assets/images/hero.jpg'), '/src/assets/images/hero.jpg');
    assert.equal(sanitizeUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
});
test('buildWhatsAppUrl strips punctuation and encodes enquiry message', () => {
    const url = buildWhatsAppUrl('+1 (415) 555-0194', 'Hello Northfield Studio');
    assert.equal(url, 'https://wa.me/14155550194?text=Hello%20Northfield%20Studio');
});
test('escapeCsvCell neutralizes spreadsheet formula injection', () => {
    assert.equal(escapeCsvCell('=SUM(A1:A2)'), '"\'=SUM(A1:A2)"');
    assert.equal(escapeCsvCell('Normal "quoted" text'), '"Normal ""quoted"" text"');
});
test('slugify, read time, and traffic source helpers behave deterministically', () => {
    assert.equal(slugify('E-Commerce & SEO Guide!'), 'e-commerce-seo-guide');
    assert.equal(estimateReadTimeMinutes([{ type: 'paragraph', text: 'word '.repeat(420) }]), 3);
    assert.equal(normalizeTrafficSource('https://www.google.com/search?q=agency'), 'Google Search');
    assert.equal(normalizeTrafficSource(''), 'Direct');
});
