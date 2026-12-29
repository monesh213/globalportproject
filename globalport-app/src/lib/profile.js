export const EMPTY_PROFILE = { role: 'candidate', skills: [], education: [], experience: [], certificates: [], projects: [], resume: null, hasExperience: false };

export function completion(p) {
  const checks = [p.name, p.phone, p.email && p.verifiedEmail === p.email, p.resume, p.skills.length, p.education.length, p.projects.length, p.certificates.length];
  if (p.hasExperience) checks.push(p.experience.length);
  if (p.role === 'recruiter') checks.push(p.company, p.hrId);
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
