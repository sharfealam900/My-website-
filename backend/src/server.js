
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

const BACKEND_ROOT = path.resolve(MODULE_DIR, '..');
const PROJECT_ROOT = path.resolve(BACKEND_ROOT, '..');

// Load environment variables.
dotenv.config({
  path: path.join(PROJECT_ROOT, '.env'),
});

dotenv.config({
  path: path.join(BACKEND_ROOT, '.env'),
});

// Import after loading environment variables.
const [
  { default: express },
  { connectDatabase, flushDb },
  { registerRoutes },
] = await Promise.all([
  import('express'),
  import('./config/database.js'),
  import('./routes/index.js'),
]);

const PORT = Number(process.env.PORT) || 3000;

const FRONTEND_DIST = path.join(
  PROJECT_ROOT,
  'frontend',
  'dist'
);

async function startServer() {

  // Connect to MongoDB before accepting requests.
  await connectDatabase();

  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(express.json({ limit: '10mb' }));

  app.use(
    express.urlencoded({
      extended: true,
      limit: '2mb',
    })
  );

  // Wait for MongoDB writes before returning JSON responses
  // to requests that can modify application data.
  app.use((req, res, next) => {

    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      next();
      return;
    }

    const sendJson = res.json.bind(res);

    res.json = (payload) => {

      flushDb()
        .then(() => sendJson(payload))
        .catch((error) => {

          console.error(
            'Database persistence failed:',
            error
          );

          if (!res.headersSent) {
            res.statusCode = 503;

            res.setHeader(
              'Content-Type',
              'application/json; charset=utf-8'
            );

            res.end(
              JSON.stringify({
                error: 'Unable to save your changes. Please try again.',
              })
            );
          }
        });

      return res;
    };

    next();
  });

  registerRoutes(app);

  // Unknown API routes.
  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: 'API endpoint not found.',
    });
  });

  // Optional frontend serving.
  if (
    process.env.NODE_ENV === 'production' &&
    fs.existsSync(FRONTEND_DIST)
  ) {
    app.use(express.static(FRONTEND_DIST));

    app.get('*', (_req, res) => {
      res.sendFile(
        path.join(FRONTEND_DIST, 'index.html')
      );
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Northfield Studio API running on port ${PORT}`
    );
  });
}

startServer().catch((error) => {
  console.error('Failed to start backend:', error);
  process.exit(1);
});
