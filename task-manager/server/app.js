import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Task } from './models.js';

const app = express();
app.use(express.json({ limit: '10kb' }));

// Reuse the connection between serverless invocations
let connection;
app.use(async (req, res, next) => {
  const { MONGODB_URI, JWT_SECRET } = process.env;
  if (!MONGODB_URI || !JWT_SECRET) throw new Error('Missing environment variables');
  connection ??= mongoose.connect(MONGODB_URI).catch((e) => { connection = null; throw e; });
  await connection;
  next();
});

const fail = (res, code, error) => res.status(code).json({ error });
const sign = (user) => ({
  token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' }),
  email: user.email,
});

app.post('/api/auth/signup', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, 'Enter a valid email.');
  if (password.length < 8) return fail(res, 400, 'Password needs at least 8 characters.');
  if (await User.exists({ email })) return fail(res, 409, 'That email already has an account.');
  const user = await User.create({ email, password: await bcrypt.hash(password, 12) });
  res.status(201).json(sign(user));
});

app.post('/api/auth/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body?.email || '').trim().toLowerCase() });
  const ok = user && await bcrypt.compare(String(req.body?.password || ''), user.password);
  if (!ok) return fail(res, 401, 'Wrong email or password.');
  res.json(sign(user));
});

const auth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch {
    fail(res, 401, 'Please log in again.');
  }
};

// Only these fields can be set by the client
const pick = (body = {}) => Object.fromEntries(
  ['title', 'priority', 'done'].filter((k) => k in body).map((k) => [k, body[k]])
);

app.get('/api/tasks', auth, async (req, res) => {
  const { status, priority, search } = req.query;
  const query = { user: req.userId };
  if (status === 'open' || status === 'done') query.done = status === 'done';
  if (['low', 'medium', 'high'].includes(priority)) query.priority = priority;
  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.title = { $regex: safe, $options: 'i' };
  }
  res.json(await Task.find(query).sort({ createdAt: -1 }));
});

app.post('/api/tasks', auth, async (req, res) => {
  res.status(201).json(await Task.create({ ...pick(req.body), user: req.userId }));
});

app.patch('/api/tasks/:id', auth, async (req, res) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.userId }, pick(req.body), { new: true, runValidators: true });
  task ? res.json(task) : fail(res, 404, 'Task not found.');
});

app.delete('/api/tasks/:id', auth, async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
  task ? res.status(204).end() : fail(res, 404, 'Task not found.');
});

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') return fail(res, 400, 'Invalid input.');
  if (err.code === 11000) return fail(res, 409, 'That email already has an account.');
  console.error(err);
  fail(res, 500, 'Server error. Try again.');
});

export default app;
