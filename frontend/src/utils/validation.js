import { z } from 'zod';
export const enquirySchema = z.object({
    fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
    email: z.string().trim().email('Please enter a valid email address').max(160),
    phone: z.string().trim().min(6, 'Please enter a valid phone number').max(40),
    companyName: z.string().trim().max(120).optional().default(''),
    service: z.string().trim().min(2, 'Please select a service').max(120),
    budget: z.string().trim().min(2, 'Please select a budget range').max(80),
    timeline: z.string().trim().max(80).optional().default(''),
    pagesEstimate: z.string().trim().max(80).optional().default(''),
    description: z.string().trim().min(15, 'Please share at least 15 characters about your project').max(3000),
    website: z.string().max(200).optional().default(''), // honeypot spam field
});
export const registerSchema = z.object({
    name: z.string().trim().min(2, 'Full name is required').max(120),
    email: z.string().trim().email('Valid email is required').max(160),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    company: z.string().trim().max(120).optional().default(''),
    phone: z.string().trim().max(40).optional().default(''),
});
export const loginSchema = z.object({
    email: z.string().trim().email('Valid email is required').max(160),
    password: z.string().min(1, 'Password is required').max(128),
});
export const profileUpdateSchema = z.object({
    name: z.string().trim().min(2, 'Full name is required').max(120),
    company: z.string().trim().max(120).optional().default(''),
    phone: z.string().trim().max(40).optional().default(''),
});
export function sanitizeUrl(raw) {
    if (!raw)
        return '';
    const trimmed = raw.trim();
    if (!trimmed)
        return '';
    if (trimmed.startsWith('/'))
        return trimmed;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            return parsed.toString();
        }
        return '';
    }
    catch {
        return '';
    }
}
export function slugify(input) {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}
export function buildWhatsAppUrl(phone, message) {
    const digits = phone.replace(/[^\d]/g, '');
    if (!digits)
        return '';
    const encoded = encodeURIComponent(message.trim());
    return `https://wa.me/${digits}${encoded ? `?text=${encoded}` : ''}`;
}
export function escapeCsvCell(value) {
    const raw = value == null ? '' : String(value);
    const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${formulaSafe.replace(/"/g, '""')}"`;
}
export function estimateReadTimeMinutes(blocks) {
    const words = blocks.reduce((sum, block) => {
        const textWords = block.text ? block.text.trim().split(/\s+/).filter(Boolean).length : 0;
        const itemWords = block.items
            ? block.items.reduce((acc, item) => acc + item.trim().split(/\s+/).filter(Boolean).length, 0)
            : 0;
        return sum + textWords + itemWords;
    }, 0);
    return Math.max(1, Math.ceil(words / 200));
}
export function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime()))
        return iso;
    return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}
export function normalizeTrafficSource(referrer) {
    if (!referrer)
        return 'Direct';
    try {
        const host = new URL(referrer).hostname.toLowerCase();
        if (host.includes('google'))
            return 'Google Search';
        if (host.includes('bing') || host.includes('duckduckgo'))
            return 'Search Engine';
        if (host.includes('linkedin'))
            return 'LinkedIn';
        if (host.includes('twitter') || host.includes('x.com') || host.includes('t.co'))
            return 'X / Twitter';
        if (host.includes('github'))
            return 'GitHub';
        if (host.includes('facebook') || host.includes('instagram'))
            return 'Social';
        return host.replace(/^www\./, '');
    }
    catch {
        return 'Direct';
    }
}
