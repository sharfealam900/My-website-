import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { initialBlogPosts, initialFaqs, initialPricingPlans, initialProjects, initialServices, initialSettings, initialTestimonials, } from '../data/initial-data.js';
import { hashPassword } from '../middleware/security.js';
const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(MODULE_DIR, '../../data'));
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'agency.json');
let state = null;
function ensureDirectories() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
function createInitialDb() {
    return {
        users: [],
        enquiries: [],
        projects: structuredClone(initialProjects),
        projectUpdates: [],
        services: structuredClone(initialServices),
        pricingPlans: structuredClone(initialPricingPlans),
        blogPosts: structuredClone(initialBlogPosts),
        testimonials: structuredClone(initialTestimonials),
        faqs: structuredClone(initialFaqs),
        notifications: [],
        settings: structuredClone(initialSettings),
        analyticsEvents: [],
        emailOutbox: [],
    };
}
export function loadDb() {
    if (state)
        return state;
    ensureDirectories();
    if (fs.existsSync(DB_FILE)) {
        try {
            const raw = fs.readFileSync(DB_FILE, 'utf8');
            const parsed = JSON.parse(raw);
            const fallback = createInitialDb();
            state = {
                users: Array.isArray(parsed.users) ? parsed.users : fallback.users,
                enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : fallback.enquiries,
                projects: Array.isArray(parsed.projects) ? parsed.projects : fallback.projects,
                projectUpdates: Array.isArray(parsed.projectUpdates) ? parsed.projectUpdates : [],
                services: Array.isArray(parsed.services) ? parsed.services : fallback.services,
                pricingPlans: Array.isArray(parsed.pricingPlans) ? parsed.pricingPlans : fallback.pricingPlans,
                blogPosts: Array.isArray(parsed.blogPosts) ? parsed.blogPosts : fallback.blogPosts,
                testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : [],
                faqs: Array.isArray(parsed.faqs) ? parsed.faqs : fallback.faqs,
                notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
                settings: parsed.settings ? { ...fallback.settings, ...parsed.settings } : fallback.settings,
                analyticsEvents: Array.isArray(parsed.analyticsEvents) ? parsed.analyticsEvents : [],
                emailOutbox: Array.isArray(parsed.emailOutbox) ? parsed.emailOutbox : [],
            };
        }
        catch {
            state = createInitialDb();
            saveDb();
        }
    }
    else {
        state = createInitialDb();
        saveDb();
    }
    // If ADMIN_PASSCODE is configured via env, ensure an admin user exists with that passcode.
    const envAdminPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const envAdminEmail = (process.env.ADMIN_EMAIL || 'admin@northfieldstudio.example').trim().toLowerCase();
    if (envAdminPasscode) {
        const existingAdmin = state.users.find((u) => u.email.toLowerCase() === envAdminEmail);
        const now = new Date().toISOString();
        if (!existingAdmin) {
            state.users.push({
                id: generateId('usr'),
                name: 'Studio Administrator',
                email: envAdminEmail,
                passwordHash: hashPassword(envAdminPasscode),
                role: 'admin',
                company: state.settings.businessName,
                emailVerified: true,
                active: true,
                createdAt: now,
                updatedAt: now,
            });
            saveDb();
        }
        else if (existingAdmin.role !== 'admin') {
            existingAdmin.role = 'admin';
            existingAdmin.active = true;
            existingAdmin.updatedAt = now;
            saveDb();
        }
    }
    return state;
}
export function saveDb() {
    if (!state)
        return;
    ensureDirectories();
    const tempPath = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tempPath, DB_FILE);
}
export function generateId(prefix) {
    return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}
export function toSafeUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        phone: user.phone,
        emailVerified: user.emailVerified,
        active: user.active,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
}
export function hasConfiguredAdmin() {
    const db = loadDb();
    if ((process.env.ADMIN_PASSCODE || '').trim().length > 0)
        return true;
    return db.users.some((u) => u.role === 'admin' && u.active);
}
export function queueEmail(entry) {
    const db = loadDb();
    const hasExternalMail = Boolean(process.env.RESEND_API_KEY || process.env.SMTP_URL);
    const record = {
        id: generateId('eml'),
        ...entry,
        status: hasExternalMail ? 'sent' : 'queued_local',
        createdAt: new Date().toISOString(),
    };
    db.emailOutbox.unshift(record);
    if (db.emailOutbox.length > 200) {
        db.emailOutbox = db.emailOutbox.slice(0, 200);
    }
    saveDb();
    return record;
}
export function createNotification(userId, title, message, link) {
    const db = loadDb();
    const rec = {
        id: generateId('ntf'),
        userId,
        title,
        message,
        read: false,
        link,
        createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(rec);
    if (db.notifications.length > 500) {
        db.notifications = db.notifications.slice(0, 500);
    }
    saveDb();
    return rec;
}
export function buildBackupPayload() {
    const db = loadDb();
    return {
        exportedAt: new Date().toISOString(),
        businessName: db.settings.businessName,
        collections: {
            users: db.users.map(toSafeUser),
            enquiries: db.enquiries,
            projects: db.projects,
            projectUpdates: db.projectUpdates,
            services: db.services,
            pricingPlans: db.pricingPlans,
            blogPosts: db.blogPosts,
            testimonials: db.testimonials,
            faqs: db.faqs,
            notifications: db.notifications,
            settings: db.settings,
            analyticsEventCount: db.analyticsEvents.length,
        },
    };
}
