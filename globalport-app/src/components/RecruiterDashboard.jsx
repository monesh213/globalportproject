import { useCallback, useEffect, useState } from 'react';
import { AnimatedCard, Badge } from './shared.jsx';
import { Suggest, ChipInput } from './Suggest.jsx';
import { FileViewer } from './FileViewer.jsx';
import { api } from '../lib/api.js';
import { SKILL_OPTIONS, JOB_OPTIONS, DEGREES } from '../lib/suggestions.js';
import { activePlan } from '../lib/plans.js';
import { STATUS, VERIFY_BADGE, candidateCode } from '../lib/status.js';

const BLANK = { title: '', state: '', country: 'India', sector: 'IT', type: 'Full-time', mode: 'On-site', expMin: '0', expMax: '2', salary: '', openings: '1', deadline: '', education: '', tags: [], responsibilities: '', desc: '', companyAbout: '', visa: false };
const NEXT = { applied: ['shortlisted', '⭐ Shortlist'], shortlisted: ['interview', '🎙 Move to interview'], interview: ['offer', '🎉 Make offer'] };

function JobForm({ company, sectors, onPost }) {
  const [job, setJob] = useState(BLANK);
  const [error, setError] = useState('');
  const set = k => v => { setJob(j => ({ ...j, [k]: v?.target ? v.target.value : v })); setError(''); };
  const text = (label, k, props = {}) => <label className="gp-label">{label}<input className="input-field" value={job[k]} onChange={set(k)} {...props} /></label>;
  const select = (label, k, options) => <label className="gp-label">{label}<select className="input-field" value={job[k]} onChange={set(k)}>{options.map(o => <option key={o}>{o}</option>)}</select></label>;
  const area = (label, k, placeholder) => <label className="gp-label">{label}<textarea className="input-field" value={job[k]} onChange={set(k)} placeholder={placeholder} /></label>;

  const submit = async e => {
    e.preventDefault();
    const roles = job.responsibilities.split('\n').map(r => r.trim()).filter(Boolean);
    const missing = [!job.title.trim() && 'role', !job.state.trim() && 'city', !job.salary.trim() && 'salary', !job.tags.length && 'required skills', !roles.length && 'responsibilities', job.desc.trim().length < 40 && 'job description (40+ characters)'].filter(Boolean);
    if (missing.length) return setError(`Please add: ${missing.join(', ')}.`);
    if (Number(job.expMax) < Number(job.expMin)) return setError('Maximum experience is lower than minimum.');
    const rest = { ...job };
    delete rest.responsibilities;
    try {
      await onPost({ ...rest, roles, exp: `${job.expMin} to ${job.expMax} years`, companyAbout: job.companyAbout.trim() || `${company} is hiring on GlobalPort.` });
      setJob(BLANK);
    } catch (err) { setError(err.message); }
  };

  return (
    <AnimatedCard>
      <div className="gp-head"><h3>📝 Post a new job</h3></div>
      <form onSubmit={submit} style={{ display: 'grid', gap: 14 }} noValidate>
        <div className="gp-grid">
          <label className="gp-label">Company name<input className="input-field" value={company} readOnly /></label>
          <label className="gp-label">Role<Suggest value={job.title} onChange={set('title')} options={JOB_OPTIONS} placeholder="Java Developer" /></label>
          {text('City', 'state')}
          {text('Country', 'country')}
          {select('Sector', 'sector', sectors)}
          {select('Employment type', 'type', ['Full-time', 'Part-time', 'Internship', 'Contract'])}
          {select('Work mode', 'mode', ['On-site', 'Hybrid', 'Remote'])}
          {text('Salary', 'salary', { placeholder: '₹6 to 9 LPA' })}
          {text('Min experience (years)', 'expMin', { type: 'number', min: 0 })}
          {text('Max experience (years)', 'expMax', { type: 'number', min: 0 })}
          {text('Openings', 'openings', { type: 'number', min: 1 })}
          {text('Last date to apply', 'deadline', { type: 'date' })}
          <label className="gp-label">Education required<Suggest value={job.education} onChange={set('education')} options={Object.keys(DEGREES)} placeholder="B.E." /></label>
        </div>
        <div className="gp-label">Required skills<ChipInput items={job.tags} onChange={set('tags')} options={SKILL_OPTIONS} placeholder="Type a skill" label="Required skill" /></div>
        {area('Responsibilities (one per line)', 'responsibilities', 'Build REST APIs\nReview code')}
        {area('Job description', 'desc', 'What the role is about and what you are looking for')}
        {area('About the company', 'companyAbout', 'A few lines about your company')}
        <button type="button" role="switch" className="gp-toggle" aria-checked={job.visa} onClick={() => set('visa')(!job.visa)}><i /> Visa sponsorship</button>
        {error && <p className="gp-error" role="alert">{error}</p>}
        <button type="submit" className="btn-primary gp-btn" style={{ padding: '13px 0' }}>Post job</button>
      </form>
    </AnimatedCard>
  );
}

function InterviewForm({ start, onSave, onCancel }) {
  const [v, setV] = useState(start || { date: '', time: '', type: 'Video', confirmed: false, link: '' });
  const [error, setError] = useState('');
  const set = k => e => { setV(x => ({ ...x, [k]: e.target.value })); setError(''); };
  const save = e => {
    e.preventDefault();
    if (!v.date || !v.time) return setError('Choose the date and time.');
    onSave(v);
  };
  return (
    <form onSubmit={save} style={{ display: 'grid', gap: 12 }} noValidate>
      <div className="gp-grid">
        <label className="gp-label">Interview date<input className="input-field" type="date" value={v.date} onChange={set('date')} style={{ colorScheme: 'dark' }} /></label>
        <label className="gp-label">Time<input className="input-field" type="time" value={v.time} onChange={set('time')} style={{ colorScheme: 'dark' }} /></label>
        <label className="gp-label">Mode<select className="input-field" value={v.type} onChange={set('type')}><option>Video</option><option>Phone</option><option>Onsite</option></select></label>
        <label className="gp-label">{v.type === 'Onsite' ? 'Venue' : v.type === 'Phone' ? 'Phone number' : 'Video link'}<input className="input-field" value={v.link} onChange={set('link')} /></label>
      </div>
      <button type="button" role="switch" className="gp-toggle" aria-checked={v.confirmed} onClick={() => setV(x => ({ ...x, confirmed: !x.confirmed }))}><i /> Interview confirmed</button>
      {error && <p className="gp-error" role="alert">{error}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="btn-primary gp-btn">Save interview</button>
        <button type="button" className="btn-ghost gp-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function Applicant({ a, job, onStatus }) {
  const [editing, setEditing] = useState(false);
  const iv = a.interview;
  const p = a.candidate.profile || {};
  const edu = p.education?.[0];
  const next = NEXT[a.status];
  return (
    <div className="gp-item">
      <div className="gp-head" style={{ margin: 0 }}>
        <div>
          <strong>{a.candidate.name}</strong> <Badge color={STATUS[a.status][1]}>{STATUS[a.status][0]}</Badge>{a.auto && a.status === 'shortlisted' && <> <Badge color="slate">Auto by match score</Badge></>}
          <div className="gp-muted">ID {candidateCode(a.candidate.id)} • {a.candidate.email}{p.phone ? ` • ${p.phone}` : ''}</div>
          <div className="gp-muted">For {job?.title}{edu ? ` • ${[edu.degree, edu.field, edu.year].filter(Boolean).join(', ')}${edu.cgpa ? ` • CGPA ${edu.cgpa}` : ''}` : ''}</div>
        </div>
        <Badge color={a.score >= 70 ? 'green' : a.score >= 40 ? 'amber' : 'red'}>{a.score}% match</Badge>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {a.matched.map(s => <Badge key={s} color="green">✓ {s}</Badge>)}
        {a.missing.map(s => <Badge key={s} color="red">✕ {s}</Badge>)}
      </div>
      {iv && a.status === 'interview' && !editing && <p className="gp-muted">📅 {iv.date} at {iv.time} • {iv.type}{iv.link ? ` • ${iv.link}` : ''} • {iv.confirmed ? 'Confirmed' : 'Not confirmed yet'}</p>}
      {editing && <InterviewForm start={iv} onCancel={() => setEditing(false)} onSave={v => { setEditing(false); onStatus(a, 'interview', v); }} />}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {p.resume ? <FileViewer file={p.resume.file} text={p.resume.text} label="View resume" /> : <span className="gp-muted">No resume uploaded</span>}
        {next && !editing && <button type="button" className="btn-primary gp-btn" onClick={() => (next[0] === 'interview' ? setEditing(true) : onStatus(a, next[0]))}>{next[1]}</button>}
        {a.status === 'interview' && !editing && <button type="button" className="btn-ghost gp-btn" onClick={() => setEditing(true)}>Edit interview</button>}
        {a.status !== 'rejected' && a.status !== 'offer' && <button type="button" className="btn-ghost gp-btn" onClick={() => onStatus(a, 'rejected')}>Reject</button>}
      </div>
    </div>
  );
}

export function RecruiterDashboard({ user, sectors, pushToast, onChanged, goTo }) {
  const [data, setData] = useState({ jobs: [], applicants: [] });
  const [filter, setFilter] = useState('all');
  const [stage, setStage] = useState('all');
  const [allShown, setAllShown] = useState(false);
  const status = user.verification?.status || 'NONE';
  const approved = status === 'APPROVED';
  const paid = activePlan(user.sub).id.startsWith('R_');
  const load = useCallback(() => api.recruiterData().then(setData).catch(e => pushToast('⚠️', 'Could not load', e.message)), [pushToast]);
  useEffect(() => { load(); }, [load]);

  const post = async job => { await api.postJob(job); pushToast('🏢', 'Job posted', `${job.title} is now live`); await load(); onChanged(); };
  const remove = async j => { await api.removeJob(j.id); await load(); onChanged(); };
  const setStatus = async (a, s, interview) => {
    try { await api.setStatus(a.id, s, interview); await load(); pushToast('✅', STATUS[s][0], `${a.candidate.name}'s tracker is updated`); }
    catch (e) { pushToast('⚠️', 'Not updated', e.message); }
  };
  const forJob = data.applicants.filter(a => filter === 'all' || a.jobId === filter);
  const shown = forJob.filter(a => stage === 'all' || a.status === stage);
  const count = id => data.applicants.filter(a => a.jobId === id).length;
  const jobs = [...data.jobs].sort((a, b) => count(b.id) - count(a.id));

  return (
    <section style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 24px', display: 'grid', gap: 18 }}>
      <div className="gp-head" style={{ margin: 0 }}>
        <h2 className="fade-up" style={{ fontSize: 32, fontWeight: 800, margin: 0 }}>🏢 Recruiter Dashboard</h2>
        <Badge color={VERIFY_BADGE[status][1]}>{VERIFY_BADGE[status][0]}</Badge>
      </div>
      <div className="gp-grid">
        {[[data.jobs.length, 'Active jobs', '#6366f1'], [data.applicants.length, 'Applicants', '#38bdf8'], [data.applicants.filter(a => a.status === 'shortlisted').length, 'Shortlisted', '#f59e0b'], [data.applicants.filter(a => a.status === 'offer').length, 'Offers', '#4ade80']].map(([v, l, c], i) => (
          <AnimatedCard key={l} delay={i * 60} style={{ textAlign: 'center' }}><div style={{ fontSize: 26, fontWeight: 800, color: c }}>{v}</div><div className="gp-muted">{l}</div></AnimatedCard>
        ))}
      </div>

      {!approved && (
        <AnimatedCard style={{ borderColor: '#451a03' }}>
          <h3 style={{ fontWeight: 700, marginBottom: 8 }}>🔒 Job posting is locked until the admin approves you</h3>
          {user.verification?.note && <p style={{ color: '#fbbf24', fontSize: 14, marginBottom: 10 }}>Admin message: {user.verification.note}</p>}
          <button type="button" className="btn-primary gp-btn" onClick={() => goTo('profile')}>{status === 'PENDING' ? 'Review my details' : 'Complete verification →'}</button>
        </AnimatedCard>
      )}
      {approved && !paid && (
        <AnimatedCard>
          <h3 style={{ fontWeight: 700, marginBottom: 8 }}>You are approved. Choose a recruiter plan to post jobs.</h3>
          <button type="button" className="btn-primary gp-btn" onClick={() => goTo('pricing')}>See recruiter plans →</button>
        </AnimatedCard>
      )}
      {approved && paid && <JobForm company={user.verification.company} sectors={sectors} onPost={post} />}

      <AnimatedCard>
        <div className="gp-head">
          <h3>🤖 Candidates ranked by match</h3>
          <select className="input-field" style={{ width: 'auto' }} value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by job">
            <option value="all">All jobs</option>
            {data.jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
        </div>
        <p className="gp-muted" style={{ marginBottom: 12 }}>Score compares each resume and skill list with the job. A score of 60% or more with a resume is shortlisted automatically. You decide the rest.</p>
        <div className="gp-pills">
          {[['all', 'All applied'], ...Object.entries(STATUS).filter(([id]) => id !== 'applied').map(([id, [label]]) => [id, label])].map(([id, label]) => (
            <button key={id} type="button" className="gp-pill" aria-pressed={stage === id} onClick={() => setStage(id)}>{label} ({id === 'all' ? forJob.length : forJob.filter(a => a.status === id).length})</button>
          ))}
        </div>
        {shown.map(a => <Applicant key={a.id} a={a} job={data.jobs.find(j => j.id === a.jobId)} onStatus={setStatus} />)}
        {!shown.length && <p className="gp-muted">{forJob.length ? 'No candidates at this stage.' : 'No applications yet.'}</p>}
      </AnimatedCard>
      {data.jobs.length > 0 && (
        <AnimatedCard>
          <div className="gp-head"><h3>Your jobs ({data.jobs.length})</h3></div>
          {(allShown ? jobs : jobs.slice(0, 8)).map(j => (
            <div key={j.id} className="gp-row">
              <span><strong>{j.title}</strong> <span className="gp-muted">{j.state} • {j.exp} • {count(j.id)} applicants</span></span>
              <button type="button" className="btn-ghost gp-btn" onClick={() => remove(j)}>Close job</button>
            </div>
          ))}
          {jobs.length > 8 && <button type="button" className="gp-link" onClick={() => setAllShown(v => !v)}>{allShown ? 'Show fewer' : `Show all ${jobs.length} jobs`}</button>}
        </AnimatedCard>
      )}

    </section>
  );
}
