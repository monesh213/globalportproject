/* Type-ahead lists. Common values only; people can always type their own. */
const list = s => s.split('|');

export const SKILL_OPTIONS = list('Java|JavaScript|TypeScript|Python|C|C++|C#|Go|Kotlin|Swift|PHP|Ruby|Rust|Dart|R|SQL|HTML|CSS|React|Angular|Vue.js|Next.js|Node.js|Express.js|Spring Boot|Hibernate|Django|Flask|FastAPI|.NET|Laravel|Flutter|React Native|Android|iOS|Tailwind CSS|Bootstrap|Redux|GraphQL|REST API|Microservices|MySQL|PostgreSQL|MongoDB|Oracle|Redis|AWS|Azure|Google Cloud|Docker|Kubernetes|Jenkins|CI/CD|Git|GitHub|Linux|Terraform|DevOps|Machine Learning|Deep Learning|NLP|Computer Vision|Data Analysis|Data Science|TensorFlow|PyTorch|Pandas|Power BI|Tableau|Excel|Selenium|JUnit|Manual Testing|Data Structures|Algorithms|System Design|OOP|Cybersecurity|Networking|Figma|UI/UX Design|AutoCAD|SolidWorks|MATLAB|Tally|Accounting|Digital Marketing|SEO|Sales|Recruitment|Communication|Leadership|Teamwork|Problem Solving|Project Management|Patient Care|Nursing|Pharmacology');

export const JOB_OPTIONS = list('Software Engineer|Full Stack Developer|Frontend Developer|Backend Developer|Java Developer|Python Developer|React Developer|Node.js Developer|Mobile App Developer|Android Developer|iOS Developer|DevOps Engineer|Cloud Architect|Data Analyst|Data Scientist|Data Engineer|Machine Learning Engineer|AI Engineer|QA Engineer|Automation Engineer|UI/UX Designer|Product Manager|Project Manager|Business Analyst|Cybersecurity Analyst|Network Engineer|System Administrator|Database Administrator|HR Executive|HR Manager|Recruiter|Accountant|Financial Analyst|Marketing Executive|Sales Executive|Civil Engineer|Mechanical Engineer|Electrical Engineer|Electrician|Plumber|Registered Nurse|Staff Nurse|Pharmacist|Physiotherapist|Teacher|Customer Support Executive');

export const CERT_OPTIONS = list('AWS Certified Cloud Practitioner|AWS Certified Solutions Architect Associate|AWS Certified Developer Associate|Microsoft Azure Fundamentals (AZ-900)|Azure Developer Associate (AZ-204)|Google Associate Cloud Engineer|Google Data Analytics Professional Certificate|Oracle Certified Professional Java SE|Oracle Certified Associate Java|Spring Certified Professional|Certified Kubernetes Administrator|Docker Certified Associate|Cisco CCNA|CompTIA Security+|Certified Ethical Hacker|PCEP Python Programmer|PCAP Python Associate|Meta Front-End Developer|Meta Back-End Developer|MongoDB Associate Developer|Certified ScrumMaster|PMP|CAPM|Six Sigma Green Belt|ISTQB Foundation Level|Tableau Desktop Specialist|Power BI Data Analyst (PL-300)|NPTEL Programming in Java|NPTEL Data Structures and Algorithms|IELTS|TOEFL|GATE Qualified|Goethe-Zertifikat German');

const ENGG = list('Computer Science and Engineering|Information Technology|Artificial Intelligence and Data Science|Artificial Intelligence and Machine Learning|Cyber Security|Electronics and Communication Engineering|Electrical and Electronics Engineering|Electronics and Instrumentation|Mechanical Engineering|Civil Engineering|Chemical Engineering|Aeronautical Engineering|Aerospace Engineering|Automobile Engineering|Biomedical Engineering|Biotechnology|Mechatronics|Robotics and Automation|Production Engineering|Metallurgical Engineering|Mining Engineering|Petroleum Engineering|Textile Technology|Food Technology|Agricultural Engineering|Environmental Engineering|Marine Engineering');
const SCI = list('Computer Science|Information Technology|Mathematics|Statistics|Physics|Chemistry|Biotechnology|Microbiology|Biochemistry|Zoology|Botany|Data Science|Electronics|Visual Communication|Psychology|Environmental Science|Geology|Nutrition and Dietetics');
const ARTS = list('English|Tamil|Hindi|History|Economics|Political Science|Sociology|Psychology|Public Administration|Journalism and Mass Communication|Social Work|Geography|Philosophy');
const COMM = list('General|Accounting and Finance|Computer Applications|Banking and Insurance|Corporate Secretaryship|Taxation');
const MGMT = list('Finance|Marketing|Human Resources|Operations|Information Technology|Business Analytics|International Business|Supply Chain Management|Hospital Management|Entrepreneurship');

export const DEGREES = {
  'SSLC / Class 10': ['State Board', 'CBSE', 'ICSE'],
  'HSC / Class 12': list('Computer Science|Biology and Mathematics|Commerce|Arts|Vocational'),
  'ITI': list('Electrician|Fitter|Welder|Machinist|COPA|Mechanic|Plumber'),
  'Diploma': ENGG, 'B.E.': ENGG, 'B.Tech': ENGG, 'M.E.': ENGG, 'M.Tech': ENGG,
  'B.Arch': ['Architecture'], 'M.Arch': ['Architecture', 'Urban Design'], 'B.Des': list('Communication Design|Product Design|Fashion Design|Interior Design'), 'M.Des': list('Interaction Design|Product Design'),
  'B.Sc': SCI, 'M.Sc': SCI, 'BCA': ['Computer Applications'], 'MCA': ['Computer Applications'],
  'B.Com': COMM, 'M.Com': COMM, 'BBA': MGMT, 'MBA': MGMT, 'PGDM': MGMT, 'B.A.': ARTS, 'M.A.': ARTS, 'BSW': ['Social Work'], 'MSW': ['Social Work'],
  'CA': ['Chartered Accountancy'], 'CS': ['Company Secretaryship'], 'CMA': ['Cost and Management Accounting'],
  'MBBS': ['Medicine'], 'BDS': ['Dentistry'], 'BAMS': ['Ayurveda'], 'BHMS': ['Homoeopathy'], 'BSMS': ['Siddha'], 'BUMS': ['Unani'], 'MD': list('General Medicine|Paediatrics|Radiology|Dermatology|Anaesthesia|Psychiatry'), 'MS': list('General Surgery|Orthopaedics|Ophthalmology|ENT|Obstetrics and Gynaecology'),
  'B.Pharm': ['Pharmacy'], 'M.Pharm': list('Pharmaceutics|Pharmacology|Pharmaceutical Chemistry'), 'Pharm.D': ['Pharmacy Practice'],
  'B.Sc Nursing': ['Nursing'], 'GNM': ['Nursing'], 'BPT': ['Physiotherapy'], 'MPT': ['Physiotherapy'], 'BOT': ['Occupational Therapy'],
  'B.V.Sc': ['Veterinary Science'], 'B.Sc Agriculture': ['Agriculture', 'Horticulture', 'Forestry'],
  'LLB': ['Law'], 'BA LLB': ['Law'], 'LLM': list('Corporate Law|Criminal Law|Constitutional Law'),
  'B.Ed': list('Mathematics|Science|English|Social Science'), 'M.Ed': ['Education'], 'BHM': ['Hotel Management'], 'BFA': list('Painting|Sculpture|Applied Art'),
  'Ph.D': [...new Set([...ENGG, ...SCI, ...ARTS, ...MGMT])],
};
