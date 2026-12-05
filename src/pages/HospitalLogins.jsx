import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon } from '../icons.jsx';
import { toast } from '../toast.jsx';

// Hospital logins: one admin account per hospital (or more). Each sees only
// its own hospital's bookings and enquiries, and nothing else in the admin.
// Only the main admin opens this page.
export function HospitalLogins() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ hospital: '', email: '', password: '', name: '' });
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(null); // { id, password }

  const load = () => api('/api/auth/hospital-logins').then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function add(e) {
    e.preventDefault();
    setError('');
    if (!form.hospital) { setError('Choose a hospital'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setBusy(true);
    try {
      await api('/api/auth/hospital-logins', { method: 'POST', body: form });
      toast(`Login created for Kinder ${form.hospital}`);
      setForm({ hospital: '', email: '', password: '', name: '' });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset(e) {
    e.preventDefault();
    if (resetting.password.length < 8) { toast('Password must be at least 8 characters', 'error'); return; }
    try {
      await api(`/api/auth/hospital-logins/${resetting.id}`, { method: 'PATCH', body: { password: resetting.password } });
      toast('New password set');
      setResetting(null);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function remove(user) {
    if (!confirm(`Remove the login ${user.email}?\n\nIt will no longer be able to sign in. Its hospital's enquiries are kept.`)) return;
    try {
      await api(`/api/auth/hospital-logins/${user.id}`, { method: 'DELETE' });
      toast('Login removed');
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="card form-card">
        <h2>Hospital logins</h2>
        <p className="muted card-hint">
          A hospital login signs in to this admin and sees only its own hospital’s bookings and enquiries.
          It cannot open or change anything else. Your main admin login is not affected.
        </p>
      </section>

      <form className="card form-card" onSubmit={add}>
        <h2>Add a hospital login</h2>
        <div className="form-grid">
          <div className="form-row">
            <label htmlFor="hl-hospital">Hospital</label>
            <select id="hl-hospital" value={form.hospital} onChange={(e) => setForm({ ...form, hospital: e.target.value })} required>
              <option value="">Choose…</option>
              {(data?.hospitals || []).map((h) => <option key={h} value={h}>Kinder {h}</option>)}
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="hl-email">Login ID (email)</label>
            <input id="hl-email" type="email" autoComplete="off" placeholder="kinderhospitals@kochi.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-row">
            <label htmlFor="hl-password">Password</label>
            <input id="hl-password" type="text" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <small className="muted">At least 8 characters. Share it with the hospital privately.</small>
          </div>
          <div className="form-row">
            <label htmlFor="hl-name">Name shown (optional)</label>
            <input id="hl-name" type="text" placeholder="Kinder Kochi front office" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
        </div>
        {error && <div className="error-text" role="alert"><Icon name="alert" size={14} /> {error}</div>}
        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy}><Icon name="plus" size={16} /> {busy ? 'Creating…' : 'Create login'}</button>
        </div>
      </form>

      <div className="card table-card">
        {!data ? <p className="muted">Loading…</p> : data.users.length === 0 ? (
          <p className="muted">No hospital logins yet.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Hospital</th><th>Login ID</th><th>Name</th><th aria-label="Actions"></th></tr></thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td><strong>Kinder {u.hospital}</strong></td>
                  <td>{u.email}</td>
                  <td>{u.name}</td>
                  <td className="actions-cell">
                    {resetting?.id === u.id ? (
                      <form onSubmit={reset} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input type="text" autoComplete="new-password" placeholder="New password" aria-label={`New password for ${u.email}`}
                          value={resetting.password} onChange={(e) => setResetting({ ...resetting, password: e.target.value })} autoFocus />
                        <button className="btn btn-primary">Save</button>
                        <button type="button" className="btn btn-ghost" onClick={() => setResetting(null)}>Cancel</button>
                      </form>
                    ) : (
                      <>
                        <button className="btn btn-ghost" onClick={() => setResetting({ id: u.id, password: '' })}><Icon name="pencil" size={15} /> New password</button>
                        <button className="btn btn-ghost" onClick={() => remove(u)} aria-label={`Remove ${u.email}`}><Icon name="trash" size={15} /> Remove</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
