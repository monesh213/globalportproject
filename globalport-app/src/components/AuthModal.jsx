import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export function AuthModal({ onDone, onClose }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'candidate' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [owner, setOwner] = useState(true);
  useEffect(() => { api.hasOwner().then(setOwner); }, []);
  const set = k => e => { setForm({ ...form, [k]: e.target.value }); setError(''); };

  const submit = async e => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const user = mode === 'login' ? await api.login(form.email, form.password)
        : mode === 'owner' ? await api.setupOwner(form) : await api.register(form);
      onDone(user, mode);
    } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="gp-modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <form className="gp-sheet pop-in" style={{ maxWidth: 420, display: 'grid', gap: 12 }} onSubmit={submit} noValidate>
        <h2 style={{ fontWeight: 800, fontSize: 24, margin: 0 }}>{mode === 'login' ? 'Welcome back' : mode === 'owner' ? 'Set up owner account' : 'Create your account'}</h2>
        {mode !== 'owner' && (
          <div className="gp-segment" role="group" aria-label="Sign in or register" style={{ justifySelf: 'start' }}>
            <button type="button" aria-pressed={mode === 'login'} onClick={() => { setMode('login'); setError(''); }}>Sign in</button>
            <button type="button" aria-pressed={mode === 'register'} onClick={() => { setMode('register'); setError(''); }}>Register</button>
          </div>
        )}
        {mode === 'register' && (
          <div className="gp-segment" role="group" aria-label="Account type" style={{ justifySelf: 'start' }}>
            {['candidate', 'recruiter'].map(r => <button type="button" key={r} aria-pressed={form.role === r} onClick={() => setForm({ ...form, role: r })}>{r === 'candidate' ? '🎓 Candidate' : '🏢 Recruiter'}</button>)}
          </div>
        )}
        {mode !== 'login' && <input className="input-field" placeholder="Full name" aria-label="Full name" value={form.name} onChange={set('name')} autoComplete="name" />}
        <input className="input-field" type="email" placeholder={form.role === 'recruiter' && mode === 'register' ? 'Company email address' : 'Email address'} aria-label="Email" value={form.email} onChange={set('email')} autoComplete="email" />
        <input className="input-field" type="password" placeholder="Password (8 characters or more)" aria-label="Password" value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {error && <p className="gp-error" role="alert">{error}</p>}
        <button className="btn-primary gp-btn" type="submit" disabled={busy} style={{ padding: '13px 0' }}>{busy ? 'Please wait…' : 'Continue →'}</button>
        <button className="btn-ghost gp-btn" type="button" onClick={onClose}>Cancel</button>
        {api.demo && !owner && mode !== 'owner' && <button type="button" className="gp-link" onClick={() => { setMode('owner'); setError(''); }}>Owner setup (demo, first time only)</button>}
        {api.demo && <p className="gp-muted" style={{ fontSize: 12 }}>Demo mode: accounts are saved only in this browser.</p>}
      </form>
    </div>
  );
}
