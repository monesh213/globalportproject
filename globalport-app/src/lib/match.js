import { analyzeResume } from './ats.js';

/* How well a candidate fits a job: required skills (70%) and description keywords (30%). */
export function matchCandidate(profile, job) {
  const skills = (profile?.skills || []).join(' ');
  const text = `${profile?.resume?.text || ''} ${skills}`.toLowerCase().replace(/\s+/g, ' ');
  const has = s => new RegExp(`(?<![a-z0-9+#])${s.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9+#])`).test(text);
  const required = job.tags || [];
  const matched = required.filter(has);
  const missing = required.filter(s => !has(s));
  const words = analyzeResume(text, `${job.desc} ${(job.roles || []).join(' ')}`).score;
  const score = required.length ? Math.round(70 * (matched.length / required.length) + 0.3 * words) : words;
  return { score, matched, missing };
}
