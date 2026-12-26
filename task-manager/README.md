# Task manager

A MERN app: sign up, log in, and add, edit, delete, search and filter your own tasks.

**Stack:** React (Vite), Express, MongoDB with Mongoose, JWT.

## Run locally
Needs Node 20.6+ and a MongoDB database (a free Atlas cluster works).

    npm install
    cp .env.example .env    # then fill in both values
    npm run server          # terminal 1
    npm run dev             # terminal 2, open http://localhost:5173

## Deploy on Vercel
1. Push this repo to GitHub and import it in Vercel (framework preset: Vite).
2. Add the `MONGODB_URI` and `JWT_SECRET` environment variables.
3. In Atlas, under Network Access, allow `0.0.0.0/0` (Vercel IPs change). Use a strong database password.
4. Deploy. If you change variables later, redeploy.

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/signup, /api/auth/login | Get a token |
| GET | /api/tasks?status=&priority=&search= | List and filter |
| POST | /api/tasks | Add |
| PATCH, DELETE | /api/tasks/:id | Edit, delete |

Task routes need `Authorization: Bearer <token>`.

## Limitations
The token is kept in localStorage, and there is no rate limiting or password reset.
