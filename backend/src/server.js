import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(MODULE_DIR, '..');
const PROJECT_ROOT = path.resolve(BACKEND_ROOT, '..');

// Load the project-level environment file (and optionally a backend-specific one).
dotenv.config({ path: path.join(PROJECT_ROOT, '.env') });
dotenv.config({ path: path.join(BACKEND_ROOT, '.env') });

// Import after dotenv so session/security modules see configured environment values.
const [{ default: express }, { loadDb }, { registerRoutes }] = await Promise.all([
  import('express'),
  import('./config/database.js'),
  import('./routes/index.js'),
]);

const PORT = Number(process.env.PORT) || 3000;
const FRONTEND_DIST = path.join(PROJECT_ROOT, 'frontend', 'dist');

async function startServer() {
  loadDb();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  registerRoutes(app);

  // Unknown API routes return JSON 404 instead of frontend HTML.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // In production, Express can serve the independently built frontend.
  if (process.env.NODE_ENV === 'production' && fs.existsSync(FRONTEND_DIST)) {
    app.use(express.static(FRONTEND_DIST));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Northfield Studio API running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start backend:', error);
  process.exit(1);
});
