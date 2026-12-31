export const STATUS = { applied: ['Applied', 'blue'], shortlisted: ['Shortlisted', 'amber'], interview: ['Interview', 'purple'], offer: ['Offer', 'green'], rejected: ['Not selected', 'red'] };
export const candidateCode = id => `GP-${String(id).slice(-6).toUpperCase()}`;
export const VERIFY_BADGE = { NONE: ['Not submitted', 'slate'], PENDING: ['Waiting for admin', 'amber'], APPROVED: ['Approved', 'green'], REJECTED: ['Rejected', 'red'], MORE_INFO: ['More details needed', 'amber'] };
