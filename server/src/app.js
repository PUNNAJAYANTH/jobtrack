import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, Application } from './models.js';
import { HttpError, parseApplication } from './logic.js';

// The app is exported (not started here) so tests can use it without opening a port.
export const app = express();

// Only our React app may call this API from a browser.
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
// Turn JSON request bodies into objects; reject bodies over 10 KB.
app.use(express.json({ limit: '10kb' }));

// Builds the login response: the user's name plus a signed token valid for one day.
// The token holds the user's id; only our JWT_SECRET can produce a valid signature.
const session = (user) => ({
  name: user.name,
  token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' }),
});

// ---------- PUBLIC ROUTES (no token needed) ----------

app.post('/api/auth/register', async (req, res) => {
  // Convert to text and trim so odd input (numbers, objects, spaces) cannot break validation.
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8)
    throw new HttpError(400, 'Enter a name, a valid email and a password of 8+ characters');
  // Store only a one-way bcrypt hash, never the real password.
  // A duplicate email makes MongoDB throw code 11000, handled by the error handler at the bottom.
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
});

app.post('/api/auth/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body?.email || '').trim().toLowerCase() });
  // Same message for "no such user" and "wrong password", so attackers cannot discover which emails exist.
  if (!user || !(await bcrypt.compare(String(req.body?.password || ''), user.passwordHash)))
    throw new HttpError(401, 'Wrong email or password');
  res.json(session(user));
});

// ---------- PROTECTED ROUTES (everything declared below needs a valid token) ----------

// Runs before every /api route declared after this line.
app.use('/api', (req, res, next) => {
  try {
    // The frontend sends the header as: Authorization: Bearer <token>
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    // verify() checks the signature and the expiry; it throws if either is bad.
    // The user id comes from the verified token, never from the request body.
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    throw new HttpError(401, 'Please log in again');
  }
  next();
});

// Rejects malformed ids early so MongoDB does not throw a cast error.
const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid application id');
};

// List only this user's applications, most recently changed first.
app.get('/api/applications', async (req, res) => {
  res.json(await Application.find({ user: req.userId }).sort({ updatedAt: -1 }));
});

// Validate the input, then attach the owner on the server side.
app.post('/api/applications', async (req, res) => {
  const data = parseApplication(req.body);
  res.status(201).json(await Application.create({ ...data, user: req.userId }));
});

// Searching by BOTH id and owner stops a user from editing someone else's application.
app.put('/api/applications/:id', async (req, res) => {
  checkId(req.params.id);
  const updated = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.userId }, parseApplication(req.body), { new: true, runValidators: true });
  if (!updated) throw new HttpError(404, 'Application not found');
  res.json(updated);
});

// Same ownership check for delete. 204 means "done, nothing to return".
app.delete('/api/applications/:id', async (req, res) => {
  checkId(req.params.id);
  const deleted = await Application.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!deleted) throw new HttpError(404, 'Application not found');
  res.status(204).end();
});

// ---------- ERROR HANDLING ----------

// Any route that did not match above.
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Central error handler (four parameters tells Express this is the error handler).
app.use((err, req, res, next) => {
  // Duplicate email on register.
  if (err.code === 11000) return res.status(409).json({ message: 'That email is already registered' });
  const status = err.status || 500;
  // Log real server errors for us, but never show internal details to the user.
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : err.message });
});