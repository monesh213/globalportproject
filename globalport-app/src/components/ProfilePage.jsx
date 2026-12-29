import { useEffect, useState } from 'react';
import { AnimatedCard, Badge, ProgressBar } from './shared.jsx';
import { saveFile, loadFile, deleteFile } from '../lib/fileStore.js';
import { readResume } from '../lib/resumeText.js';
import { completion } from '../lib/profile.js';

function Text({ label, value, onChange, area, ...rest }) {
  const Tag = area ? 'textarea' : 'input';
  return (
    <label className="gp-label">{label}
      <Tag className="input-field" value={value || ''} onChange={e => onChange(e.target.value)} {...rest} />
    </label>
  );
}

/* Email verification. Demo only: a real app must create and send the code on a server. */
function EmailField({ profile, update, pushToast }) {
  const [sent, setSent] = useState(null);
  const [entry, setEntry] = useState('');
  const [error, setError] = useState('');
  const email = profile.email || '';
  const verified = email && profile.verifiedEmail === email;

  const send = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    setSent({ code, email, expires: Date.now() + 10 * 60 * 1000, tries: 0 });
    setEntry(''); setError('');
  };
  const verify = () => {
    if (sent.email !== email || Date.now() > sent.expires || sent.tries >= 5) { setSent(null); return setError('This code expired. Send a new one.'); }
    if (entry !== sent.code) { setSent({ ...sent, tries: sent.tries + 1 }); return setError('That code is not correct.'); }
    update({ verifiedEmail: email });
    setSent(null); setError('');
    pushToast('✅', 'Email verified', email);
  };

  return (
    <div>
      <Text label="Email" type="email" value={email} onChange={v => { update({ email: v }); setSent(null); setError(''); }} />
      <div style={{ marginTop: 8 }}>
        {verified ? <Badge color="green">✓ Verified</Badge>
          : <button type="button" className="btn-ghost gp-btn" onClick={send}>{sent ? 'Resend OTP' : 'Send OTP'}</button>}
      </div>
      {sent && !verified && (
        <div className="fade-up" style={{ marginTop: 10 }}>
          <p className="gp-muted" role="status">Demo mode, no email is sent. Your OTP is <strong style={{ color: '#818cf8' }}>{sent.code}</strong></p>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <input className="input-field" inputMode="numeric" maxLength={6} aria-label="Enter OTP" placeholder="6-digit OTP" value={entry} onChange={e => setEntry(e.target.value.replace(/\D/g, ''))} onKeyDown={e => e.key === 'Enter' && verify()} />
            <button type="button" className="btn-primary gp-btn" onClick={verify}>Verify</button>
          </div>
        </div>
      )}
      {error && <p className="gp-error" role="alert">{error}</p>}
    </div>
  );
}

function Attachment({ file, accept, label, onPick, image }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let made = '';
    let live = true;
    if (file) loadFile(file.id).then(f => { if (f && live) { made = URL.createObjectURL(f); setUrl(made); } });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [file]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <label className="btn-ghost gp-btn">
        📎 {file ? 'Replace' : label}
        <input className="gp-file" type="file" accept={accept} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onPick(f); }} />
      </label>
      {file && image && url && <img className="gp-thumb" src={url} alt={file.name} />}
      {file && (url ? <a href={url} download={file.name} style={{ color: '#818cf8', fontSize: 13 }}>{file.name}</a> : <span className="gp-muted">{file.name}</span>)}
    </div>
  );
}

/* A repeatable section: education, experience, certificates, projects. */
function Section({ title, addLabel, items, onChange, emptyText, extra, hidden, delay, children }) {
  const patch = (id, part) => onChange(list => list.map(x => (x.id === id ? { ...x, ...part } : x)));
  const remove = (item) => { if (item.file) deleteFile(item.file.id); onChange(list => list.filter(x => x.id !== item.id)); };
  return (
    <AnimatedCard className="gp-tilt" delay={delay}>
      <div className="gp-head">
        <h3>{title}</h3>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          {extra}
          {!hidden && <button type="button" className="btn-primary gp-btn" onClick={() => onChange(list => [...list, { id: Date.now() }])}>+ {addLabel}</button>}
        </div>
      </div>
      {!hidden && items.map(item => (
        <div key={item.id} className="gp-item fade-up">
          {children(item, part => patch(item.id, part))}
          <button type="button" className="btn-ghost gp-btn gp-remove" onClick={() => remove(item)}>Remove</button>
        </div>
      ))}
      {!hidden && !items.length && <p className="gp-muted">{emptyText}</p>}
    </AnimatedCard>
  );
}

function Skills({ skills, onChange }) {
  const [text, setText] = useState('');
  const add = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (value && !skills.some(s => s.toLowerCase() === value.toLowerCase())) onChange([...skills, value]);
    setText('');
  };
  return (
    <AnimatedCard className="gp-tilt" delay={160}>
      <div className="gp-head"><h3>🛠 Skills</h3></div>
      <form onSubmit={add} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <input className="input-field" value={text} onChange={e => setText(e.target.value)} placeholder="Type a skill and press Enter" aria-label="Add a skill" />
        <button className="btn-primary gp-btn" type="submit">Add</button>
      </form>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {skills.map(s => <button type="button" className="gp-chip" key={s} aria-label={`Remove ${s}`} onClick={() => onChange(skills.filter(x => x !== s))}>{s} ✕</button>)}
      </div>
    </AnimatedCard>
  );
}

export function ProfilePage({ profile, setProfile, pushToast, goToScore }) {
  const [reading, setReading] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');
  const recruiter = profile.role === 'recruiter';
  const update = part => setProfile(p => ({ ...p, ...part }));
  const list = key => next => setProfile(p => ({ ...p, [key]: typeof next === 'function' ? next(p[key]) : next }));

  const attach = async (key, id, file) => {
    if (file.size > 5 * 1024 * 1024) return pushToast('⚠️', 'File too large', 'The limit is 5 MB');
    const old = profile[key].find(x => x.id === id)?.file;
    const meta = await saveFile(file);
    if (old) deleteFile(old.id);
    list(key)(items => items.map(x => (x.id === id ? { ...x, file: meta } : x)));
  };

  const takeResume = async (file) => {
    if (!file) return;
    setError(''); setReading(true);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('The limit is 5 MB');
      const text = (await readResume(file)).trim();
      if (text.length < 50) throw new Error('No readable text. Scanned PDFs are not supported');
      update({ resume: { name: file.name, text } });
      pushToast('📄', 'Resume uploaded', file.name);
    } catch (e) {
      setError(`Could not read ${file.name}. ${e.message}. Use PDF, DOCX or TXT.`);
    } finally { setReading(false); }
  };

  return (
    <section style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
      <div className="gp-head" style={{ marginBottom: 8 }}>
        <h2 className="fade-up" style={{ fontSize: 32, fontWeight: 800, margin: 0 }}>👤 {recruiter ? 'Recruiter' : 'Career'} Profile</h2>
        <div className="gp-segment" role="group" aria-label="Profile type">
          {['candidate', 'recruiter'].map(r => (
            <button type="button" key={r} aria-pressed={(profile.role || 'candidate') === r} onClick={() => update({ role: r })}>{r === 'candidate' ? '🎓 Candidate' : '🏢 Recruiter'}</button>
          ))}
        </div>
      </div>
      <p className="gp-muted" style={{ marginBottom: 20 }}>Saved automatically in this browser.</p>

      <div style={{ display: 'grid', gap: 18 }}>
        <AnimatedCard>
          <ProgressBar label="Profile completion" value={completion(profile)} color="#6366f1" />
        </AnimatedCard>

        <AnimatedCard className="gp-tilt" delay={60}>
          <div className="gp-head"><h3>🪪 Personal information</h3></div>
          <div className="gp-grid">
            <Text label="Full name" value={profile.name} onChange={v => update({ name: v })} autoComplete="name" />
            <Text label="Phone number" type="tel" value={profile.phone} onChange={v => update({ phone: v.replace(/[^\d+ -]/g, '') })} autoComplete="tel" />
            <EmailField profile={profile} update={update} pushToast={pushToast} />
            <Text label="Location" value={profile.location} onChange={v => update({ location: v })} />
          </div>
        </AnimatedCard>

        {recruiter && (
          <AnimatedCard className="gp-tilt" delay={90}>
            <div className="gp-head">
              <h3>🛡 Recruiter verification</h3>
              <Badge color={profile.verification === 'pending' ? 'amber' : 'slate'}>{profile.verification === 'pending' ? 'Pending verification' : 'Not verified'}</Badge>
            </div>
            <div className="gp-grid">
              <Text label="Company name" value={profile.company} onChange={v => update({ company: v, verification: '' })} />
              <Text label="HR ID" value={profile.hrId} onChange={v => update({ hrId: v, verification: '' })} />
              <Text label="Designation" value={profile.designation} onChange={v => update({ designation: v })} />
              <Text label="Company website" type="url" value={profile.website} onChange={v => update({ website: v })} placeholder="https://" />
            </div>
            <button type="button" className="btn-primary gp-btn" style={{ marginTop: 16 }}
              disabled={!(profile.company && profile.hrId && profile.email && profile.verifiedEmail === profile.email) || profile.verification === 'pending'}
              onClick={() => { update({ verification: 'pending' }); pushToast('🛡', 'Submitted', 'Your HR ID is waiting for review'); }}>
              Submit for verification
            </button>
            <p className="gp-muted" style={{ marginTop: 8 }}>Needs a company name, HR ID and verified email.</p>
          </AnimatedCard>
        )}

        <AnimatedCard className="gp-tilt" delay={120}>
          <div className="gp-head"><h3>📄 Resume</h3></div>
          <label className={`gp-drop${over ? ' over' : ''}`}
            onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); takeResume(e.dataTransfer.files?.[0]); }}>
            <div style={{ fontSize: 34 }}>📄</div>
            <div style={{ fontWeight: 700, margin: '6px 0' }}>{reading ? 'Reading your resume…' : profile.resume ? profile.resume.name : 'Upload your CV or resume'}</div>
            <div className="gp-muted">PDF, DOCX or TXT. Drag and drop, or click to browse.</div>
            <input className="gp-file" type="file" accept=".pdf,.docx,.txt" onChange={e => { takeResume(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {error && <p className="gp-error" role="alert">{error}</p>}
          {profile.resume && <button type="button" className="btn-primary gp-btn" style={{ marginTop: 14 }} onClick={goToScore}>Check ATS score →</button>}
        </AnimatedCard>

        <Skills skills={profile.skills} onChange={list('skills')} />

        <Section title="🎓 Education" addLabel="Add education" items={profile.education} onChange={list('education')} emptyText="Add your degree or school." delay={200}>
          {(x, set) => (
            <div className="gp-grid">
              <Text label="Degree or course" value={x.degree} onChange={v => set({ degree: v })} />
              <Text label="College or school" value={x.school} onChange={v => set({ school: v })} />
              <Text label="Year of passing" value={x.year} inputMode="numeric" maxLength={4} onChange={v => set({ year: v.replace(/\D/g, '') })} />
              <Text label="CGPA (out of 10)" type="number" min="0" max="10" step="0.01" value={x.cgpa} onChange={v => set({ cgpa: v === '' ? '' : String(Math.min(10, Math.max(0, Number(v)))) })} />
            </div>
          )}
        </Section>

        <Section title="💼 Experience" addLabel="Add experience" items={profile.experience} onChange={list('experience')} emptyText="Add your internships or jobs." delay={240} hidden={!profile.hasExperience}
          extra={<button type="button" role="switch" className="gp-toggle" aria-checked={Boolean(profile.hasExperience)} onClick={() => update({ hasExperience: !profile.hasExperience })}><i /> I have experience</button>}>
          {(x, set) => (
            <>
              <div className="gp-grid">
                <Text label="Role" value={x.title} onChange={v => set({ title: v })} />
                <Text label="Company" value={x.company} onChange={v => set({ company: v })} />
                <Text label="Duration" value={x.duration} onChange={v => set({ duration: v })} placeholder="Jun 2025 to Aug 2025" />
              </div>
              <Text label="Short description of your work" area maxLength={400} value={x.about} onChange={v => set({ about: v })} />
            </>
          )}
        </Section>

        <Section title="🚀 Projects" addLabel="Add project" items={profile.projects} onChange={list('projects')} emptyText="Add the projects you have built." delay={280}>
          {(x, set) => (
            <>
              <Text label="Project title" value={x.title} onChange={v => set({ title: v })} />
              <Text label="Short description" area maxLength={400} value={x.about} onChange={v => set({ about: v })} />
              <Attachment file={x.file} label="Attach project document" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt" onPick={f => attach('projects', x.id, f)} />
            </>
          )}
        </Section>

        <Section title="🏅 Certificates" addLabel="Add certificate" items={profile.certificates} onChange={list('certificates')} emptyText="Add your certificates and a photo of each." delay={320}>
          {(x, set) => (
            <>
              <div className="gp-grid">
                <Text label="Certificate name" value={x.title} onChange={v => set({ title: v })} />
                <Text label="Issued by" value={x.issuer} onChange={v => set({ issuer: v })} />
                <Text label="Year" value={x.year} inputMode="numeric" maxLength={4} onChange={v => set({ year: v.replace(/\D/g, '') })} />
              </div>
              <Attachment file={x.file} image label="Attach certificate photo" accept="image/*" onPick={f => attach('certificates', x.id, f)} />
            </>
          )}
        </Section>
      </div>
    </section>
  );
}
