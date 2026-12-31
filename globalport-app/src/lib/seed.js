/* Demo data only: 6 made-up companies with one HR account each, and 400 IT jobs (200 India, 200 abroad).
   The logins are public sample accounts. Never create them on a real server. */
export const SEED_HR = [
  { id: 'hr1', name: 'Divya Raman', email: 'hr@kaveritech.example', password: 'Kaveri@2026', company: 'Kaveri Technologies', region: 'in', about: 'builds banking and payment software' },
  { id: 'hr2', name: 'Rahul Menon', email: 'hr@nilgiricloud.example', password: 'Nilgiri@2026', company: 'Nilgiri Cloud Labs', region: 'in', about: 'runs cloud and DevOps projects for product teams' },
  { id: 'hr3', name: 'Sneha Iyer', email: 'hr@indusdata.example', password: 'Indus@2026', company: 'Indus DataWorks', region: 'in', about: 'works on data platforms and machine learning products' },
  { id: 'hr4', name: 'Lena Fischer', email: 'hr@rhinedigital.example', password: 'Rhine@2026', company: 'Rhine Digital', region: 'out', about: 'builds software for European manufacturers' },
  { id: 'hr5', name: 'Noah Tremblay', email: 'hr@maplestack.example', password: 'Maple@2026', company: 'Maple Stack', region: 'out', about: 'makes web products for North American businesses' },
  { id: 'hr6', name: 'Mei Tan', email: 'hr@harbourbyte.example', password: 'Harbour@2026', company: 'Harbour Byte', region: 'out', about: 'builds logistics and fintech platforms in Asia Pacific' },
];

// title | skills | main work
const ROLES = [
  ['Java Developer', 'Java,Spring Boot,PostgreSQL,REST API', 'backend services'],
  ['React Developer', 'React,JavaScript,HTML,CSS', 'web interfaces'],
  ['Full Stack Developer', 'Java,Spring Boot,React,SQL', 'end-to-end web features'],
  ['Python Developer', 'Python,Django,SQL,Git', 'Python services'],
  ['Node.js Developer', 'Node.js,JavaScript,MongoDB,REST API', 'APIs and integrations'],
  ['Frontend Developer', 'JavaScript,TypeScript,React,CSS', 'responsive screens'],
  ['Backend Developer', 'Java,Hibernate,MySQL,Microservices', 'server-side systems'],
  ['DevOps Engineer', 'Docker,Kubernetes,Linux,CI/CD', 'build and release pipelines'],
  ['Cloud Engineer', 'AWS,Terraform,Linux,Docker', 'cloud infrastructure'],
  ['Data Analyst', 'SQL,Excel,Power BI,Python', 'reports and dashboards'],
  ['Data Engineer', 'Python,SQL,Spark,AWS', 'data pipelines'],
  ['Machine Learning Engineer', 'Python,Machine Learning,TensorFlow,SQL', 'machine learning models'],
  ['QA Engineer', 'Testing,Selenium,Java,SQL', 'test plans and automated checks'],
  ['Android Developer', 'Android,Kotlin,Java,REST API', 'Android apps'],
  ['iOS Developer', 'iOS,Swift,REST API,Git', 'iOS apps'],
  ['Flutter Developer', 'Flutter,Dart,Firebase,REST API', 'cross-platform mobile apps'],
  ['UI/UX Designer', 'Figma,Wireframing,Prototyping,CSS', 'user flows and screens'],
  ['Cybersecurity Analyst', 'Network Security,Linux,SIEM,Python', 'security monitoring'],
  ['Database Administrator', 'PostgreSQL,MySQL,SQL,Linux', 'database health and backups'],
  ['System Administrator', 'Linux,Windows Server,Networking,Shell Scripting', 'servers and access'],
  ['Network Engineer', 'Networking,CCNA,Firewalls,Linux', 'office and data centre networks'],
  ['Site Reliability Engineer', 'Linux,Kubernetes,Monitoring,Python', 'service uptime'],
  ['Business Analyst', 'SQL,Excel,Agile,Communication', 'requirements and process notes'],
  ['.NET Developer', 'C#,.NET,SQL Server,REST API', 'business applications'],
  ['Technical Support Engineer', 'Linux,SQL,Networking,Communication', 'customer issue resolution'],
];
const LEVELS = [['', '1 to 3', 1], ['Junior ', '0 to 2', 0], ['Senior ', '5 to 8', 3], ['', '2 to 4', 2]];
const IN_CITIES = ['Chennai', 'Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Coimbatore', 'Noida', 'Gurugram', 'Kochi', 'Kolkata'];
const IN_PAY = ['₹3.5–6 LPA', '₹5–9 LPA', '₹9–15 LPA', '₹18–28 LPA'];
const OUT = {
  hr4: [['Berlin', 'Germany', '€', [42, 50, 62, 75]], ['Munich', 'Germany', '€', [45, 54, 66, 80]], ['Amsterdam', 'Netherlands', '€', [40, 50, 62, 76]]],
  hr5: [['Toronto', 'Canada', 'CAD ', [58, 70, 88, 115]], ['Vancouver', 'Canada', 'CAD ', [60, 72, 90, 118]], ['Austin', 'USA', 'USD ', [70, 85, 110, 140]]],
  hr6: [['Singapore', 'Singapore', 'SGD ', [48, 60, 78, 110]], ['Sydney', 'Australia', 'AUD ', [65, 80, 100, 135]], ['Melbourne', 'Australia', 'AUD ', [62, 76, 96, 128]]],
};
const START = Date.UTC(2026, 11, 31);

function job(region, i) {
  const [title, skills, work] = ROLES[i % ROLES.length];
  const [prefix, exp, level] = LEVELS[Math.floor(i / ROLES.length) % LEVELS.length];
  const half = Math.floor(i / (ROLES.length * LEVELS.length)); // second round of the same role and level
  const hr = SEED_HR.filter(h => h.region === region)[i % 3];
  const tags = skills.split(',');
  let city, country = 'India', salary = IN_PAY[level];
  if (region === 'in') city = IN_CITIES[(i + half * 5 + Math.floor(i / 25)) % IN_CITIES.length];
  else {
    const [c, land, money, pay] = OUT[hr.id][(Math.floor(i / 3) + half) % 3];
    city = c; country = land; salary = `${money}${pay[level]},000–${pay[level] + 12},000`;
  }
  return {
    id: `s-${region}-${i + 1}`, recruiterId: hr.id, company: hr.company,
    companyAbout: `${hr.company} ${hr.about}. It is a made-up company used for this demo.`,
    title: `${prefix}${title}`, state: city, country, sector: 'IT', type: 'Full-time', mode: ['On-site', 'Hybrid', 'Remote'][i % 3],
    salary, visa: region === 'out' && i % 4 !== 3, exp: `${exp} years`, openings: String(1 + (i % 4)), tags,
    roles: [`Own ${work} from design to release`, `Use ${tags[0]} and ${tags[1]} in day-to-day work`, 'Review work with the team and fix defects', 'Write short, clear documentation'],
    desc: `${hr.company} is looking for a ${prefix}${title} in ${city} to work on ${work}. You will join a small team, ship in short cycles and work with ${tags.join(', ')}. ${level === 0 ? 'Freshers with good projects are welcome.' : `We expect ${exp} years of relevant experience.`}`,
    createdAt: START - (i % 30) * 864e5,
  };
}

// India and abroad alternate, so the first page shows both.
export const SEED_JOBS = Array.from({ length: 200 }, (_, i) => [job('in', i), job('out', i)]).flat();
