import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';
import { parseApplication } from '../src/logic.js';

process.env.JWT_SECRET = 'test-secret';
const auth = `Bearer ${jwt.sign({ id: '507f1f77bcf86cd799439011' }, 'test-secret')}`;
const valid = { company: ' Acme ', role: 'Intern', status: 'Applied' };

test('text is trimmed', () => assert.equal(parseApplication(valid).company, 'Acme'));
test('bad status and date are rejected', () => {
  assert.throws(() => parseApplication({ ...valid, status: 'Ghosted' }), /status/);
  assert.throws(() => parseApplication({ ...valid, followUp: '2026-02-30' }), /date/);
});
test('protected routes need a token', async () => {
  await request(app).get('/api/applications').expect(401);
});
test('bad input returns 400', async () => {
  await request(app).post('/api/applications').set('Authorization', auth).send({}).expect(400);
  await request(app).delete('/api/applications/abc').set('Authorization', auth).expect(400);
});
