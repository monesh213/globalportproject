/* Browser-only stand-in for the Spring Boot API, so the site works without a server.
   Data stays in this browser. It is NOT secure: real role checks happen on the server. */
import * as files from './fileStore.js';
import { reviewRecruiter } from './verify.js';
import { matchCandidate } from './match.js';
import { ALL_PLANS } from './plans.js';
import { SEED_HR, SEED_JOBS } from './seed.js';

const DB = 'gp_db';
const SESSION = 'gp_session';
const empty = () => ({ users: [], jobs: [], applications: [], payments: [], audit: [], announcement: '' });
let memory = null;
const read = () => { try { return JSON.parse(localStorage.getItem(DB)) || empty(); } catch { return memory || empty(); } };
const write = db => { memory = db; try { localStorage.setItem(DB, JSON.stringify(db)); } catch { /* memory only */ } };
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

async function hash(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256));
}

const view = u => u && Object.fromEntries(Object.entries(u).filter(([k]) => k !== 'hash' && k !== 'salt'));
let sessionId = null;
const current = db => {
  let id = sessionId;
  try { id = sessionStorage.getItem(SESSION) || id; } catch { /* memory */ }
  return db.users.find(u => u.id === id && !u.suspended);
};
const setSession = id => { sessionId = id; try { if (id) sessionStorage.setItem(SESSION, id); else sessionStorage.removeItem(SESSION); } catch { /* memory */ } };

function need(db, role) {
  const u = current(db);
  if (!u || (role && u.role !== role)) throw new Error('You are not allowed to do this.');
  return u;
}
const log = (db, text) => db.audit.unshift({ id: uid(), at: Date.now(), text });
const allJobs = db => [...db.jobs, ...SEED_JOBS.filter(j => !db.removed?.includes(j.id))];
export const AUTO_SHORTLIST = 60;

/* Adds the sample HR accounts once. */
let seeding = null;
async function seed() {
  const made = [];
  for (const h of SEED_HR) {
    if (read().users.some(u => u.id === h.id || u.email === h.email)) continue;
    const salt = `seed-${h.id}`;
    made.push({ id: h.id, name: h.name, email: h.email, role: 'recruiter', salt, hash: await hash(h.password, salt), createdAt: Date.now(), suspended: false,
      profile: { role: 'recruiter', name: h.name, email: h.email },
      verification: { status: 'APPROVED', company: h.company, hrId: `${h.id.toUpperCase()}-HR`, designation: 'HR Manager', website: `https://${h.email.split('@')[1]}`, submittedAt: Date.now() },
      sub: { plan: 'R_ANNUAL', until: Date.now() + 365 * 864e5 } });
  }
  if (!made.length) return;
  const db = read();
  db.users.push(...made.filter(m => !db.users.some(u => u.id === m.id || u.email === m.email)));
  write(db);
}
const ready = () => (seeding ||= seed().finally(() => { seeding = null; }));
const subscribed = u => u.sub && u.sub.until > Date.now() && u.sub.plan.startsWith('R_');

async function createUser(db, { name, email, password, role, profile }) {
  const mail = email.trim().toLowerCase();
  if (!name.trim()) throw new Error('Enter your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw new Error('Enter a valid email address.');
  if (password.length < 8) throw new Error('The password needs at least 8 characters.');
  if (db.users.some(u => u.email === mail)) throw new Error('An account with this email already exists.');
  const salt = uid() + uid();
  const user = { id: uid(), name: name.trim(), email: mail, role, salt, hash: await hash(password, salt), createdAt: Date.now(), suspended: false, profile: { ...profile, role, name: name.trim(), email: mail }, verification: { status: 'NONE' }, sub: null };
  db.users.push(user);
  return user;
}

export const demoApi = {
  demo: true,
  saveFile: files.saveFile,
  loadFile: files.loadFile,
  deleteFile: files.deleteFile,

  async hasOwner() { return read().users.some(u => u.role === 'admin'); },
  async me() { return view(current(read())) || null; },
  async register(data) {
    await ready();
    const db = read();
    if (!['candidate', 'recruiter'].includes(data.role)) throw new Error('Choose candidate or recruiter.');
    const u = await createUser(db, data);
    log(db, `New ${u.role}: ${u.email}`);
    write(db); setSession(u.id);
    return view(u);
  },
  async setupOwner(data) {
    const db = read();
    if (db.users.some(u => u.role === 'admin')) throw new Error('The owner account already exists.');
    const u = await createUser(db, { ...data, role: 'admin' });
    write(db); setSession(u.id);
    return view(u);
  },
  async login(email, password) {
    await ready();
    const db = read();
    const u = db.users.find(x => x.email === email.trim().toLowerCase());
    if (!u || (await hash(password, u.salt)) !== u.hash) throw new Error('Wrong email or password.');
    if (u.suspended) throw new Error('This account is suspended.');
    setSession(u.id);
    return view(u);
  },
  async logout() { setSession(null); },
  async saveProfile(profile) {
    const db = read();
    const u = current(db);
    if (!u) return;
    u.profile = profile;
    if (profile.name?.trim()) u.name = profile.name.trim();
    write(db);
  },

  async submitVerification(details) {
    const db = read();
    const u = need(db, 'recruiter');
    if (!details.company?.trim() || !details.hrId?.trim()) throw new Error('Company name and HR ID are required.');
    u.verification = { ...details, status: 'PENDING', note: '', submittedAt: Date.now() };
    log(db, `${u.email} asked for verification (${details.company})`);
    write(db);
    return view(u);
  },

  async publicInfo() {
    await ready();
    const db = read();
    const closed = new Set(db.users.filter(u => u.suspended).map(u => u.id));
    return { jobs: allJobs(db).filter(j => !closed.has(j.recruiterId)), announcement: db.announcement };
  },
  async postJob(job) {
    const db = read();
    const u = need(db, 'recruiter');
    if (u.verification.status !== 'APPROVED') throw new Error('The admin has not approved your account yet.');
    if (!subscribed(u)) throw new Error('A recruiter plan is needed to post jobs.');
    const saved = { ...job, id: `p${uid()}`, recruiterId: u.id, company: u.verification.company, createdAt: Date.now() };
    db.jobs.unshift(saved);
    log(db, `${u.email} posted "${saved.title}"`);
    write(db);
    return saved;
  },
  async removeJob(id) {
    const db = read();
    const u = need(db);
    const job = allJobs(db).find(j => j.id === id);
    if (!job || (u.role !== 'admin' && job.recruiterId !== u.id)) throw new Error('You are not allowed to do this.');
    db.jobs = db.jobs.filter(j => j.id !== id);
    if (SEED_JOBS.some(j => j.id === id)) db.removed = [...(db.removed || []), id];
    db.applications = db.applications.filter(a => a.jobId !== id);
    log(db, `${u.email} removed "${job.title}"`);
    write(db);
  },

  async apply(jobId) {
    const db = read();
    const u = need(db, 'candidate');
    if (!db.applications.some(a => a.jobId === jobId && a.candidateId === u.id)) {
      const job = allJobs(db).find(j => j.id === jobId);
      if (!job) throw new Error('This job is closed.');
      const { score } = matchCandidate(u.profile, job);
      const auto = Boolean(u.profile?.resume) && score >= AUTO_SHORTLIST;
      db.applications.push({ id: uid(), jobId, candidateId: u.id, status: auto ? 'shortlisted' : 'applied', auto, at: Date.now() });
      write(db);
    }
  },
  async withdraw(jobId) {
    const db = read();
    const u = need(db, 'candidate');
    db.applications = db.applications.filter(a => !(a.jobId === jobId && a.candidateId === u.id));
    write(db);
  },
  async myApplications() {
    const db = read();
    const u = need(db, 'candidate');
    return db.applications.filter(a => a.candidateId === u.id);
  },

  async recruiterData() {
    const db = read();
    const u = need(db, 'recruiter');
    const jobs = allJobs(db).filter(j => j.recruiterId === u.id);
    const applicants = db.applications.flatMap(a => {
      const job = jobs.find(j => j.id === a.jobId);
      const c = db.users.find(x => x.id === a.candidateId && !x.suspended);
      return job && c ? [{ ...a, candidate: { id: c.id, name: c.name, email: c.email, profile: c.profile }, ...matchCandidate(c.profile, job) }] : [];
    });
    return { jobs, applicants: applicants.sort((a, b) => b.score - a.score) };
  },
  async setStatus(applicationId, status, interview) {
    const db = read();
    const u = need(db, 'recruiter');
    const a = db.applications.find(x => x.id === applicationId);
    if (!a || !allJobs(db).some(j => j.id === a.jobId && j.recruiterId === u.id)) throw new Error('You are not allowed to do this.');
    if (u.verification.status !== 'APPROVED') throw new Error('Your account is not approved.');
    if (interview) {
      if (!interview.date || !interview.time) throw new Error('Choose the interview date and time.');
      a.interview = interview;
    }
    a.status = status;
    write(db);
  },

  async checkout(planId) {
    const db = read();
    const u = need(db);
    const plan = ALL_PLANS.find(p => p.id === planId && p.price);
    if (!plan || (u.role === 'recruiter') !== planId.startsWith('R_') || u.role === 'admin') throw new Error('This plan is not available for your account.');
    const until = new Date(); until.setMonth(until.getMonth() + plan.months);
    u.sub = { plan: planId, until: until.getTime() };
    db.payments.unshift({ id: `TEST-${uid().toUpperCase()}`, userId: u.id, plan: plan.name, amount: plan.price, at: Date.now() });
    write(db);
    return view(u);
  },
  async myPayments() {
    const db = read();
    const u = need(db);
    return db.payments.filter(p => p.userId === u.id);
  },

  async adminData() {
    const db = read();
    need(db, 'admin');
    const users = db.users.filter(u => u.role !== 'admin').map(view);
    return {
      users, jobs: allJobs(db), applications: db.applications, audit: db.audit.slice(0, 100), announcement: db.announcement,
      payments: db.payments,
      reviews: Object.fromEntries(users.filter(u => u.role === 'recruiter').map(u => [u.id, reviewRecruiter(u, users)])),
    };
  },
  async aiReview() { return null; },
  async decide(userId, status, note = '') {
    const db = read();
    need(db, 'admin');
    const u = db.users.find(x => x.id === userId && x.role === 'recruiter');
    if (!u || !['APPROVED', 'REJECTED', 'MORE_INFO'].includes(status)) throw new Error('Invalid request.');
    u.verification = { ...u.verification, status, note };
    log(db, `${status.replace('_', ' ')}: ${u.email}`);
    write(db);
  },
  async suspend(userId, suspended) {
    const db = read();
    need(db, 'admin');
    const u = db.users.find(x => x.id === userId && x.role !== 'admin');
    if (!u) throw new Error('Invalid request.');
    u.suspended = suspended;
    log(db, `${suspended ? 'Suspended' : 'Restored'}: ${u.email}`);
    write(db);
  },
  async announce(text) {
    const db = read();
    need(db, 'admin');
    db.announcement = text.trim();
    log(db, text.trim() ? 'Announcement published' : 'Announcement cleared');
    write(db);
  },

  /* Demo only: fills an empty dashboard with clearly marked sample accounts. */
  async loadSamples() {
    const db = read();
    need(db, 'admin');
    if (db.users.some(u => u.email.endsWith('@sample.example'))) return;
    const make = async (name, email, role, profile) => createUser(db, { name, email, role, password: 'sample123', profile: { skills: [], education: [], experience: [], certificates: [], projects: [], resume: null, ...profile } });
    const good = await make('Priya Sample', 'priya@novatech.sample.example', 'recruiter', {});
    good.verification = { status: 'APPROVED', company: 'NovaTech Sample', hrId: 'NT-HR-104', designation: 'HR Manager', website: 'https://novatech.sample.example', submittedAt: Date.now() };
    good.sub = { plan: 'R_MONTHLY', until: Date.now() + 30 * 864e5 };
    const wait = await make('Arjun Sample', 'arjun@orbit.sample.example', 'recruiter', {});
    wait.verification = { status: 'PENDING', company: 'Orbit Sample', hrId: 'ORB-221', designation: 'Talent Acquisition Lead', website: 'orbit.sample.example', submittedAt: Date.now() };
    const weak = await make('Kiran Sample', 'kiran.hr@sample.example', 'recruiter', {});
    weak.verification = { status: 'PENDING', company: 'BlueHire Sample', hrId: 'BH', designation: 'Consultant', website: '', submittedAt: Date.now() };
    const job = { id: `p${uid()}`, recruiterId: good.id, company: 'NovaTech Sample', title: 'Java Full Stack Developer', state: 'Chennai', country: 'India', sector: 'IT', type: 'Full-time', visa: false, salary: '₹6 to 9 LPA', exp: '0 to 2 years', desc: 'Build REST APIs with Spring Boot and interfaces with React.', roles: ['Build Spring Boot services', 'Write React components', 'Test and review code'], tags: ['Java', 'Spring Boot', 'React', 'PostgreSQL'], companyAbout: 'Sample company for the demo.', createdAt: Date.now() };
    db.jobs.unshift(job);
    const people = [['Asha Sample', ['Java', 'Spring Boot', 'React', 'PostgreSQL'], 'Java developer. Built REST APIs with Spring Boot and React interfaces.'], ['Vikram Sample', ['Java', 'MySQL'], 'Java and MySQL student project experience.'], ['Meena Sample', ['Figma', 'CSS'], 'UI designer who works in Figma and CSS.']];
    for (const [name, skills, text] of people) {
      const meta = await files.saveFile(new File([`${name}\n\n${text}\n\nSkills: ${skills.join(', ')}`], `${name.split(' ')[0]}_resume.txt`, { type: 'text/plain' }));
      const c = await make(name, `${name.split(' ')[0].toLowerCase()}@sample.example`, 'candidate', { skills, resume: { name: meta.name, text, file: meta }, education: [{ id: 1, degree: 'B.E.', field: 'Computer Science and Engineering', school: 'Sample College', year: '2026', cgpa: '8.6' }] });
      db.applications.push({ id: uid(), jobId: job.id, candidateId: c.id, status: 'applied', at: Date.now() });
    }
    log(db, 'Sample data loaded');
    write(db);
  },
};
