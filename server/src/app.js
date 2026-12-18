import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, Application } from './models.js';
import { HttpError, parseApplication } from './logic.js';

export const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

const session = (user) => ({
  name: user.name,
  token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' }),
});

app.post('/api/auth/register', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8)
    throw new HttpError(400, 'Enter a name, a valid email and a password of 8+ characters');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
});

app.post('/api/auth/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body?.email || '').trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(String(req.body?.password || ''), user.passwordHash)))
    throw new HttpError(401, 'Wrong email or password');
  res.json(session(user));
});

// Everything below requires a valid token.
app.use('/api', (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    throw new HttpError(401, 'Please log in again');
  }
  next();
});

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid application id');
};

app.get('/api/applications', async (req, res) => {
  res.json(await Application.find({ user: req.userId }).sort({ updatedAt: -1 }));
});

app.post('/api/applications', async (req, res) => {
  const data = parseApplication(req.body);
  res.status(201).json(await Application.create({ ...data, user: req.userId }));
});

app.put('/api/applications/:id', async (req, res) => {
  checkId(req.params.id);
  const updated = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.userId }, parseApplication(req.body), { new: true, runValidators: true });
  if (!updated) throw new HttpError(404, 'Application not found');
  res.json(updated);
});

app.delete('/api/applications/:id', async (req, res) => {
  checkId(req.params.id);
  const deleted = await Application.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!deleted) throw new HttpError(404, 'Application not found');
  res.status(204).end();
});

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'That email is already registered' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : err.message });
});
