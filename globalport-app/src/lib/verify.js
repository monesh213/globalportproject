/* Recruiter verification checks. Rules only: the admin always makes the decision.
   The Spring backend runs the same checks and can add an AI model's opinion. */
const FREE_MAIL = ['gmail.com', 'yahoo.com', 'yahoo.in', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'proton.me', 'protonmail.com', 'rediffmail.com'];
const HR_WORDS = /\b(hr|human resources?|recruit\w*|talent|people)\b/i;

const host = url => (url || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#:]/)[0];
const squash = s => (s || '').toLowerCase().replace(/\b(pvt|private|ltd|limited|inc|llp|technologies|solutions)\b/g, '').replace(/[^a-z0-9]/g, '');

export function reviewRecruiter(user, others = []) {
  const v = user.verification || {};
  const domain = (user.email.split('@')[1] || '').toLowerCase();
  const site = host(v.website);
  const company = squash(v.company);
  const offer = (v.offerText || '').toLowerCase();

  const workEmail = !FREE_MAIL.includes(domain);
  const domainMatch = Boolean(site) && (domain === site || domain.endsWith(`.${site}`));
  const nameMatch = Boolean(company) && squash(domain.split('.')[0]).includes(company.slice(0, 6));
  const hrId = /^(?=.*\d)[A-Za-z0-9/_-]{3,20}$/.test(v.hrId || '');
  const designation = HR_WORDS.test(v.designation || '');
  const duplicate = others.some(o => o.id !== user.id && o.verification?.hrId?.toLowerCase() === (v.hrId || '').toLowerCase() && squash(o.verification.company) === company);
  const offerOk = Boolean(offer) && squash(offer).includes(company) && HR_WORDS.test(offer);

  const checks = [
    { label: 'Work email, not a free mail service', ok: workEmail },
    { label: 'Email domain matches the company website', ok: domainMatch },
    { label: 'Company name matches the email domain', ok: nameMatch },
    { label: 'HR ID has a valid format', ok: hrId },
    { label: 'Designation is an HR or hiring role', ok: designation },
    { label: 'HR ID is not used by another account', ok: !duplicate },
    { label: 'Company ID card photo uploaded (open it and check it)', ok: Boolean(v.idCard) },
    { label: 'Offer letter shows the company and an HR position', ok: offerOk },
  ];

  const core = workEmail && domainMatch && hrId && designation && !duplicate;
  const documents = Boolean(v.idCard) && offerOk && hrId && !duplicate;
  const recommend = core || documents;
  const ask = [];
  if (!recommend) {
    if (!v.idCard) ask.push('a photo of your company ID card');
    if (!offerOk) ask.push('your offer letter showing your HR position (PDF or DOCX)');
    if (!workEmail || !domainMatch) ask.push('your official company email address and website');
    if (!hrId) ask.push('your correct HR ID');
    if (!designation) ask.push('your exact HR designation');
    if (duplicate) ask.push('proof that this HR ID belongs to you');
  }
  return {
    recommend,
    score: Math.round((checks.filter(c => c.ok).length / checks.length) * 100),
    checks,
    summary: recommend ? 'The details are consistent. Recommended: approve.' : 'Not enough proof yet. Recommended: ask for more details.',
    message: recommend ? '' : `Please send ${ask.join(', ') || 'more proof of your role'}.`,
  };
}
