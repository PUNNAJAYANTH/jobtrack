import { useCallback, useEffect, useState } from 'react';
import { api, STATUSES } from './api.js';

const blank = { company: '', role: '', status: 'Applied', followUp: '', notes: '' };

export default function Dashboard({ name, onLogout }) {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const today = new Date().toLocaleDateString('en-CA');

  const handle = useCallback((err) => (err.status === 401 ? onLogout() : setError(err.message)), []);
  const load = useCallback(() => api('/applications').then(setItems).catch(handle), [handle]);
  useEffect(() => { load(); }, [load]);

  const run = async (action) => {
    setError('');
    try { await action(); await load(); } catch (err) { handle(err); }
  };
  const reset = () => { setForm(blank); setEditId(null); };
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await api(editId ? `/applications/${editId}` : '/applications', { method: editId ? 'PUT' : 'POST', body: form });
      reset();
    });
  };
  const remove = (id) => window.confirm('Delete this application?') && run(() => api(`/applications/${id}`, { method: 'DELETE' }));
  const field = (key) => ({ value: form[key], 'aria-label': key, onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const options = STATUSES.map((s) => <option key={s}>{s}</option>);
  const due = (a) => a.followUp && a.followUp <= today && !['Offer', 'Rejected'].includes(a.status);
  const rows = (items || []).filter((a) =>
    (filter === 'All' || a.status === filter) && `${a.company} ${a.role}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <main>
      <header>
        <h1>JobTrack</h1>
        <button className="link" onClick={onLogout}>Log out {name}</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      <section className="totals">
        {STATUSES.map((s) => <p key={s} className={`s-${s}`}>{s} <strong>{(items || []).filter((a) => a.status === s).length}</strong></p>)}
      </section>

      <h2>{editId ? 'Edit application' : 'Add application'}</h2>
      <form className="row" onSubmit={save}>
        <input placeholder="Company" maxLength="80" required {...field('company')} />
        <input placeholder="Role" maxLength="80" required {...field('role')} />
        <select {...field('status')}>{options}</select>
        <label>Follow up on <input type="date" {...field('followUp')} /></label>
        <input placeholder="Notes" maxLength="500" {...field('notes')} />
        <button>{editId ? 'Save changes' : 'Add'}</button>
        {editId && <button type="button" className="link" onClick={reset}>Cancel</button>}
      </form>

      <h2>Applications</h2>
      <div className="row">
        <input placeholder="Search company or role" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        {search && <button type="button" className="link" onClick={() => setSearch('')}>Clear</button>}
        <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All</option>{options}</select>
      </div>
      {!items && !error && <p>Loading…</p>}
      {items && !rows.length && <p>No applications to show. Add one above or change the filter.</p>}
      <ul>
        {rows.map((a) => (
          <li key={a._id}>
            <span>
              <b>{a.company}</b> · {a.role} <i className={`badge s-${a.status}`}>{a.status}</i>
              {due(a) && <em className="error"> Follow-up due {a.followUp}</em>}
              {a.notes && <small> {a.notes}</small>}
            </span>
            <button className="link" onClick={() => { setEditId(a._id); setForm({ ...a }); }}>Edit</button>
            <button className="link" onClick={() => remove(a._id)}>Delete</button>
          </li>
        ))}
      </ul>
    </main>
  );
}