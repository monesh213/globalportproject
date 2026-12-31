/* Prices shown in the UI. The server keeps its own copy and never trusts an amount sent by the browser. */
export const CANDIDATE_PLANS = [
  { id: 'FREE', name: 'Free Plan', label: 'Free', price: 0, period: 'forever', color: '#4ade80', emoji: '🟢', features: ['Search and apply for jobs', 'Application tracker', 'Resume ATS score'] },
  { id: 'MONTHLY', name: 'Monthly Plan', label: 'Monthly', price: 499, period: 'month', months: 1, color: '#6366f1', emoji: '🔵', features: ['Everything in Free', 'AI job matching', 'Add-ons unlocked', 'Priority application'] },
  { id: 'ANNUAL', name: 'Annual Plan', label: 'Annual', price: 3999, period: 'year', months: 12, color: '#a78bfa', emoji: '🟣', featured: true, features: ['Everything in Monthly', 'Save ₹1,989 a year', 'One payment for 12 months'] },
];
export const RECRUITER_PLANS = [
  { id: 'R_MONTHLY', name: 'Recruiter Plan', label: 'Recruiter Monthly', price: 999, period: 'month', months: 1, color: '#6366f1', emoji: '🏢', features: ['Post jobs after approval', 'Candidate match ranking', 'View resumes and shortlist'] },
  { id: 'R_ANNUAL', name: 'Recruiter Annual Plan', label: 'Recruiter Annual', price: 8999, period: 'year', months: 12, color: '#a78bfa', emoji: '🏙', featured: true, features: ['Everything in Monthly', 'Save ₹2,989 a year'] },
];
export const ALL_PLANS = [...CANDIDATE_PLANS, ...RECRUITER_PLANS];
export const activePlan = sub => (sub && sub.until > Date.now() && ALL_PLANS.find(p => p.id === sub.plan)) || CANDIDATE_PLANS[0];
export const rupees = n => `₹${n.toLocaleString('en-IN')}`;
