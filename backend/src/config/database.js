
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { MongoClient } from 'mongodb';

import {
  initialBlogPosts,
  initialFaqs,
  initialPricingPlans,
  initialProjects,
  initialServices,
  initialSettings,
  initialTestimonials,
} from '../data/initial-data.js';

import {
  hashPassword,
  verifyPassword,
} from '../middleware/security.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

export const DATA_DIR = path.resolve(
  process.env.DATA_DIR || path.join(MODULE_DIR, '../../data')
);

export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

const DB_FILE = path.join(DATA_DIR, 'agency.json');
const STATE_ID = 'main';

let state = null;
let mongoClient = null;
let stateCollection = null;

let writeQueue = Promise.resolve();
let lastWriteError = null;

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

function normalizeDb(data) {
  const fallback = createInitialDb();

  return {
    users: Array.isArray(data?.users) ? data.users : fallback.users,
    enquiries: Array.isArray(data?.enquiries) ? data.enquiries : fallback.enquiries,
    projects: Array.isArray(data?.projects) ? data.projects : fallback.projects,
    projectUpdates: Array.isArray(data?.projectUpdates)
      ? data.projectUpdates
      : fallback.projectUpdates,
    services: Array.isArray(data?.services) ? data.services : fallback.services,
    pricingPlans: Array.isArray(data?.pricingPlans)
      ? data.pricingPlans
      : fallback.pricingPlans,
    blogPosts: Array.isArray(data?.blogPosts)
      ? data.blogPosts
      : fallback.blogPosts,
    testimonials: Array.isArray(data?.testimonials)
      ? data.testimonials
      : fallback.testimonials,
    faqs: Array.isArray(data?.faqs) ? data.faqs : fallback.faqs,
    notifications: Array.isArray(data?.notifications)
      ? data.notifications
      : fallback.notifications,
    settings: data?.settings
      ? { ...fallback.settings, ...data.settings }
      : fallback.settings,
    analyticsEvents: Array.isArray(data?.analyticsEvents)
      ? data.analyticsEvents
      : fallback.analyticsEvents,
    emailOutbox: Array.isArray(data?.emailOutbox)
      ? data.emailOutbox
      : fallback.emailOutbox,
  };
}

function readLegacyData() {
  if (!fs.existsSync(DB_FILE)) {
    return createInitialDb();
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return normalizeDb(JSON.parse(raw));
  } catch (error) {
    console.error('Could not read existing agency.json:', error);
    return createInitialDb();
  }
}

function ensureEnvironmentAdmin() {
  const passcode = (process.env.ADMIN_PASSCODE || '').trim();

  const email = (
    process.env.ADMIN_EMAIL || 'admin@northfieldstudio.example'
  ).trim().toLowerCase();

  if (!passcode) return false;

  const existingAdmin = state.users.find(
    (user) => String(user.email || '').toLowerCase() === email
  );

  const now = new Date().toISOString();

  if (!existingAdmin) {
    state.users.push({
      id: generateId('usr'),
      name: 'Studio Administrator',
      email,
      passwordHash: hashPassword(passcode),
      role: 'admin',
      company: state.settings.businessName,
      emailVerified: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    });

    return true;
  }

  const needsUpdate =
    existingAdmin.role !== 'admin' ||
    !existingAdmin.active ||
    !verifyPassword(passcode, existingAdmin.passwordHash);

  if (needsUpdate) {
    existingAdmin.passwordHash = hashPassword(passcode);
    existingAdmin.role = 'admin';
    existingAdmin.active = true;
    existingAdmin.emailVerified = true;
    existingAdmin.updatedAt = now;
    return true;
  }

  return false;
}

// Connect to MongoDB before the Express server starts.
export async function connectDatabase() {
  ensureDirectories();

  const uri = (process.env.MONGODB_URI || '').trim();

  // Allow JSON storage only during local development.
  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'MONGODB_URI is required in production.'
      );
    }

    state = readLegacyData();

    ensureEnvironmentAdmin();

    await saveDb();

    console.warn(
      'MongoDB URI not found. Using local JSON storage.'
    );

    return;
  }

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 15000,
  });

  try {
    await client.connect();

    const database = client.db(
      process.env.MONGODB_DB || 'northfield_studio'
    );

    stateCollection = database.collection('app_state');
    mongoClient = client;

    // Load existing application data.
    const existingData = await stateCollection.findOne({
      _id: STATE_ID,
    });

    if (existingData?.data) {
      state = normalizeDb(existingData.data);

      console.log('Application data loaded from MongoDB.');
    } else {
      // First connection: import the existing JSON file,
      // or use initial-data.js if no JSON file exists.
      state = readLegacyData();

      await stateCollection.updateOne(
        { _id: STATE_ID },
        {
          $set: {
            data: structuredClone(state),
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );

      console.log('Initial application data saved to MongoDB.');
    }

    if (ensureEnvironmentAdmin()) {
      await saveDb();
    }

    console.log(
      `MongoDB connected successfully: ${database.databaseName}`
    );

  } catch (error) {
    stateCollection = null;
    mongoClient = null;

    await client.close().catch(() => {});

    throw error;
  }
}

// Access the in-memory application data.
export function loadDb() {
  if (!state) {
    throw new Error(
      'Database is not initialized. Connect to the database first.'
    );
  }

  return state;
}

// Save application state to MongoDB.
export function saveDb() {
  if (!state) {
    return Promise.resolve();
  }

  // Local development fallback.
  if (!stateCollection) {
    ensureDirectories();

    const tempPath = `${DB_FILE}.tmp`;

    fs.writeFileSync(
      tempPath,
      JSON.stringify(state, null, 2),
      'utf8'
    );

    fs.renameSync(tempPath, DB_FILE);

    return Promise.resolve();
  }

  const snapshot = structuredClone(state);

  const operation = writeQueue.then(() =>
    stateCollection.updateOne(
      { _id: STATE_ID },
      {
        $set: {
          data: snapshot,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    )
  );

  writeQueue = operation.then(
    () => {
      lastWriteError = null;
    },
    (error) => {
      lastWriteError = error;
      console.error('MongoDB save failed:', error);
    }
  );

  return operation;
}

// Wait until all pending database writes finish.
export async function flushDb() {
  await writeQueue;

  if (lastWriteError) {
    throw lastWriteError;
  }
}

export function getDatabaseProvider() {
  return stateCollection ? 'mongodb' : 'json_file_store';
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

  if ((process.env.ADMIN_PASSCODE || '').trim().length > 0) {
    return true;
  }

  return db.users.some(
    (user) => user.role === 'admin' && user.active
  );
}

export function queueEmail(entry) {
  const db = loadDb();

  const hasExternalMail = Boolean(
    process.env.RESEND_API_KEY || process.env.SMTP_URL
  );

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

  const record = {
    id: generateId('ntf'),
    userId,
    title,
    message,
    read: false,
    link,
    createdAt: new Date().toISOString(),
  };

  db.notifications.unshift(record);

  if (db.notifications.length > 500) {
    db.notifications = db.notifications.slice(0, 500);
  }

  saveDb();

  return record;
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
