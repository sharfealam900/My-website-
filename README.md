# Northfield Studio

Northfield Studio is organized as a JavaScript-only React + Express application with separate frontend and backend workspaces.

## Tech stack

- Frontend: React, React Router, Vite, JavaScript/JSX
- Backend: Node.js, Express, JavaScript
- Validation: Zod
- Current persistence: local JSON file (`backend/data/agency.json`)

> MongoDB/Mongoose is not connected in this version yet. See [MERN-MIGRATION-NOTE.md](./MERN-MIGRATION-NOTE.md).

## Requirements

- Node.js 20.19 or newer
- npm 10 or newer recommended

## Setup

1. Copy `.env.example` to `.env` in the project root.
2. Install all workspace dependencies from the project root:

   ```bash
   npm install
   ```

3. Start both frontend and backend:

   ```bash
   npm run dev
   ```

Frontend: http://localhost:5173  
Backend API: http://localhost:3000  
API health: http://localhost:3000/api/health

The frontend Vite server proxies `/api`, `/robots.txt`, and `/sitemap.xml` to Express.

## Useful commands

```bash
npm run dev             # Start frontend and backend together
npm run dev:frontend    # Start only React/Vite
npm run dev:backend     # Start only Express
npm run build           # Build the frontend
npm test                # Run frontend and backend tests
```

For a single-server production deployment, build the frontend first, then set `NODE_ENV=production` and start the backend. Express will serve `frontend/dist` when it exists.

## Project structure

```text
northfield-studio/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/images/
│   │   ├── components/
│   │   │   ├── admin/
│   │   │   └── ui/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── tests/
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/database.js
│   │   ├── data/initial-data.js
│   │   ├── middleware/security.js
│   │   ├── routes/index.js
│   │   ├── utils/validation.js
│   │   └── server.js
│   ├── tests/
│   └── package.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```
# My-website-
