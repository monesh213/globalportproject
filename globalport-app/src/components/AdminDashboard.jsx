import { useCallback, useEffect, useState } from 'react';
import { AnimatedCard, Badge } from './shared.jsx';
import { FileViewer } from './FileViewer.jsx';
import { VERIFY_BADGE } from '../lib/status.js';
import { api } from '../lib/api.js';
import { activePlan, rupees } from '../lib/plans.js';

const TABS = [['overview', '📊 Overview'], ['approvals', '✅ Approvals'], ['companies', '🏢 Companies'], ['candidates', '🎓 Candidates'], ['jobs', '💼 Jobs'], ['payments', '💳 Payments'], ['activity', '🧾 Activity']];

const csv = rows => {
  const cell = v => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = 'globalport-users.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

function Recruiter({ u, review, onDecide, onSuspend }) {
  const v = u.verification || {};
  const [note, setNote] = useState(null);
  const [ai, setAi] = useState('');
  const [status, color] = VERIFY_BADGE[v.status || 'NONE'];
  return (
    <div className="gp-item">
      <div className="gp-head" style={{ margin: 0 }}>
        <div>
          <strong>{u.name}</strong> <Badge color={color}>{status}</Badge> {u.suspended && <Badge color="red">Suspended</Badge>}
          <div className="gp-muted">{u.email}</div>
          <div className="gp-muted">{v.company || 'No company yet'}{v.hrId ? ` • HR ID ${v.hrId}` : ''}{v.designation ? ` • ${v.designation}` : ''}{v.website ? ` • ${v.website}` : ''}</div>
        </div>
        {v.status && v.status !== 'NONE' && <Badge color={review.recommend ? 'green' : 'amber'}>{review.recommend ? '👍 Recommend approve' : '✋ Ask for more proof'}</Badge>}
      </div>
      {v.status && v.status !== 'NONE' && (
        <details>
          <summary className="gp-link">Verification check: {review.score}%. {review.summary}</summary>
          <ul style={{ listStyle: 'none', padding: '10px 0 0', margin: 0 }}>
            {review.checks.map(c => <li key={c.label} style={{ fontSize: 13, color: c.ok ? '#4ade80' : '#f87171' }}>{c.ok ? '✓' : '✕'} {c.label}</li>)}
          </ul>
        </details>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <FileViewer file={v.idCard} label="ID card" />
        <FileViewer file={v.offerLetter} text={v.offerText} label="Offer letter" />
        {!api.demo && v.status !== 'NONE' && <button type="button" className="btn-ghost gp-btn" onClick={async () => { setAi('Asking the AI model…'); try { setAi((await api.aiReview(u.id))?.opinion || 'AI is not configured on the server.'); } catch (e) { setAi(e.message); } }}>🤖 AI opinion</button>}
        {v.status && v.status !== 'NONE' && v.status !== 'APPROVED' && <button type="button" className="btn-primary gp-btn" onClick={() => onDecide(u, 'APPROVED', '')}>Approve</button>}
        {v.status && v.status !== 'NONE' && <button type="button" className="btn-ghost gp-btn" onClick={() => setNote(review.message || 'Please send your company ID card photo and HR offer letter.')}>Request documents</button>}
        {v.status && v.status !== 'NONE' && v.status !== 'REJECTED' && <button type="button" className="btn-ghost gp-btn" onClick={() => onDecide(u, 'REJECTED', 'Your verification was rejected.')}>{v.status === 'APPROVED' ? 'Revoke' : 'Reject'}</button>}
        <button type="button" className="btn-ghost gp-btn" onClick={() => onSuspend(u)}>{u.suspended ? 'Restore' : 'Suspend'}</button>
      </div>
      {ai && <p className="gp-pre">{ai}</p>}
      {note !== null && (
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="gp-label">Message to the recruiter<textarea className="input-field" value={note} onChange={e => setNote(e.target.value)} /></label>
          <span><button type="button" className="btn-primary gp-btn" onClick={() => { onDecide(u, 'MORE_INFO', note); setNote(null); }}>Send request</button> <button type="button" className="btn-ghost gp-btn" onClick={() => setNote(null)}>Cancel</button></span>
        </div>
      )}
    </div>
  );
}

function Candidate({ u, applications, onSuspend }) {
  const p = u.profile || {};
  const lines = (title, items, fmt) => items?.length > 0 && <div><div className="gp-muted" style={{ fontWeight: 700 }}>{title}</div>{items.map(x => <div key={x.id} style={{ fontSize: 13 }}>{fmt(x)}</div>)}</div>;
  return (
    <details className="gp-item">
      <summary style={{ cursor: 'pointer' }}>
        <strong>{u.name}</strong> <span className="gp-muted">{u.email} • {activePlan(u.sub).label} • {applications} applications</span> {u.suspended && <Badge color="red">Suspended</Badge>}
      </summary>
      <div className="gp-muted">{[p.phone, p.location, `Joined ${new Date(u.createdAt).toLocaleDateString('en-IN')}`].filter(Boolean).join(' • ')}</div>
      {p.skills?.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{p.skills.map(s => <Badge key={s} color="blue">{s}</Badge>)}</div>}
      {lines('Education', p.education, x => [x.degree, x.field, x.school, x.year, x.cgpa && `CGPA ${x.cgpa}`].filter(Boolean).join(' • '))}
      {lines('Experience', p.hasExperience ? p.experience : [], x => [x.title, x.company, x.duration].filter(Boolean).join(' • '))}
      {lines('Projects', p.projects, x => [x.title, x.about].filter(Boolean).join(': '))}
      {lines('Certificates', p.certificates, x => [x.title, x.issuer, x.year].filter(Boolean).join(' • '))}
      <div style={{ display: 'flex', gap: 8 }}>
        {p.resume && <FileViewer file={p.resume.file} text={p.resume.text} label="View resume" />}
        <button type="button" className="btn-ghost gp-btn" onClick={() => onSuspend(u)}>{u.suspended ? 'Restore' : 'Suspend'}</button>
      </div>
    </details>
  );
}

export function AdminDashboard({ pushToast, onChanged }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const load = useCallback(() => api.adminData().then(setData).catch(e => pushToast('⚠️', 'Could not load', e.message)), [pushToast]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <p className="gp-muted" style={{ padding: 40 }}>Loading…</p>;

  const run = async (fn, done) => { try { await fn(); await load(); onChanged(); if (done) pushToast('🛡', done, ''); } catch (e) { pushToast('⚠️', 'Failed', e.message); } };
  const decide = (u, status, note) => run(() => api.decide(u.id, status, note), status === 'APPROVED' ? `${u.name} approved` : status === 'MORE_INFO' ? 'Request sent' : 'Rejected');
  const suspend = u => run(() => api.suspend(u.id, !u.suspended));
  const match = u => `${u.name} ${u.email} ${u.verification?.company || ''} ${(u.profile?.skills || []).join(' ')}`.toLowerCase().includes(search.toLowerCase());
  const recruiters = data.users.filter(u => u.role === 'recruiter');
  const candidates = data.users.filter(u => u.role === 'candidate');
  const pending = recruiters.filter(u => u.verification?.status === 'PENDING');
  const companies = Object.entries(recruiters.reduce((all, u) => { const c = u.verification?.company?.trim() || 'No company yet'; (all[c] ||= []).push(u); return all; }, {}));
  const realCompanies = companies.filter(([c]) => c !== 'No company yet');
  const revenue = data.payments.reduce((n, p) => n + p.amount, 0);
  const card = u => <Recruiter key={u.id} u={u} review={data.reviews[u.id]} onDecide={decide} onSuspend={suspend} />;

  return (
    <section style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 24px', display: 'grid', gap: 18 }}>
      <h2 className="fade-up" style={{ fontSize: 32, fontWeight: 800, margin: 0 }}>🛡 Admin Dashboard</h2>
      <div className="gp-pills" role="tablist" style={{ margin: 0 }}>
        {TABS.map(([id, label]) => <button type="button" role="tab" key={id} className="gp-pill" aria-selected={tab === id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}{id === 'approvals' && pending.length ? ` (${pending.length})` : ''}</button>)}
      </div>

      {tab === 'overview' && (
        <>
          <div className="gp-grid">
            {[[candidates.length, 'Candidates', '#6366f1', 'candidates'], [recruiters.length, 'Recruiters', '#38bdf8', 'companies'], [realCompanies.length, 'Companies', '#a78bfa', 'companies'], [pending.length, 'Pending approvals', '#f59e0b', 'approvals'], [data.jobs.length, 'Posted jobs', '#38bdf8', 'jobs'], [data.applications.length, 'Applications', '#6366f1', 'jobs'], [rupees(revenue), 'Test revenue', '#4ade80', 'payments']].map(([v, l, c, to]) => (
              <button type="button" key={l} className="gp-stat card-hover" onClick={() => setTab(to)}><span style={{ fontSize: 26, fontWeight: 800, color: c }}>{v}</span><span className="gp-muted">{l}</span></button>
            ))}
          </div>
          <AnimatedCard>
            <div className="gp-head"><h3>📣 Announcement to all users</h3>{data.announcement && <Badge color="green">Live</Badge>}</div>
            {data.announcement && <p style={{ marginBottom: 10 }}>{data.announcement}</p>}
            <input className="input-field" value={message} maxLength={160} onChange={e => setMessage(e.target.value)} placeholder="Write a short message" aria-label="Announcement" />
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn-primary gp-btn" disabled={!message.trim()} onClick={() => run(() => api.announce(message), 'Published').then(() => setMessage(''))}>Publish</button>
              {data.announcement && <button type="button" className="btn-ghost gp-btn" onClick={() => run(() => api.announce(''), 'Cleared')}>Clear</button>}
              <button type="button" className="btn-ghost gp-btn" onClick={() => csv([['Name', 'Email', 'Role', 'Company', 'Status', 'Plan'], ...data.users.map(u => [u.name, u.email, u.role, u.verification?.company, u.suspended ? 'Suspended' : u.role === 'recruiter' ? u.verification?.status : 'Active', activePlan(u.sub).label])])}>⬇ Export users (CSV)</button>
              {api.demo && <button type="button" className="btn-ghost gp-btn" onClick={() => run(() => api.loadSamples(), 'Sample data loaded')}>🧪 Load sample data</button>}
            </div>
            {api.demo && <p className="gp-muted" style={{ marginTop: 8 }}>Sample accounts use the password sample123, for example priya@novatech.sample.example.</p>}
          </AnimatedCard>
        </>
      )}

      {tab === 'approvals' && (
        <AnimatedCard>
          <div className="gp-head"><h3>Waiting for your decision</h3></div>
          {pending.map(card)}
          {!pending.length && <p className="gp-muted">Nothing waiting.</p>}
        </AnimatedCard>
      )}

      {(tab === 'companies' || tab === 'candidates') && <input className="input-field" value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search by name, email, company or skill" aria-label="Search people" />}

      {tab === 'companies' && (
        <>
          <p className="gp-muted">{realCompanies.length} companies • {recruiters.length} recruiters</p>
          {companies.filter(([, list]) => list.some(match)).map(([name, list]) => (
            <AnimatedCard key={name}>
              <div className="gp-head"><h3>🏢 {name}</h3><Badge color="blue">{list.length} recruiter{list.length > 1 ? 's' : ''}</Badge></div>
              {list.filter(match).map(card)}
            </AnimatedCard>
          ))}
          {!recruiters.length && <p className="gp-muted">No recruiters yet.</p>}
        </>
      )}

      {tab === 'candidates' && (
        <AnimatedCard>
          <div className="gp-head"><h3>{candidates.length} candidates</h3></div>
          {candidates.filter(match).map(u => <Candidate key={u.id} u={u} applications={data.applications.filter(a => a.candidateId === u.id).length} onSuspend={suspend} />)}
          {!candidates.length && <p className="gp-muted">No candidates yet.</p>}
        </AnimatedCard>
      )}

      {tab === 'jobs' && (
        <AnimatedCard>
          <div className="gp-head"><h3>Jobs posted by recruiters</h3></div>
          {data.jobs.map(j => (
            <div key={j.id} className="gp-row">
              <span><strong>{j.title}</strong> <span className="gp-muted">{j.company} • {data.applications.filter(a => a.jobId === j.id).length} applications</span></span>
              <button type="button" className="btn-ghost gp-btn" onClick={() => run(() => api.removeJob(j.id), 'Job removed')}>Remove</button>
            </div>
          ))}
          {!data.jobs.length && <p className="gp-muted">No jobs posted yet.</p>}
        </AnimatedCard>
      )}

      {tab === 'payments' && (
        <AnimatedCard>
          <div className="gp-head"><h3>Payments</h3><Badge color="amber">Test mode</Badge></div>
          {data.payments.map(p => <div key={p.id} className="gp-row"><span className="gp-muted">{data.users.find(u => u.id === p.userId)?.email} • {p.plan} • {new Date(p.at).toLocaleDateString('en-IN')}</span><strong style={{ color: '#4ade80' }}>{rupees(p.amount)}</strong></div>)}
          {!data.payments.length && <p className="gp-muted">No payments yet.</p>}
        </AnimatedCard>
      )}

      {tab === 'activity' && (
        <AnimatedCard>
          <div className="gp-head"><h3>Activity log</h3></div>
          {data.audit.map(a => <div key={a.id} className="gp-row"><span>{a.text}</span><span className="gp-muted">{new Date(a.at).toLocaleString('en-IN')}</span></div>)}
          {!data.audit.length && <p className="gp-muted">No activity yet.</p>}
        </AnimatedCard>
      )}
    </section>
  );
}
