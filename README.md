# Task Manager

A full-stack MERN app where users can sign up, log in and manage their own tasks.

## Features
- Sign up, log in and log out (JWT authentication, bcrypt password hashing)
- Add, edit, delete and complete tasks
- Set low, medium or high priority
- Search by title and filter by status or priority
- Each user can access only their own tasks
- Responsive layout

## Tech stack
React (Vite), Node.js, Express, MongoDB, Mongoose, JWT

## Getting started
Requires Node.js 20.6+ and MongoDB (local or Atlas).

```bash
git clone https://github.com/YOUR_USERNAME/task-manager.git
cd task-manager
npm install
```

Copy `.env.example` to `.env` and fill in:

```
MONGODB_URI=your-mongodb-connection-string
JWT_SECRET=your-long-random-string
```

Run these in two terminals, then open http://localhost:5173:

```bash
npm run server
npm run dev
```

## API
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/tasks` | List and filter tasks |
| POST | `/api/tasks` | Add a task |
| PATCH | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

Task endpoints need an `Authorization: Bearer <token>` header.

## Deployment (Vercel)
1. Import the repository into Vercel.
2. Add `MONGODB_URI` (an Atlas string) and `JWT_SECRET` as environment variables.
3. Allow Vercel to connect in Atlas Network Access (`0.0.0.0/0`), using a strong database password.
4. Deploy.

## Future improvements
Due dates, password reset, rate limiting and automated tests.
