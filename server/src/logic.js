import { STATUSES } from './models.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (message) => { throw new HttpError(400, message); };

export function parseApplication(body = {}) {
  const text = (value, max) => {
    const result = String(value ?? '').trim();
    if (result.length > max) fail(`Text must be ${max} characters or fewer`);
    return result;
  };
  const company = text(body.company, 80);
  const role = text(body.role, 80);
  const notes = text(body.notes, 500);
  const followUp = text(body.followUp, 10);
  if (!company || !role) fail('Company and role are required');
  if (!STATUSES.includes(body.status)) fail('Choose a valid status');
  if (followUp) {
    const date = new Date(`${followUp}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== followUp) fail('Enter a valid date');
  }
  return { company, role, notes, followUp, status: body.status };
}
