/* Keyword match between a job description and a resume. Rule-based, not AI. */
const SKILLS = `java|javascript,js|typescript|python|c++|c#|.net|go,golang|php|ruby|kotlin|swift|sql|mysql|postgresql,postgres|mongodb|redis|
react,react.js,reactjs|angular|vue,vue.js|node,node.js,nodejs|express,express.js|next.js,nextjs|spring|spring boot|django|flask|
html,html5|css,css3|tailwind,tailwind css|bootstrap|redux|graphql|rest,rest api,rest apis,restful|microservices|
aws|azure|gcp,google cloud|docker|kubernetes|jenkins|ci/cd|git|github|linux|terraform|devops|agile|scrum|jira|
machine learning|deep learning|data analysis|data science|nlp|tensorflow|pytorch|pandas|power bi|tableau|excel|
testing|unit testing|selenium|api|oop|data structures|algorithms|system design|cybersecurity|networking|figma|ui/ux|
communication|leadership|teamwork|problem solving,problem-solving|project management|stakeholder management|time management|
accounting|auditing|financial analysis|budgeting|taxation|risk management|sales|marketing|seo|content writing|social media|crm|
patient care|nursing|clinical research|pharmacology|bls|acls|icu|autocad|solidworks|matlab|six sigma|supply chain|logistics|
recruitment|payroll|customer service|teaching`.split('|').map(s => s.trim().split(','));

const STOP = new Set(`the a an and or of to in for with on at by from as is are be will you your our we they this that these those
have has had not but can may must should would about into over per etc such using use used work working role job team years year
experience experienced required requirements preferred skills skill ability knowledge strong good excellent looking candidate
candidates responsibilities qualification qualifications including include plus within across all any other more who what
join company opportunity position develop developing developer development engineer engineering build building ensure`.split(/\s+/));

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const count = (text, term) => (text.match(new RegExp(`(?<![a-z0-9+#])${escape(term)}(?![a-z0-9+#])`, 'g')) || []).length;
const total = (text, terms) => terms.reduce((n, t) => n + count(text, t), 0);

export function analyzeResume(resumeText, jobText) {
  const resume = resumeText.toLowerCase().replace(/\s+/g, ' ');
  const job = jobText.toLowerCase().replace(/\s+/g, ' ');
  let keys = SKILLS.map(terms => ({ terms, weight: total(job, terms) })).filter(k => k.weight);

  // Job descriptions outside the skill list: fall back to their most frequent words.
  if (keys.length < 5) {
    const freq = {};
    for (const w of job.match(/[a-z][a-z-]{3,}/g) || []) if (!STOP.has(w)) freq[w] = (freq[w] || 0) + 1;
    const known = new Set(keys.flatMap(k => k.terms));
    keys = keys.concat(Object.entries(freq).filter(([w]) => !known.has(w))
      .sort((a, b) => b[1] - a[1]).slice(0, 12 - keys.length).map(([w, n]) => ({ terms: [w], weight: n })));
  }

  const found = keys.filter(k => total(resume, k.terms));
  const missing = keys.filter(k => !total(resume, k.terms));
  const sum = list => list.reduce((n, k) => n + Math.min(k.weight, 3), 0);
  return {
    score: keys.length ? Math.round((sum(found) / sum(keys)) * 100) : 0,
    matched: found.map(k => k.terms[0]),
    missing: missing.map(k => k.terms[0]),
  };
}
