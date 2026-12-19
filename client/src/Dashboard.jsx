import { useCallback, useEffect, useState } from 'react';
import { api, STATUSES } from './api.js';

const blank = { company: '', role: '', status: 'Applied', followUp: '', notes: '' };
const NEXT = { Applied: 'Assessment', Assessment: 'Interview', Interview: 'Offer' };

export default function Dashboard({ name, onLogout }) {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [dueOnly, setDueOnly] = useState(false);
  const [saving, setSaving] = useState(false);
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
  const save = async (e) => {
    e.preventDefault();
    if (saving) return; // stops double-click duplicates
    setSaving(true);
    await run(async () => {
      await api(editId ? `/applications/${editId}` : '/applications', { method: editId ? 'PUT' : 'POST', body: form });
      reset();
    });
    setSaving(false);
  };
  const setStatus = (a, status) => run(() => api(`/applications/${a._id}`, {
    method: 'PUT', body: { company: a.company, role: a.role, notes: a.notes, followUp: a.followUp, status },
  }));
  const remove = (id) => window.confirm('Delete this application?') && run(() => api(`/applications/${id}`, { method: 'DELETE' }));
  const field = (key) => ({ value: form[key], 'aria-label': key, onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const options = STATUSES.map((s) => <option key={s}>{s}</option>);
  const due = (a) => a.followUp && a.followUp <= today && !['Offer', 'Rejected'].includes(a.status);
  const all = items || [];
  const dueCount = all.filter(due).length;
  const filtered = filter !== 'All' || search || dueOnly || sort !== 'recent';
  const rows = all
    .filter((a) => (filter === 'All' || a.status === filter) && (!dueOnly || due(a))
      && `${a.company} ${a.role}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (sort === 'followUp' ? (a.followUp || '9999').localeCompare(b.followUp || '9999') : 0));
  const clearFilters = () => { setFilter('All'); setSearch(''); setDueOnly(false); setSort('recent'); };

  const exportCsv = () => {
    const safe = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
    const lines = [['Company', 'Role', 'Status', 'Follow-up', 'Notes'], ...rows.map((a) => [a.company, a.role, a.status, a.followUp, a.notes])];
    const url = URL.createObjectURL(new Blob([lines.map((r) => r.map(safe).join(',')).join('\n')], { type: 'text/csv' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: 'applications.csv' });
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main>
      <header className="top">
        <h1>JobTrack</h1>
        <span className="who">{name}</span>
        <button className="btn ghost" onClick={exportCsv} disabled={!rows.length}>Export CSV ({rows.length})</button>
        <button className="btn ghost" onClick={onLogout}>Log out</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}

      <section className="stats">
        <button className={`stat ${filter === 'All' ? 'active' : ''}`} onClick={() => setFilter('All')}>All <strong>{all.length}</strong></button>
        {STATUSES.map((s) => (
          <button key={s} className={`stat s-${s} ${filter === s ? 'active' : ''}`} onClick={() => setFilter(filter === s ? 'All' : s)}>
            {s} <strong>{all.filter((a) => a.status === s).length}</strong>
          </button>
        ))}
      </section>

      <section className="card">
        <h2>{editId ? 'Edit application' : 'Add application'}</h2>
        <form className="grid" onSubmit={save}>
          <input placeholder="Company" maxLength="80" required {...field('company')} />
          <input placeholder="Role" maxLength="80" required {...field('role')} />
          <select {...field('status')}>{options}</select>
          <label>Follow up on <input type="date" {...field('followUp')} /></label>
          <input placeholder="Notes" maxLength="500" {...field('notes')} />
          <div className="actions">
            <button className="btn" disabled={saving}>{saving ? 'Saving…' : editId ? 'Save changes' : 'Add application'}</button>
            <button type="button" className="btn ghost" onClick={reset}>{editId ? 'Cancel' : 'Reset form'}</button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Applications</h2>
        <div className="toolbar">
          <input placeholder="Search company or role" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
          {search && <button type="button" className="btn ghost small" onClick={() => setSearch('')}>Clear</button>}
          <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All</option>{options}</select>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">Recently updated</option><option value="followUp">Follow-up date</option>
          </select>
          <button className={`btn ghost ${dueOnly ? 'on' : ''}`} onClick={() => setDueOnly(!dueOnly)}>Due follow-ups ({dueCount})</button>
          {filtered && <button className="btn ghost" onClick={clearFilters}>Reset filters</button>}
        </div>

        {!items && !error && <p className="muted">Loading…</p>}
        {items && !rows.length && <p className="muted">{all.length ? 'No applications match your filters.' : 'No applications yet. Add your first one above.'}</p>}
        <ul>
          {rows.map((a) => (
            <li key={a._id}>
              <div className="info">
                <b>{a.company}</b> · {a.role} <i className={`badge s-${a.status}`}>{a.status}</i>
                {due(a) && <em className="due">Follow-up due {a.followUp}</em>}
                {a.followUp && !due(a) && <small>Follow up {a.followUp}</small>}
                {a.notes && <small>{a.notes}</small>}
              </div>
              <div className="actions">
                {NEXT[a.status] && <button className="btn small" onClick={() => setStatus(a, NEXT[a.status])}>Move to {NEXT[a.status]}</button>}
                {NEXT[a.status] && <button className="btn ghost small danger" onClick={() => setStatus(a, 'Rejected')}>Mark rejected</button>}
                <button className="btn ghost small" onClick={() => { setEditId(a._id); setForm({ ...blank, ...a }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                <button className="btn ghost small danger" onClick={() => remove(a._id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}