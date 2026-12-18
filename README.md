# JobTrack: Job and Internship Application Tracker

Applicants lose track of where they applied and when to follow up. JobTrack keeps applications, statuses and follow-up dates in one place.

## Features
Register and log in, add/edit/delete applications, status counts, search and filter, follow-up due alerts, server-side validation, per-user data.

## Technologies and architecture
React 18 (Vite) -> Express 5 REST API -> Mongoose -> MongoDB. JWT, bcrypt, node:test, Supertest.

API: POST /api/auth/register and /login; GET, POST /api/applications; PUT, DELETE /api/applications/:id.

## Setup and run
Needs Node.js 20+ and MongoDB.

    cd server && npm install && cp .env.example .env   # edit .env
    npm run dev
    # second terminal
    cd client && npm install && npm run dev

Open http://localhost:5173. Run tests with `cd server && npm test`.

## Known limitations
No database or UI tests, no pagination, password reset or login rate limiting; token is stored in localStorage.

## Screenshots
_Add your own._

## AI development experience
Initial code generated with Claude (Anthropic). Add 3-5 tasks you actually did with Code0: how it helped, what you verified, the outcome.
