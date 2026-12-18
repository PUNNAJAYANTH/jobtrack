import { useState } from 'react';
import { api } from './api.js';

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const body = Object.fromEntries(new FormData(e.target));
      onLogin(await api(`/auth/${isNew ? 'register' : 'login'}`, { method: 'POST', body }));
    } catch (err) { setError(err.message); }
  };
  return (
    <main className="auth">
      <h1>JobTrack</h1>
      <p>Never miss a follow-up on a job application.</p>
      <form onSubmit={submit}>
        {isNew && <input name="name" placeholder="Name" aria-label="Name" required />}
        <input name="email" type="email" placeholder="Email" aria-label="Email" required />
        <input name="password" type="password" placeholder="Password" aria-label="Password" minLength="8" required />
        {error && <p className="error" role="alert">{error}</p>}
        <button>{isNew ? 'Create account' : 'Log in'}</button>
      </form>
      <button className="link" onClick={() => setIsNew(!isNew)}>{isNew ? 'I already have an account' : 'Create a new account'}</button>
    </main>
  );
}
