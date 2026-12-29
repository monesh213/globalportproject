import { useState } from 'react';
import { AnimatedCard, Badge, ScoreRing } from './shared.jsx';
import { analyzeResume } from '../lib/ats.js';

export function ResumeScore({ resume, goToProfile }) {
  const [job, setJob] = useState('');
  const [result, setResult] = useState(null);
  const ready = resume && job.trim().length >= 40;

  return (
    <section style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
      <h2 className="fade-up" style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>📄 Resume Score Analyzer</h2>
      <p className="fade-up" style={{ color: '#64748b', marginBottom: 24 }}>Compare your resume with a job description.</p>
      <div style={{ display: 'grid', gap: 18 }}>
        <AnimatedCard className="gp-tilt">
          <div className="gp-head" style={{ marginBottom: 0 }}>
            <div>
              <h3>{resume ? 'Your resume ✅' : 'No resume yet'}</h3>
              <p className="gp-muted" style={{ marginTop: 4 }}>{resume ? resume.name : 'Upload your CV in your profile first.'}</p>
            </div>
            <button type="button" className={`gp-btn ${resume ? 'btn-ghost' : 'btn-primary'}`} onClick={goToProfile}>{resume ? 'Change in Profile' : 'Upload in Profile →'}</button>
          </div>
        </AnimatedCard>

        <AnimatedCard className="gp-tilt" delay={80}>
          <label className="gp-label">Job description
            <textarea className="input-field" style={{ minHeight: 180 }} value={job} placeholder="Paste the full job description here" onChange={e => { setJob(e.target.value); setResult(null); }} />
          </label>
          <button type="button" className="btn-primary gp-btn" style={{ marginTop: 14 }} disabled={!ready} onClick={() => setResult(analyzeResume(resume.text, job))}>🔍 Analyze score</button>
          {!ready && <p className="gp-muted" style={{ marginTop: 8 }}>Needs a resume and at least 40 characters of job description.</p>}
        </AnimatedCard>

        {result && (
          <>
            <AnimatedCard style={{ textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center' }}><ScoreRing score={result.score} size={150} color="#6366f1" /></div>
              <h3 style={{ fontWeight: 700, margin: '10px 0 4px' }}>ATS score: {result.score}%</h3>
              <p className="gp-muted">{result.matched.length} of {result.matched.length + result.missing.length} job keywords found. This is a keyword match, not any employer's actual ATS.</p>
            </AnimatedCard>
            <div className="gp-grid" style={{ gap: 16 }}>
              {[['✅ Keywords you have', result.matched, 'green', '#4ade80', 'None of the keywords were found.'],
                ['⚠️ Keywords you are missing', result.missing, 'red', '#f87171', 'Nothing is missing.']].map(([title, words, tone, color, empty]) => (
                <AnimatedCard key={title} className="gp-tilt">
                  <h3 style={{ fontWeight: 700, marginBottom: 14, color }}>{title}</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {words.map(w => <Badge key={w} color={tone}>{w}</Badge>)}
                    {!words.length && <p className="gp-muted">{empty}</p>}
                  </div>
                </AnimatedCard>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
