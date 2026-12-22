import fs from 'node:fs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { UPLOADS_DIR, buildBackupPayload, createNotification, generateId, getDatabaseProvider, hasConfiguredAdmin, loadDb, queueEmail, saveDb, toSafeUser, } from '../config/database.js';
import { clearSessionCookie, createRateLimiter, csrfProtection, escapeXml, extractSessionToken, generateOpaqueToken, hashPassword, hashToken, resolveSafeChildPath, sanitizeCsvValue, setSessionCookie, signSessionToken, verifyPassword, verifySessionToken, } from '../middleware/security.js';
import { enquirySchema, estimateReadTimeMinutes, loginSchema, normalizeTrafficSource, profileUpdateSchema, registerSchema, sanitizeUrl, slugify, } from '../utils/validation.js';
import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client();

const VALID_ENQUIRY_STATUSES = [
    'New',
    'Contacted',
    'In Discussion',
    'Proposal Sent',
    'Converted',
    'Closed',
];
function getOptionalUser(req) {
    const token = extractSessionToken(req);
    const payload = verifySessionToken(token);
    if (!payload)
        return undefined;
    const db = loadDb();
    const user = db.users.find((u) => u.id === payload.userId && u.active);
    return user;
}
function requireAuth(req, res, next) {
    const user = getOptionalUser(req);
    if (!user) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
    }
    req.user = user;
    next();
}
function requireAdmin(req, res, next) {
    const user = getOptionalUser(req);
    if (!user) {
        res.status(401).json({ error: 'Administrator sign-in required.' });
        return;
    }
    if (user.role !== 'admin') {
        res.status(403).json({ error: 'Administrator privileges required.' });
        return;
    }
    req.user = user;
    next();
}
function computePublicStats() {
    const db = loadDb();
    const publishedProjects = db.projects.filter((p) => p.published).length;
    const convertedEnquiries = db.enquiries.filter((e) => e.status === 'Converted').length;
    const registeredCustomers = db.users.filter((u) => u.role === 'customer' && u.active).length;
    const yearsOfExperience = Math.max(1, new Date().getFullYear() - (db.settings.foundedYear || new Date().getFullYear()));
    return {
        publishedProjects,
        activeClients: convertedEnquiries + registeredCustomers,
        yearsOfExperience,
        activeServices: db.services.filter((s) => s.active).length,
        publishedArticles: db.blogPosts.filter((b) => b.published).length,
    };
}
function buildSafeBaseUrl(req) {
    const db = loadDb();
    const configured = sanitizeUrl(db.settings.seo.canonicalBaseUrl || process.env.APP_URL || '');
    if (configured)
        return configured.replace(/\/$/, '');
    const proto = String(req.get('x-forwarded-proto') || req.protocol || 'http');
    const host = String(req.get('x-forwarded-host') || req.get('host') || 'localhost:3000').split(',')[0].trim();
    return `${proto}://${host}`;
}
export function registerRoutes(app) {
    const authLimiter = createRateLimiter({
        windowMs: 15 * 60 * 1000,
        max: 40,
        message: 'Too many authentication attempts. Please wait a few minutes and try again.',
    });
    const enquiryLimiter = createRateLimiter({
        windowMs: 10 * 60 * 1000,
        max: 15,
        message: 'Too many enquiry submissions. Please wait shortly before submitting another request.',
    });
    // Security headers compatible with iframe preview
    app.use((_req, res, next) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        next();
    });
    // Safe uploaded asset serving (confined to UPLOADS_DIR)
    app.get('/api/uploads/:filename', (req, res) => {
        const safePath = resolveSafeChildPath(UPLOADS_DIR, req.params.filename);
        if (!safePath || !fs.existsSync(safePath)) {
            res.status(404).json({ error: 'File not found.' });
            return;
        }
        res.sendFile(safePath);
    });
    // SEO: XML sitemap & robots.txt
    app.get('/robots.txt', (req, res) => {
        const baseUrl = buildSafeBaseUrl(req);
        res.type('text/plain').send([
            'User-agent: *',
            'Allow: /',
            'Disallow: /admin',
            'Disallow: /portal',
            'Disallow: /api/',
            `Sitemap: ${baseUrl}/sitemap.xml`,
        ].join('\n'));
    });
    app.get('/sitemap.xml', (req, res) => {
        const db = loadDb();
        if (!db.settings.seo.sitemapEnabled) {
            res.status(404).type('text/plain').send('Sitemap disabled');
            return;
        }
        const baseUrl = buildSafeBaseUrl(req);
        const urls = [
            { loc: `${baseUrl}/` },
            { loc: `${baseUrl}/about` },
            { loc: `${baseUrl}/services` },
            { loc: `${baseUrl}/portfolio` },
            { loc: `${baseUrl}/pricing` },
            { loc: `${baseUrl}/blog` },
            { loc: `${baseUrl}/contact` },
        ];
        for (const srv of db.services.filter((s) => s.active)) {
            urls.push({ loc: `${baseUrl}/services/${encodeURIComponent(srv.slug)}`, lastmod: srv.updatedAt });
        }
        for (const prj of db.projects.filter((p) => p.published)) {
            urls.push({ loc: `${baseUrl}/portfolio/${encodeURIComponent(prj.slug)}`, lastmod: prj.updatedAt });
        }
        for (const post of db.blogPosts.filter((b) => b.published)) {
            urls.push({ loc: `${baseUrl}/blog/${encodeURIComponent(post.slug)}`, lastmod: post.updatedAt });
        }
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
            .map((u) => `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeXml(u.lastmod.slice(0, 10))}</lastmod>` : ''}</url>`)
            .join('\n')}\n</urlset>`;
        res.type('application/xml').send(xml);
    });
    // CSRF check for all mutating API routes
    app.use('/api', csrfProtection);
    // Health endpoint
    app.get('/api/health', (_req, res) => {
        res.json({
            status: 'ok',
            database: getDatabaseProvider(),
            integrations: {
                email: Boolean(process.env.RESEND_API_KEY || process.env.SMTP_URL),
                cloudinary: Boolean(process.env.CLOUDINARY_URL),
                whatsappApi: Boolean(process.env.WHATSAPP_BUSINESS_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
                ga4: Boolean(process.env.GA_MEASUREMENT_ID || loadDb().settings.seo.gaMeasurementId),
            },
        });
    });
    // ---------- PUBLIC ENDPOINTS ----------
    app.get('/api/public/bootstrap', (_req, res) => {
        const db = loadDb();
        res.json({
            settings: db.settings,
            stats: computePublicStats(),
            services: db.services.filter((s) => s.active).sort((a, b) => a.order - b.order),
            projects: db.projects.filter((p) => p.published).sort((a, b) => Number(b.featured) - Number(a.featured) || b.year - a.year),
            pricingPlans: db.pricingPlans.filter((p) => p.active).sort((a, b) => a.order - b.order),
            blogPosts: db.blogPosts.filter((b) => b.published).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
            testimonials: db.testimonials.filter((t) => t.published),
            faqs: db.faqs.filter((f) => f.published).sort((a, b) => a.order - b.order),
        });
    });
    app.get('/api/public/services/:slug', (req, res) => {
        const db = loadDb();
        const service = db.services.find((s) => s.slug === req.params.slug && s.active);
        if (!service) {
            res.status(404).json({ error: 'Service not found.' });
            return;
        }
        const relatedProjects = db.projects
            .filter((p) => p.published)
            .filter((p) => p.category.toLowerCase().includes(service.title.split(' ')[0].toLowerCase()) ||
                p.technologies.some((t) => service.technologies.includes(t)))
            .slice(0, 3);
        res.json({ service, relatedProjects });
    });
    app.get('/api/public/projects/:slug', (req, res) => {
        const db = loadDb();
        const project = db.projects.find((p) => p.slug === req.params.slug && p.published);
        if (!project) {
            res.status(404).json({ error: 'Project not found.' });
            return;
        }
        const related = db.projects
            .filter((p) => p.published && p.id !== project.id)
            .slice(0, 3);
        res.json({ project, related });
    });
    app.get('/api/public/blog/:slug', (req, res) => {
        const db = loadDb();
        const post = db.blogPosts.find((b) => b.slug === req.params.slug && b.published);
        if (!post) {
            res.status(404).json({ error: 'Article not found.' });
            return;
        }
        const related = db.blogPosts.filter((b) => b.published && b.id !== post.id).slice(0, 2);
        res.json({ post, related });
    });
    app.post('/api/analytics/pageview', (req, res) => {
        const schema = z.object({
            path: z.string().trim().min(1).max(200),
            referrer: z.string().trim().max(400).optional().default(''),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: 'Invalid analytics payload.' });
            return;
        }
        const cleanPath = parsed.data.path.startsWith('/') ? parsed.data.path : `/${parsed.data.path}`;
        const db = loadDb();
        db.analyticsEvents.push({
            id: generateId('evt'),
            path: cleanPath.split('?')[0].slice(0, 160),
            referrer: parsed.data.referrer,
            source: normalizeTrafficSource(parsed.data.referrer),
            userAgent: String(req.get('user-agent') || '').slice(0, 160),
            createdAt: new Date().toISOString(),
        });
        if (db.analyticsEvents.length > 5000) {
            db.analyticsEvents = db.analyticsEvents.slice(-5000);
        }
        saveDb();
        res.json({ ok: true });
    });
    // Public contact / multi-step quotation submission
    app.post('/api/enquiries', enquiryLimiter, (req, res) => {
        const parsed = enquirySchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({
                error: parsed.error.issues[0]?.message || 'Please check the form fields.',
                issues: parsed.error.issues,
            });
            return;
        }
        // Honeypot check: silently succeed without saving bot spam
        if (parsed.data.website && parsed.data.website.trim().length > 0) {
            res.status(201).json({ ok: true, reference: `NF-${Date.now().toString(36).toUpperCase()}` });
            return;
        }
        const db = loadDb();
        const sessionUser = getOptionalUser(req);
        const matchingUser = sessionUser || db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
        const now = new Date().toISOString();
        const reference = `NF-${String(db.enquiries.length + 101).padStart(4, '0')}`;
        const enquiry = {
            id: generateId('enq'),
            reference,
            customerId: matchingUser?.id,
            fullName: parsed.data.fullName,
            email: parsed.data.email.toLowerCase(),
            phone: parsed.data.phone,
            companyName: parsed.data.companyName,
            service: parsed.data.service,
            budget: parsed.data.budget,
            timeline: parsed.data.timeline,
            pagesEstimate: parsed.data.pagesEstimate,
            description: parsed.data.description,
            status: 'New',
            notes: [],
            createdAt: now,
            updatedAt: now,
        };
        db.enquiries.unshift(enquiry);
        saveDb();
        queueEmail({
            to: db.settings.email,
            subject: `New Enquiry ${reference}: ${enquiry.service} (${enquiry.fullName})`,
            bodyPreview: `${enquiry.fullName} (${enquiry.email}) requested ${enquiry.service} with budget ${enquiry.budget}.`,
            category: 'enquiry_admin',
        });
        queueEmail({
            to: enquiry.email,
            subject: `We received your enquiry (${reference}) — ${db.settings.businessName}`,
            bodyPreview: `Thank you ${enquiry.fullName}. Our team received your request for ${enquiry.service} and will follow up shortly.`,
            category: 'enquiry_customer',
        });
        if (matchingUser) {
            createNotification(matchingUser.id, `Enquiry ${reference} received`, `Your request for ${enquiry.service} is now in our queue.`, '/portal');
        }
        res.status(201).json({
            ok: true,
            reference,
            id: enquiry.id,
            message: 'Thank you. Your quotation request has been received.',
        });
    });



    // ---------- AUTH ENDPOINTS ----------




    // First-time administrator setup — protected by ADMIN_SETUP_KEY
    app.post('/api/auth/admin/setup', authLimiter, (req, res) => {
        const configuredKey = process.env.ADMIN_SETUP_KEY;
        const submittedKey = req.body?.setupKey;

        if (!configuredKey) {
            return res.status(503).json({
                error: 'Admin setup is not configured on the server.',
            });
        }

        if (typeof submittedKey !== 'string') {
            return res.status(403).json({
                error: 'Invalid admin setup key.',
            });
        }

        const expected = Buffer.from(configuredKey, 'utf8');
        const supplied = Buffer.from(submittedKey, 'utf8');

        if (
            expected.length !== supplied.length ||
            !crypto.timingSafeEqual(expected, supplied)
        ) {
            return res.status(403).json({
                error: 'Invalid admin setup key.',
            });
        }

        if (hasConfiguredAdmin()) {
            return res.status(409).json({
                error: 'Administrator account is already configured. Please sign in.',
            });
        }

        const schema = z.object({
            name: z.string().trim().min(2).max(120),
            email: z.string().trim().email().max(160),
            password: z.string().min(8).max(128),
            setupKey: z.string().min(1).max(512),
        });

        const parsed = schema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: parsed.error.issues[0]?.message || 'Invalid setup fields.',
            });
        }

        const db = loadDb();
        const now = new Date().toISOString();
        const email = parsed.data.email.toLowerCase();

        const existing = db.users.find(
            (u) => u.email.toLowerCase() === email
        );

        let admin;

        if (existing) {
            existing.name = parsed.data.name;
            existing.passwordHash = hashPassword(parsed.data.password);
            existing.role = 'admin';
            existing.emailVerified = true;
            existing.active = true;
            existing.updatedAt = now;
            admin = existing;
        } else {
            admin = {
                id: generateId('usr'),
                name: parsed.data.name,
                email,
                passwordHash: hashPassword(parsed.data.password),
                role: 'admin',
                company: db.settings.businessName,
                emailVerified: true,
                active: true,
                createdAt: now,
                updatedAt: now,
            };

            db.users.push(admin);
        }

        saveDb();

        const token = signSessionToken(admin.id, admin.role);
        setSessionCookie(req, res, token);

        return res.status(201).json({
            user: toSafeUser(admin),
        });
    });











    // Customer registration using email and password
    app.post('/api/auth/register', authLimiter, (req, res) => {
        const parsed = registerSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: parsed.error.issues[0]?.message || 'Invalid registration data.',
            });
        }

        const db = loadDb();
        const email = parsed.data.email.toLowerCase();

        if (db.users.some((u) => u.email.toLowerCase() === email)) {
            return res.status(409).json({
                error: 'An account with this email already exists.',
            });
        }

        const verifyToken = generateOpaqueToken();
        const now = new Date().toISOString();

        const user = {
            id: generateId('usr'),
            name: parsed.data.name,
            email,
            passwordHash: hashPassword(parsed.data.password),
            role: 'customer',
            company: parsed.data.company,
            phone: parsed.data.phone,
            emailVerified: false,
            emailVerifyTokenHash: hashToken(verifyToken),
            emailVerifyExpiresAt: new Date(
                Date.now() + 1000 * 60 * 60 * 24
            ).toISOString(),
            active: true,
            createdAt: now,
            updatedAt: now,
        };

        db.users.push(user);

        // Associate previous guest enquiries with this customer
        for (const enquiry of db.enquiries) {
            if (
                !enquiry.customerId &&
                enquiry.email.toLowerCase() === email
            ) {
                enquiry.customerId = user.id;
            }
        }

        saveDb();

        queueEmail({
            to: user.email,
            subject: `Verify your email — ${db.settings.businessName}`,
            bodyPreview: `Verification code: ${verifyToken}`,
            category: 'email_verify',
        });

        createNotification(
            user.id,
            'Welcome to your client portal',
            'Verify your email address to keep notifications and project updates in sync.',
            '/portal'
        );

        const token = signSessionToken(user.id, user.role);
        setSessionCookie(req, res, token);

        return res.status(201).json({
            user: toSafeUser(user),
            verificationCodePreview:
                process.env.RESEND_API_KEY || process.env.SMTP_URL
                    ? undefined
                    : verifyToken,
        });
    });

    // Email and password login
    app.post('/api/auth/login', authLimiter, (req, res) => {
        const parsed = loginSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: parsed.error.issues[0]?.message ||
                    'Please enter email and password.',
            });
        }

        const db = loadDb();
        const email = parsed.data.email.toLowerCase();

        const envAdminPasscode = (process.env.ADMIN_PASSCODE || '').trim();
        const envAdminEmail = (
            process.env.ADMIN_EMAIL || 'admin@northfieldstudio.example'
        ).trim().toLowerCase();

        const user = db.users.find(
            (u) => u.email.toLowerCase() === email
        );

        const isEnvAdminMatch =
            Boolean(envAdminPasscode) &&
            email === envAdminEmail &&
            user?.role === 'admin' &&
            parsed.data.password.length === envAdminPasscode.length &&
            crypto.timingSafeEqual(
                Buffer.from(parsed.data.password),
                Buffer.from(envAdminPasscode)
            );

        if (!user || !user.active) {
            return res.status(401).json({
                error: 'Invalid email or password.',
            });
        }

        if (
            !isEnvAdminMatch &&
            !verifyPassword(parsed.data.password, user.passwordHash)
        ) {
            return res.status(401).json({
                error: 'Invalid email or password.',
            });
        }

        const token = signSessionToken(user.id, user.role);
        setSessionCookie(req, res, token);

        return res.json({
            user: toSafeUser(user),
        });
    });

    // ---------- GOOGLE AUTHENTICATION ----------

    app.post('/api/auth/google', authLimiter, async (req, res) => {
        try {
            const credential = req.body?.credential;
            const clientId = process.env.GOOGLE_CLIENT_ID;

            if (!clientId) {
                return res.status(503).json({
                    error: 'Google login is not configured yet.',
                });
            }

            if (
                typeof credential !== 'string' ||
                !credential.trim()
            ) {
                return res.status(400).json({
                    error: 'Google credential is required.',
                });
            }

            // Verify the Google ID token on the backend
            const ticket = await googleClient.verifyIdToken({
                idToken: credential,
                audience: clientId,
            });

            const googleUser = ticket.getPayload();

            if (
                !googleUser ||
                !googleUser.sub ||
                !googleUser.email ||
                googleUser.email_verified !== true
            ) {
                return res.status(401).json({
                    error: 'Google account verification failed.',
                });
            }

            const db = loadDb();
            const email = googleUser.email.toLowerCase();

            let user = db.users.find(
                (item) =>
                    typeof item.email === 'string' &&
                    item.email.toLowerCase() === email
            );

            if (user && !user.active) {
                return res.status(403).json({
                    error: 'This account is disabled.',
                });
            }

            // Google login must never grant administrator access
            if (user?.role === 'admin') {
                return res.status(403).json({
                    error: 'Please use administrator email and password login.',
                });
            }

            const now = new Date().toISOString();

            if (!user) {
                user = {
                    id: generateId('usr'),
                    name: googleUser.name || email.split('@')[0],
                    email,
                    googleId: googleUser.sub,
                    passwordHash: null,
                    role: 'customer',
                    company: '',
                    phone: '',
                    emailVerified: true,
                    active: true,
                    createdAt: now,
                    updatedAt: now,
                };

                db.users.push(user);
            } else {
                if (
                    user.googleId &&
                    user.googleId !== googleUser.sub
                ) {
                    return res.status(409).json({
                        error: 'This account is linked to another Google account.',
                    });
                }

                user.googleId = googleUser.sub;
                user.emailVerified = true;
                user.updatedAt = now;
            }

            saveDb();

            const token = signSessionToken(user.id, user.role);
            setSessionCookie(req, res, token);

            return res.json({
                user: toSafeUser(user),
            });

        } catch (error) {
            console.error('Google authentication failed:', error);

            return res.status(401).json({
                error: 'Unable to verify your Google account. Please try again.',
            });
        }
    });

    // ---------- LOGOUT ----------

    app.post('/api/auth/logout', (req, res) => {
        clearSessionCookie(req, res);

        return res.json({
            ok: true,
        });
    });

    // ---------- EMAIL VERIFICATION ----------

    app.post('/api/auth/request-verification', requireAuth, (req, res) => {
        const db = loadDb();

        const user = db.users.find(
            (u) => u.id === req.user.id
        );

        if (!user) {
            return res.status(404).json({
                error: 'User not found.',
            });
        }

        const verifyToken = generateOpaqueToken();

        user.emailVerifyTokenHash = hashToken(verifyToken);
        user.emailVerifyExpiresAt = new Date(
            Date.now() + 1000 * 60 * 60 * 24
        ).toISOString();

        user.updatedAt = new Date().toISOString();

        saveDb();

        queueEmail({
            to: user.email,
            subject: `Verify your email — ${db.settings.businessName}`,
            bodyPreview: `Verification code: ${verifyToken}`,
            category: 'email_verify',
        });

        return res.json({
            ok: true,
            verificationCodePreview:
                process.env.RESEND_API_KEY || process.env.SMTP_URL
                    ? undefined
                    : verifyToken,
        });
    });

    app.post('/api/auth/verify-email', requireAuth, (req, res) => {
        const schema = z.object({
            token: z.string().trim().min(6).max(200),
        });

        const parsed = schema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: 'Please enter a valid verification code.',
            });
        }

        const db = loadDb();

        const user = db.users.find(
            (u) => u.id === req.user.id
        );

        if (!user) {
            return res.status(404).json({
                error: 'User not found.',
            });
        }

        if (!user.emailVerifyTokenHash || !user.emailVerifyExpiresAt) {
            return res.status(400).json({
                error: 'No verification request is active. Request a new code.',
            });
        }

        if (
            Date.now() >
            new Date(user.emailVerifyExpiresAt).getTime()
        ) {
            return res.status(400).json({
                error: 'Verification code has expired. Request a new code.',
            });
        }

        if (hashToken(parsed.data.token) !== user.emailVerifyTokenHash) {
            return res.status(400).json({
                error: 'Incorrect verification code.',
            });
        }

        user.emailVerified = true;
        user.emailVerifyTokenHash = undefined;
        user.emailVerifyExpiresAt = undefined;
        user.updatedAt = new Date().toISOString();

        saveDb();

        return res.json({
            user: toSafeUser(user),
        });
    });

    // ---------- PASSWORD RESET ----------

    app.post('/api/auth/forgot-password', authLimiter, (req, res) => {
        const schema = z.object({
            email: z.string().trim().email().max(160),
        });

        const parsed = schema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: 'Enter a valid email address.',
            });
        }

        const db = loadDb();

        const user = db.users.find(
            (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase()
        );

        let previewCode;

        if (user && user.active) {
            const resetToken = generateOpaqueToken();

            user.resetTokenHash = hashToken(resetToken);
            user.resetTokenExpiresAt = new Date(
                Date.now() + 1000 * 60 * 30
            ).toISOString();

            user.updatedAt = new Date().toISOString();

            saveDb();

            queueEmail({
                to: user.email,
                subject: `Password reset — ${db.settings.businessName}`,
                bodyPreview: `Reset code (valid 30 mins): ${resetToken}`,
                category: 'password_reset',
            });

            if (
                !process.env.RESEND_API_KEY &&
                !process.env.SMTP_URL
            ) {
                previewCode = resetToken;
            }
        }

        return res.json({
            ok: true,
            message: 'If an account matches that email, a password recovery code has been issued.',
            resetCodePreview: previewCode,
        });
    });

    app.post('/api/auth/reset-password', authLimiter, (req, res) => {
        const schema = z.object({
            email: z.string().trim().email().max(160),
            token: z.string().trim().min(6).max(200),
            newPassword: z.string().min(8).max(128),
        });

        const parsed = schema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: parsed.error.issues[0]?.message ||
                    'Invalid reset request.',
            });
        }

        const db = loadDb();

        const user = db.users.find(
            (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase()
        );

        if (
            !user ||
            !user.resetTokenHash ||
            !user.resetTokenExpiresAt ||
            Date.now() > new Date(user.resetTokenExpiresAt).getTime() ||
            hashToken(parsed.data.token) !== user.resetTokenHash
        ) {
            return res.status(400).json({
                error: 'Invalid or expired reset code.',
            });
        }

        user.passwordHash = hashPassword(parsed.data.newPassword);
        user.resetTokenHash = undefined;
        user.resetTokenExpiresAt = undefined;
        user.updatedAt = new Date().toISOString();

        saveDb();

        return res.json({
            ok: true,
            message: 'Password updated. You can now sign in.',
        });
    });

    // ---------- END AUTH ENDPOINTS ----------



    // ---------- CUSTOMER PORTAL ENDPOINTS ----------
    app.get('/api/portal/summary', requireAuth, (req, res) => {
        const db = loadDb();
        const userId = req.user.id;
        const email = req.user.email.toLowerCase();
        const enquiries = db.enquiries.filter((e) => e.customerId === userId || e.email.toLowerCase() === email);
        const projects = db.projects.filter((p) => p.customerId === userId);
        const projectIds = new Set(projects.map((p) => p.id));
        const updates = db.projectUpdates
            .filter((u) => u.customerId === userId || projectIds.has(u.projectId))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const notifications = db.notifications
            .filter((n) => n.userId === userId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        res.json({
            user: toSafeUser(req.user),
            enquiries,
            projects,
            updates,
            notifications,
        });
    });
    app.put('/api/portal/profile', requireAuth, (req, res) => {
        const parsed = profileUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update.' });
            return;
        }
        const db = loadDb();
        const user = db.users.find((u) => u.id === req.user.id);
        if (!user) {
            res.status(404).json({ error: 'Account not found.' });
            return;
        }
        user.name = parsed.data.name;
        user.company = parsed.data.company;
        user.phone = parsed.data.phone;
        user.updatedAt = new Date().toISOString();
        saveDb();
        res.json({ user: toSafeUser(user) });
    });
    app.patch('/api/portal/notifications/:id/read', requireAuth, (req, res) => {
        const db = loadDb();
        const note = db.notifications.find((n) => n.id === req.params.id && n.userId === req.user.id);
        if (!note) {
            res.status(404).json({ error: 'Notification not found.' });
            return;
        }
        note.read = true;
        saveDb();
        res.json({ ok: true });
    });
    app.post('/api/portal/notifications/read-all', requireAuth, (req, res) => {
        const db = loadDb();
        for (const note of db.notifications) {
            if (note.userId === req.user.id)
                note.read = true;
        }
        saveDb();
        res.json({ ok: true });
    });
    // ---------- ADMIN DASHBOARD ENDPOINTS ----------
    app.get('/api/admin/overview', requireAdmin, (_req, res) => {
        const db = loadDb();
        const totalEnquiries = db.enquiries.length;
        const newEnquiries = db.enquiries.filter((e) => e.status === 'New').length;
        const convertedEnquiries = db.enquiries.filter((e) => e.status === 'Converted').length;
        const conversionRate = totalEnquiries > 0 ? Math.round((convertedEnquiries / totalEnquiries) * 100) : 0;
        const statusCounts = VALID_ENQUIRY_STATUSES.map((status) => ({
            status,
            count: db.enquiries.filter((e) => e.status === status).length,
        }));
        const pageMap = new Map();
        const sourceMap = new Map();
        const dayMap = new Map();
        for (const evt of db.analyticsEvents) {
            pageMap.set(evt.path, (pageMap.get(evt.path) || 0) + 1);
            sourceMap.set(evt.source, (sourceMap.get(evt.source) || 0) + 1);
            const day = evt.createdAt.slice(0, 10);
            dayMap.set(day, (dayMap.get(day) || 0) + 1);
        }
        const overview = {
            stats: {
                totalEnquiries,
                newEnquiries,
                convertedEnquiries,
                conversionRate,
                totalCustomers: db.users.filter((u) => u.role === 'customer').length,
                totalProjects: db.projects.length,
                publishedProjects: db.projects.filter((p) => p.published).length,
                publishedPosts: db.blogPosts.filter((b) => b.published).length,
                totalVisits: db.analyticsEvents.length,
            },
            recentEnquiries: db.enquiries.slice(0, 8),
            recentUpdates: db.projectUpdates.slice(0, 8),
            enquiriesByStatus: statusCounts,
            topPages: [...pageMap.entries()]
                .map(([pathName, visits]) => ({ path: pathName, visits }))
                .sort((a, b) => b.visits - a.visits)
                .slice(0, 8),
            trafficSources: [...sourceMap.entries()]
                .map(([source, visits]) => ({ source, visits }))
                .sort((a, b) => b.visits - a.visits)
                .slice(0, 6),
            visitsByDay: [...dayMap.entries()]
                .map(([date, visits]) => ({ date, visits }))
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(-14),
            recentEmails: db.emailOutbox.slice(0, 15),
        };
        res.json(overview);
    });
    // Admin: secure image upload (base64 data URL validated by MIME + size, saved to UPLOADS_DIR)
    app.post('/api/admin/upload', requireAdmin, (req, res) => {
        const schema = z.object({
            filename: z.string().trim().min(1).max(120),
            dataUrl: z.string().min(30).max(8_000_000),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: 'Invalid upload payload or file exceeds ~5MB limit.' });
            return;
        }
        const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(parsed.data.dataUrl);
        if (!match) {
            res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are permitted.' });
            return;
        }
        const mime = match[1];
        const ext = mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg';
        const buf = Buffer.from(match[2], 'base64');
        if (buf.byteLength > 5 * 1024 * 1024) {
            res.status(400).json({ error: 'Image must be 5 MB or smaller.' });
            return;
        }
        const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
        const destPath = resolveSafeChildPath(UPLOADS_DIR, safeName);
        if (!destPath) {
            res.status(400).json({ error: 'Invalid destination filename.' });
            return;
        }
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        fs.writeFileSync(destPath, buf);
        res.status(201).json({ url: `/api/uploads/${safeName}` });
    });
    // Admin: Enquiries CRUD & CSV export
    app.get('/api/admin/enquiries', requireAdmin, (_req, res) => {
        res.json({ enquiries: loadDb().enquiries });
    });
    app.get('/api/admin/enquiries/export', requireAdmin, (_req, res) => {
        const db = loadDb();
        const headers = [
            'Reference',
            'Full Name',
            'Email',
            'Phone',
            'Company',
            'Service',
            'Budget',
            'Status',
            'Created At',
            'Description',
        ];
        const rows = db.enquiries.map((e) => [
            e.reference,
            e.fullName,
            e.email,
            e.phone,
            e.companyName,
            e.service,
            e.budget,
            e.status,
            e.createdAt,
            e.description,
        ]
            .map(sanitizeCsvValue)
            .join(','));
        const csv = [headers.map(sanitizeCsvValue).join(','), ...rows].join('\n');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="enquiries-export.csv"');
        res.send(csv);
    });
    app.patch('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
        const schema = z.object({
            status: z.enum(['New', 'Contacted', 'In Discussion', 'Proposal Sent', 'Converted', 'Closed']).optional(),
            note: z.string().trim().min(1).max(1500).optional(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: 'Invalid enquiry update.' });
            return;
        }
        const db = loadDb();
        const enquiry = db.enquiries.find((e) => e.id === req.params.id);
        if (!enquiry) {
            res.status(404).json({ error: 'Enquiry not found.' });
            return;
        }
        if (parsed.data.status) {
            enquiry.status = parsed.data.status;
            if (enquiry.customerId) {
                createNotification(enquiry.customerId, `Enquiry ${enquiry.reference} updated`, `Status changed to ${parsed.data.status}.`, '/portal');
            }
        }
        if (parsed.data.note) {
            enquiry.notes.unshift({
                id: generateId('note'),
                authorName: req.user.name,
                text: parsed.data.note,
                createdAt: new Date().toISOString(),
            });
        }
        enquiry.updatedAt = new Date().toISOString();
        saveDb();
        res.json({ enquiry });
    });
    app.delete('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
        const db = loadDb();
        const idx = db.enquiries.findIndex((e) => e.id === req.params.id);
        if (idx === -1) {
            res.status(404).json({ error: 'Enquiry not found.' });
            return;
        }
        db.enquiries.splice(idx, 1);
        saveDb();
        res.json({ ok: true });
    });
    // Admin: Portfolio Projects CRUD
    app.get('/api/admin/projects', requireAdmin, (_req, res) => {
        res.json({ projects: loadDb().projects });
    });
    const projectSchema = z.object({
        title: z.string().trim().min(2).max(140),
        slug: z.string().trim().max(160).optional(),
        category: z.string().trim().min(2).max(80),
        summary: z.string().trim().min(5).max(320),
        description: z.string().trim().max(4000).optional().default(''),
        challenge: z.string().trim().max(2000).optional().default(''),
        solution: z.string().trim().max(2000).optional().default(''),
        technologies: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
        clientName: z.string().trim().max(120).optional().default(''),
        customerId: z.string().trim().max(80).optional(),
        year: z.number().int().min(2000).max(2035).optional().default(new Date().getFullYear()),
        liveUrl: z.string().trim().max(300).optional().default(''),
        imageUrl: z.string().trim().max(500).optional().default(''),
        mockupVariant: z.enum(['commerce', 'analytics', 'editorial', 'booking', 'portal', 'saas']).optional(),
        featured: z.boolean().optional().default(false),
        published: z.boolean().optional().default(true),
        progressPercent: z.number().int().min(0).max(100).optional().default(100),
        projectStage: z.string().trim().max(60).optional().default('Launched'),
    });
    app.post('/api/admin/projects', requireAdmin, (req, res) => {
        const parsed = projectSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data.' });
            return;
        }
        const db = loadDb();
        const now = new Date().toISOString();
        const baseSlug = slugify(parsed.data.slug || parsed.data.title) || generateId('project');
        const uniqueSlug = db.projects.some((p) => p.slug === baseSlug) ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
        const project = {
            id: generateId('prj'),
            ...parsed.data,
            slug: uniqueSlug,
            liveUrl: sanitizeUrl(parsed.data.liveUrl),
            imageUrl: sanitizeUrl(parsed.data.imageUrl),
            description: parsed.data.description || parsed.data.summary,
            createdAt: now,
            updatedAt: now,
        };
        db.projects.unshift(project);
        saveDb();
        res.status(201).json({ project });
    });
    app.put('/api/admin/projects/:id', requireAdmin, (req, res) => {
        const parsed = projectSchema.partial().safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project update.' });
            return;
        }
        const db = loadDb();
        const project = db.projects.find((p) => p.id === req.params.id);
        if (!project) {
            res.status(404).json({ error: 'Project not found.' });
            return;
        }
        Object.assign(project, parsed.data, {
            slug: parsed.data.slug ? slugify(parsed.data.slug) || project.slug : project.slug,
            liveUrl: parsed.data.liveUrl !== undefined ? sanitizeUrl(parsed.data.liveUrl) : project.liveUrl,
            imageUrl: parsed.data.imageUrl !== undefined ? sanitizeUrl(parsed.data.imageUrl) : project.imageUrl,
            updatedAt: new Date().toISOString(),
        });
        saveDb();
        res.json({ project });
    });
    app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
        const db = loadDb();
        const idx = db.projects.findIndex((p) => p.id === req.params.id);
        if (idx === -1) {
            res.status(404).json({ error: 'Project not found.' });
            return;
        }
        db.projects.splice(idx, 1);
        saveDb();
        res.json({ ok: true });
    });
    // Admin: Customer Project Updates
    app.post('/api/admin/project-updates', requireAdmin, (req, res) => {
        const schema = z.object({
            projectId: z.string().trim().min(1),
            customerId: z.string().trim().min(1),
            title: z.string().trim().min(2).max(160),
            message: z.string().trim().min(5).max(2000),
            stage: z.string().trim().min(2).max(80),
            progressPercent: z.number().int().min(0).max(100),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project update.' });
            return;
        }
        const db = loadDb();
        const project = db.projects.find((p) => p.id === parsed.data.projectId);
        const customer = db.users.find((u) => u.id === parsed.data.customerId);
        if (!project || !customer) {
            res.status(404).json({ error: 'Project or customer not found.' });
            return;
        }
        project.customerId = customer.id;
        project.projectStage = parsed.data.stage;
        project.progressPercent = parsed.data.progressPercent;
        project.updatedAt = new Date().toISOString();
        const update = {
            id: generateId('upd'),
            ...parsed.data,
            authorName: req.user.name,
            createdAt: new Date().toISOString(),
        };
        db.projectUpdates.unshift(update);
        saveDb();
        createNotification(customer.id, `Project update: ${project.title}`, parsed.data.title, '/portal');
        queueEmail({
            to: customer.email,
            subject: `Update on ${project.title}: ${parsed.data.title}`,
            bodyPreview: `${parsed.data.stage} (${parsed.data.progressPercent}%) — ${parsed.data.message}`,
            category: 'project_update',
        });
        res.status(201).json({ update });
    });
    // Admin: Services CRUD
    app.get('/api/admin/services', requireAdmin, (_req, res) => {
        res.json({ services: loadDb().services.sort((a, b) => a.order - b.order) });
    });
    const serviceSchema = z.object({
        title: z.string().trim().min(2).max(140),
        shortDescription: z.string().trim().min(5).max(320),
        description: z.string().trim().max(4000).optional().default(''),
        features: z.array(z.string().trim().min(1)).default([]),
        benefits: z.array(z.string().trim().min(1)).default([]),
        process: z.array(z.string().trim().min(1)).default([]),
        technologies: z.array(z.string().trim().min(1)).default([]),
        startingPrice: z.string().trim().max(60).optional().default(''),
        deliveryTime: z.string().trim().max(60).optional().default(''),
        imageUrl: z.string().trim().max(500).optional().default(''),
        iconKey: z.string().trim().max(40).optional().default('Code2'),
        order: z.number().int().min(0).max(999).optional().default(10),
        active: z.boolean().optional().default(true),
    });
    app.post('/api/admin/services', requireAdmin, (req, res) => {
        const parsed = serviceSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data.' });
            return;
        }
        const db = loadDb();
        const now = new Date().toISOString();
        const slug = slugify(parsed.data.title) || generateId('service');
        const service = {
            id: generateId('srv'),
            slug: db.services.some((s) => s.slug === slug) ? `${slug}-${Date.now().toString(36)}` : slug,
            ...parsed.data,
            description: parsed.data.description || parsed.data.shortDescription,
            imageUrl: sanitizeUrl(parsed.data.imageUrl),
            faqs: [],
            createdAt: now,
            updatedAt: now,
        };
        db.services.push(service);
        saveDb();
        res.status(201).json({ service });
    });
    app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
        const parsed = serviceSchema.partial().safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service update.' });
            return;
        }
        const db = loadDb();
        const service = db.services.find((s) => s.id === req.params.id);
        if (!service) {
            res.status(404).json({ error: 'Service not found.' });
            return;
        }
        Object.assign(service, parsed.data, {
            imageUrl: parsed.data.imageUrl !== undefined ? sanitizeUrl(parsed.data.imageUrl) : service.imageUrl,
            updatedAt: new Date().toISOString(),
        });
        saveDb();
        res.json({ service });
    });
    app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
        const db = loadDb();
        const idx = db.services.findIndex((s) => s.id === req.params.id);
        if (idx === -1) {
            res.status(404).json({ error: 'Service not found.' });
            return;
        }
        db.services.splice(idx, 1);
        saveDb();
        res.json({ ok: true });
    });
    // Admin: Pricing Plans CRUD
    app.get('/api/admin/pricing', requireAdmin, (_req, res) => {
        res.json({ plans: loadDb().pricingPlans.sort((a, b) => a.order - b.order) });
    });
    const planSchema = z.object({
        name: z.string().trim().min(2).max(80),
        subtitle: z.string().trim().max(300).optional().default(''),
        priceDisplay: z.string().trim().min(1).max(60),
        priceNumeric: z.number().nullable().optional(),
        billingLabel: z.string().trim().max(80).optional().default('one-time project'),
        pagesIncluded: z.string().trim().max(80).optional().default('Custom'),
        responsiveDesign: z.boolean().optional().default(true),
        seoSetup: z.string().trim().max(140).optional().default('Essential SEO'),
        supportDuration: z.string().trim().max(100).optional().default('30 days support'),
        deliveryTimeline: z.string().trim().max(80).optional().default('2–4 weeks'),
        features: z.array(z.string().trim().min(1)).default([]),
        highlighted: z.boolean().optional().default(false),
        active: z.boolean().optional().default(true),
        order: z.number().int().min(0).max(99).optional().default(1),
    });
    app.post('/api/admin/pricing', requireAdmin, (req, res) => {
        const parsed = planSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid pricing plan.' });
            return;
        }
        const db = loadDb();
        const now = new Date().toISOString();
        const plan = {
            id: generateId('plan'),
            slug: slugify(parsed.data.name) || generateId('plan'),
            ...parsed.data,
            priceNumeric: parsed.data.priceNumeric ?? null,
            createdAt: now,
            updatedAt: now,
        };
        db.pricingPlans.push(plan);
        saveDb();
        res.status(201).json({ plan });
    });
    app.put('/api/admin/pricing/:id', requireAdmin, (req, res) => {
        const parsed = planSchema.partial().safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid pricing update.' });
            return;
        }
        const db = loadDb();
        const plan = db.pricingPlans.find((p) => p.id === req.params.id);
        if (!plan) {
            res.status(404).json({ error: 'Pricing plan not found.' });
            return;
        }
        Object.assign(plan, parsed.data, { updatedAt: new Date().toISOString() });
        saveDb();
        res.json({ plan });
    });
    app.delete('/api/admin/pricing/:id', requireAdmin, (req, res) => {
        const db = loadDb();
        const idx = db.pricingPlans.findIndex((p) => p.id === req.params.id);
        if (idx === -1) {
            res.status(404).json({ error: 'Plan not found.' });
            return;
        }
        db.pricingPlans.splice(idx, 1);
        saveDb();
        res.json({ ok: true });
    });
    // Admin: Blog Posts CRUD
    app.get('/api/admin/blog', requireAdmin, (_req, res) => {
        res.json({ posts: loadDb().blogPosts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
    });
    const blogBlockSchema = z.object({
        type: z.enum(['heading', 'paragraph', 'list', 'quote']),
        text: z.string().max(4000).optional(),
        items: z.array(z.string().max(500)).optional(),
    });
    const blogSchema = z.object({
        title: z.string().trim().min(3).max(180),
        slug: z.string().trim().max(200).optional(),
        excerpt: z.string().trim().min(5).max(400),
        category: z.string().trim().min(2).max(60),
        tags: z.array(z.string().trim().min(1)).default([]),
        authorName: z.string().trim().max(100).optional().default('Northfield Editorial Team'),
        imageUrl: z.string().trim().max(500).optional().default(''),
        content: z.array(blogBlockSchema).min(1),
        published: z.boolean().optional().default(false),
        metaTitle: z.string().trim().max(180).optional().default(''),
        metaDescription: z.string().trim().max(320).optional().default(''),
    });
    app.post('/api/admin/blog', requireAdmin, (req, res) => {
        const parsed = blogSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article payload.' });
            return;
        }
        const db = loadDb();
        const now = new Date().toISOString();
        const baseSlug = slugify(parsed.data.slug || parsed.data.title) || generateId('post');
        const post = {
            id: generateId('post'),
            ...parsed.data,
            slug: db.blogPosts.some((b) => b.slug === baseSlug) ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug,
            imageUrl: sanitizeUrl(parsed.data.imageUrl),
            content: parsed.data.content,
            readTimeMinutes: estimateReadTimeMinutes(parsed.data.content),
            createdAt: now,
            updatedAt: now,
        };
        db.blogPosts.unshift(post);
        saveDb();
        res.status(201).json({ post });
    });
    app.put('/api/admin/blog/:id', requireAdmin, (req, res) => {
        const parsed = blogSchema.partial().safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article update.' });
            return;
        }
        const db = loadDb();
        const post = db.blogPosts.find((b) => b.id === req.params.id);
        if (!post) {
            res.status(404).json({ error: 'Article not found.' });
            return;
        }
        Object.assign(post, parsed.data, {
            slug: parsed.data.slug ? slugify(parsed.data.slug) || post.slug : post.slug,
            imageUrl: parsed.data.imageUrl !== undefined ? sanitizeUrl(parsed.data.imageUrl) : post.imageUrl,
            readTimeMinutes: parsed.data.content ? estimateReadTimeMinutes(parsed.data.content) : post.readTimeMinutes,
            updatedAt: new Date().toISOString(),
        });
        saveDb();
        res.json({ post });
    });
    app.delete('/api/admin/blog/:id', requireAdmin, (req, res) => {
        const db = loadDb();
        const idx = db.blogPosts.findIndex((b) => b.id === req.params.id);
        if (idx === -1) {
            res.status(404).json({ error: 'Article not found.' });
            return;
        }
        db.blogPosts.splice(idx, 1);
        saveDb();
        res.json({ ok: true });
    });
    // Admin: Testimonials CRUD
    app.get('/api/admin/testimonials', requireAdmin, (_req, res) => {
        res.json({ testimonials: loadDb().testimonials });
    });
    app.post('/api/admin/testimonials', requireAdmin, (req, res) => {
        const schema = z.object({
            authorName: z.string().trim().min(2).max(120),
            role: z.string().trim().min(2).max(120),
            company: z.string().trim().min(2).max(120),
            quote: z.string().trim().min(10).max(1200),
            projectTitle: z.string().trim().max(140).optional().default(''),
            published: z.boolean().optional().default(true),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial.' });
            return;
        }
        const db = loadDb();
        const now = new Date().toISOString();
        const testimonial = { id: generateId('tst'), ...parsed.data, createdAt: now, updatedAt: now };
        db.testimonials.unshift(testimonial);
        saveDb();
        res.status(201).json({ testimonial });
    });
    app.delete('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
        const db = loadDb();
        const idx = db.testimonials.findIndex((t) => t.id === req.params.id);
        if (idx === -1) {
            res.status(404).json({ error: 'Testimonial not found.' });
            return;
        }
        db.testimonials.splice(idx, 1);
        saveDb();
        res.json({ ok: true });
    });
    // Admin: FAQs CRUD
    app.get('/api/admin/faqs', requireAdmin, (_req, res) => {
        res.json({ faqs: loadDb().faqs.sort((a, b) => a.order - b.order) });
    });
    app.post('/api/admin/faqs', requireAdmin, (req, res) => {
        const schema = z.object({
            question: z.string().trim().min(5).max(300),
            answer: z.string().trim().min(5).max(1500),
            category: z.string().trim().min(2).max(60).optional().default('General'),
            order: z.number().int().min(0).max(999).optional().default(10),
            published: z.boolean().optional().default(true),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ.' });
            return;
        }
        const db = loadDb();
        const now = new Date().toISOString();
        const faq = { id: generateId('faq'), ...parsed.data, createdAt: now, updatedAt: now };
        db.faqs.push(faq);
        saveDb();
        res.status(201).json({ faq });
    });
    app.delete('/api/admin/faqs/:id', requireAdmin, (req, res) => {
        const db = loadDb();
        const idx = db.faqs.findIndex((f) => f.id === req.params.id);
        if (idx === -1) {
            res.status(404).json({ error: 'FAQ not found.' });
            return;
        }
        db.faqs.splice(idx, 1);
        saveDb();
        res.json({ ok: true });
    });
    // Admin: Customers Management
    app.get('/api/admin/customers', requireAdmin, (_req, res) => {
        const db = loadDb();
        const customers = db.users
            .filter((u) => u.role === 'customer')
            .map((u) => ({
                ...toSafeUser(u),
                enquiryCount: db.enquiries.filter((e) => e.customerId === u.id || e.email.toLowerCase() === u.email.toLowerCase()).length,
                projectCount: db.projects.filter((p) => p.customerId === u.id).length,
            }));
        res.json({ customers });
    });
    app.patch('/api/admin/customers/:id', requireAdmin, (req, res) => {
        const schema = z.object({ active: z.boolean() });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: 'Invalid status update.' });
            return;
        }
        const db = loadDb();
        const user = db.users.find((u) => u.id === req.params.id && u.role === 'customer');
        if (!user) {
            res.status(404).json({ error: 'Customer not found.' });
            return;
        }
        user.active = parsed.data.active;
        user.updatedAt = new Date().toISOString();
        saveDb();
        res.json({ customer: toSafeUser(user) });
    });
    // Admin: Website Settings & SEO
    app.get('/api/admin/settings', requireAdmin, (_req, res) => {
        res.json({ settings: loadDb().settings });
    });
    app.put('/api/admin/settings', requireAdmin, (req, res) => {
        const db = loadDb();
        const incoming = req.body;
        if (!incoming || typeof incoming !== 'object') {
            res.status(400).json({ error: 'Invalid settings payload.' });
            return;
        }
        db.settings = {
            ...db.settings,
            businessName: typeof incoming.businessName === 'string' && incoming.businessName.trim() ? incoming.businessName.trim().slice(0, 120) : db.settings.businessName,
            tagline: typeof incoming.tagline === 'string' ? incoming.tagline.trim().slice(0, 200) : db.settings.tagline,
            heroHeadline: typeof incoming.heroHeadline === 'string' && incoming.heroHeadline.trim() ? incoming.heroHeadline.trim().slice(0, 200) : db.settings.heroHeadline,
            heroDescription: typeof incoming.heroDescription === 'string' ? incoming.heroDescription.trim().slice(0, 500) : db.settings.heroDescription,
            logoUrl: typeof incoming.logoUrl === 'string' ? sanitizeUrl(incoming.logoUrl) : db.settings.logoUrl,
            faviconUrl: typeof incoming.faviconUrl === 'string' ? sanitizeUrl(incoming.faviconUrl) : db.settings.faviconUrl,
            email: typeof incoming.email === 'string' ? incoming.email.trim().slice(0, 160) : db.settings.email,
            phone: typeof incoming.phone === 'string' ? incoming.phone.trim().slice(0, 40) : db.settings.phone,
            whatsappNumber: typeof incoming.whatsappNumber === 'string' ? incoming.whatsappNumber.replace(/[^\d+]/g, '').slice(0, 25) : db.settings.whatsappNumber,
            whatsappDefaultMessage: typeof incoming.whatsappDefaultMessage === 'string' ? incoming.whatsappDefaultMessage.trim().slice(0, 300) : db.settings.whatsappDefaultMessage,
            address: typeof incoming.address === 'string' ? incoming.address.trim().slice(0, 240) : db.settings.address,
            officeHours: typeof incoming.officeHours === 'string' ? incoming.officeHours.trim().slice(0, 120) : db.settings.officeHours,
            foundedYear: typeof incoming.foundedYear === 'number' && incoming.foundedYear >= 1980 && incoming.foundedYear <= new Date().getFullYear() ? incoming.foundedYear : db.settings.foundedYear,
            footerText: typeof incoming.footerText === 'string' ? incoming.footerText.trim().slice(0, 400) : db.settings.footerText,
            socialLinks: incoming.socialLinks
                ? {
                    linkedin: sanitizeUrl(incoming.socialLinks.linkedin),
                    twitter: sanitizeUrl(incoming.socialLinks.twitter),
                    github: sanitizeUrl(incoming.socialLinks.github),
                    instagram: sanitizeUrl(incoming.socialLinks.instagram),
                }
                : db.settings.socialLinks,
            about: incoming.about
                ? {
                    introduction: String(incoming.about.introduction || '').slice(0, 1500),
                    story: String(incoming.about.story || '').slice(0, 2000),
                    mission: String(incoming.about.mission || '').slice(0, 1000),
                    vision: String(incoming.about.vision || '').slice(0, 1000),
                    values: Array.isArray(incoming.about.values)
                        ? incoming.about.values.slice(0, 8).map((v) => ({
                            title: String(v.title || '').slice(0, 100),
                            description: String(v.description || '').slice(0, 400),
                        }))
                        : db.settings.about.values,
                }
                : db.settings.about,
            seo: incoming.seo
                ? {
                    defaultMetaTitle: String(incoming.seo.defaultMetaTitle || '').slice(0, 160),
                    defaultMetaDescription: String(incoming.seo.defaultMetaDescription || '').slice(0, 320),
                    canonicalBaseUrl: sanitizeUrl(incoming.seo.canonicalBaseUrl),
                    ogImageUrl: sanitizeUrl(incoming.seo.ogImageUrl),
                    gaMeasurementId: String(incoming.seo.gaMeasurementId || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40),
                    sitemapEnabled: Boolean(incoming.seo.sitemapEnabled),
                }
                : db.settings.seo,
            updatedAt: new Date().toISOString(),
        };
        saveDb();
        res.json({ settings: db.settings });
    });
    // Admin: Database backup export
    app.get('/api/admin/backup', requireAdmin, (_req, res) => {
        const backup = buildBackupPayload();
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="northfield-backup.json"');
        res.send(JSON.stringify(backup, null, 2));
    });
}
