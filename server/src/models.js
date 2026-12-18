import mongoose from 'mongoose';

export const STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

export const User = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
}));

const applicationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  company: { type: String, required: true },
  role: { type: String, required: true },
  status: { type: String, enum: STATUSES, required: true },
  followUp: { type: String, default: '' }, // YYYY-MM-DD or empty
  notes: { type: String, default: '' },
}, { timestamps: true });

export const Application = mongoose.model('Application', applicationSchema);
