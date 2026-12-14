# MERN migration status

This archive separates the existing application into `frontend/` and `backend/` and converts the source to JavaScript/JSX only.

- Frontend: React + Vite + JavaScript.
- Backend: Node.js + Express + JavaScript.
- Current persistence: JSON file at `backend/data/agency.json`.
- MongoDB/Mongoose: **not connected yet**. `MONGODB_URI` is reserved for the next migration step.

The existing server routes, authentication, enquiry workflows, admin features, uploads, SEO endpoints, seed content, and validation logic have been moved into the backend. The frontend API helper has been moved to `frontend/src/services/api.js`.

Do not set `MONGODB_URI` expecting MongoDB to be active until the JSON data layer has been replaced with Mongoose models/repositories and the routes have been migrated.
