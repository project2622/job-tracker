import React, { useState } from 'react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const STAGES = [
  { key:'applied',             label:'Applied',   icon:'📥', color:'#4F8EF7' },
  { key:'shortlisted',         label:'Shortlisted',icon:'⭐', color:'#A855F7' },
  { key:'interview_scheduled', label:'Interview',  icon:'📅', color:'#F59E0B' },
  { key:'interview_completed', label:'Completed',  icon:'🤝', color:'#10B981' },
  { key:'selected',            label:'Selected',   icon:'🎉', color:'#06D6A0' },
];
const stageIdx = k => STAGES.findIndex(s=>s.key===k);
function tryParse(s) { try { return JSON.parse(s); } catch { return null; } }

function ScoreBar({ label, points, max }) {
  const pct = (points||0)/max;
  const c   = pct>=0.7?'#34D399':pct>=0.4?'#FCD34D':'#F87171';
  return (
    <div style={{ marginBottom:'0.55rem' }}>
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.73rem', marginBottom:'0.2rem' }}>
        <span style={{ color:'var(--muted)' }}>{label}</span>
        <span style={{ fontWeight:700, color:c }}>{points||0}/{max}</span>
      </div>
      <div className="ats-track">
        <div className="ats-fill" style={{ width:`${pct*100}%`, background:c }} />
      </div>
    </div>
  );
}

function InterviewModal({ name, onConfirm, onCancel }) {
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const min = new Date().toISOString().slice(0,16);
  return (
    <div className="hl-overlay" onClick={onCancel}>
      <div className="hl-modal" style={{ maxWidth:440 }} onClick={e=>e.stopPropagation()}>
        <div style={{ padding:'1.75rem' }}>
          <h3 style={{ fontWeight:800, fontSize:'1.1rem', marginBottom:'0.3rem' }}>📅 Schedule Interview</h3>
          <p style={{ color:'var(--muted)', fontSize:'0.85rem', marginBottom:'1.5rem' }}>
            Set date & time for <strong style={{ color:'var(--text)' }}>{name}</strong>
          </p>
          <div style={{ marginBottom:'1rem' }}>
            <label className="hl-label">Interview Date & Time *</label>
            <input type="datetime-local" min={min} value={date} onChange={e=>setDate(e.target.value)}
              className="hl-input-plain" style={{ colorScheme:'dark', borderRadius:12 }} required />
          </div>
          <div style={{ marginBottom:'1.5rem' }}>
            <label className="hl-label">Note for Candidate (optional)</label>
            <textarea value={note} onChange={e=>setNote(e.target.value)} rows={3}
              placeholder="e.g. Join via Google Meet: meet.google.com/xxx"
              className="hl-input-plain" style={{ borderRadius:12, resize:'vertical', lineHeight:1.5 }} />
          </div>
          <div style={{ display:'flex', gap:'0.75rem' }}>
            <button className="hl-btn hl-btn-primary" disabled={!date}
              onClick={() => onConfirm(date, note)} style={{ flex:1, padding:'0.75rem' }}>
              ✅ Confirm
            </button>
            <button className="hl-btn hl-btn-ghost" onClick={onCancel}
              style={{ flex:1, padding:'0.75rem' }}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ApplicantCard({ application: init, jobSkills, onRefresh }) {
  const toast = useToast();
  const [app, setApp]         = useState(init);
  const [scoring, setScoring] = useState(false);
  const [moving,  setMoving]  = useState(false);
  const [analysis, setAn]     = useState(init.aiAnalysis ? tryParse(init.aiAnalysis) : null);
  const [showAn,  setShowAn]  = useState(false);
  const [showInt, setShowInt] = useState(false);

  const curIdx     = stageIdx(app.status);
  const isRejected = app.status === 'rejected';
  const sc = app.aiScore;
  const scColor = s => s>=70?'#34D399':s>=40?'#FCD34D':'#F87171';
  const scBg    = s => s>=70?'rgba(16,185,129,0.12)':s>=40?'rgba(245,158,11,0.12)':'rgba(239,68,68,0.12)';

  const moveStage = async (key, intDate=null, intNote='') => {
    if (key === app.status || moving) return;
    setMoving(true);
    try {
      const body = { status: key };
      if (key==='interview_scheduled') { body.interviewDate=intDate; body.interviewNote=intNote; }
      const { data } = await api.patch(`/applications/${app._id}/status`, body);
      setApp(data);
      toast.success(`Moved to ${STAGES.find(s=>s.key===key)?.label || key}`);
      onRefresh();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setMoving(false); }
  };

  const handleStepClick = key => {
    if (moving) return;
    if (key==='interview_scheduled') { setShowInt(true); }
    else { moveStage(key); }
  };

  const doScore = async () => {
    setScoring(true);
    try {
      const { data } = await api.post(`/applications/${app._id}/score`);
      setAn(data.parsedAnalysis);
      setApp(p => ({ ...p, aiScore:data.aiScore, atsScore:data.atsScore }));
      setShowAn(true);
      toast.success(`ATS: ${data.aiScore}/100`);
    } catch (err) { toast.error(err.response?.data?.message || 'Scoring failed'); }
    finally { setScoring(false); }
  };

  const matchSkills = jobSkills.filter(s =>
    (app.applicant?.skills||[]).some(u=>u.toLowerCase().includes(s.toLowerCase())));

  const accentColor = isRejected ? 'var(--red)' : (STAGES[curIdx]?.color || 'var(--border)');

  return (
    <>
      <div className="hl-card" style={{ padding:'1.25rem 1.5rem', borderLeft:`3px solid ${accentColor}`, opacity:isRejected?0.8:1 }}>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'0.75rem' }}>
          <div>
            <p style={{ fontWeight:800, fontSize:'0.97rem' }}>{app.applicant?.name}</p>
            <p style={{ color:'var(--muted)', fontSize:'0.78rem', marginTop:'0.1rem' }}>{app.applicant?.email}</p>
            {app.applicant?.resumeHeadline && (
              <p style={{ fontSize:'0.78rem', color:'var(--text2)', marginTop:'0.15rem', fontStyle:'italic' }}>
                "{app.applicant.resumeHeadline}"
              </p>
            )}
          </div>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'0.35rem' }}>
            {sc != null && (
              <span style={{ padding:'0.22rem 0.75rem', borderRadius:9999, fontSize:'0.75rem',
                fontWeight:800, background:scBg(sc), color:scColor(sc),
                border:`1px solid ${scColor(sc)}40` }}>
                ATS {sc}/100
              </span>
            )}
            <span style={{ fontSize:'0.7rem', color:'var(--muted)' }}>
              {new Date(app.createdAt).toLocaleDateString('en-IN',{dateStyle:'medium'})}
            </span>
          </div>
        </div>

        {/* Interview badge */}
        {app.interviewDate && (
          <div style={{ marginTop:'0.75rem', display:'inline-flex', alignItems:'center', gap:'0.4rem',
            padding:'0.25rem 0.85rem', borderRadius:9999, fontSize:'0.75rem', fontWeight:700,
            background:'rgba(245,158,11,0.1)', color:'#FCD34D', border:'1px solid rgba(245,158,11,0.25)' }}>
            📅 {new Date(app.interviewDate).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}
          </div>
        )}

        {/* Skills */}
        {app.applicant?.skills?.length > 0 && (
          <div style={{ display:'flex', flexWrap:'wrap', gap:'0.3rem', marginTop:'0.75rem' }}>
            {app.applicant.skills.map(s => {
              const hit = matchSkills.some(m=>m.toLowerCase()===s.toLowerCase());
              return (
                <span key={s} style={{
                  padding:'0.2rem 0.65rem', borderRadius:9999, fontSize:'0.7rem', fontWeight:600,
                  background: hit?'rgba(16,185,129,0.1)':'rgba(100,116,139,0.08)',
                  color: hit?'#34D399':'var(--muted)',
                  border:`1px solid ${hit?'rgba(16,185,129,0.25)':'var(--border)'}`,
                }}>
                  {hit?'✓ ':''}{s}
                </span>
              );
            })}
          </div>
        )}
        {jobSkills.length > 0 && (
          <p style={{ fontSize:'0.68rem', color:'var(--muted)', marginTop:'0.3rem' }}>
            {matchSkills.length}/{jobSkills.length} required skills matched
          </p>
        )}

        {/* Cover letter */}
        {app.coverLetter && (
          <div style={{ marginTop:'0.75rem', background:'var(--bg-card2)', borderRadius:10,
            padding:'0.65rem 0.9rem', fontSize:'0.82rem', color:'var(--text2)', lineHeight:1.5 }}>
            {app.coverLetter}
          </div>
        )}
        {app.resumeFile && (
          <a href={`/uploads/${app.resumeFile}`} target="_blank" rel="noopener noreferrer"
            style={{ display:'inline-flex', alignItems:'center', gap:'0.3rem', marginTop:'0.5rem',
              fontSize:'0.78rem', color:'var(--accent)',
              background:'rgba(124,58,237,0.08)', padding:'0.28rem 0.75rem',
              borderRadius:9999, border:'1px solid rgba(124,58,237,0.2)' }}>
            📎 Resume
          </a>
        )}

        {/* Pipeline */}
        <div style={{ marginTop:'1.25rem' }}>
          <p style={{ fontSize:'0.65rem', fontWeight:800, color:'var(--muted)',
            textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:'0.6rem' }}>
            Hiring Pipeline
          </p>
          <div className="pipeline-row">
            {STAGES.map((st, i) => {
              const done = !isRejected && curIdx > i;
              const cur  = !isRejected && curIdx === i;
              const dc   = done||cur ? st.color : 'rgba(100,116,139,0.3)';
              return (
                <React.Fragment key={st.key}>
                  <div className="p-step" onClick={() => handleStepClick(st.key)}
                    style={{ cursor:moving?'not-allowed':'pointer' }}>
                    <div className="p-dot" style={{
                      borderColor: dc,
                      background: done||cur ? dc : 'transparent',
                      color: done||cur ? '#fff' : 'var(--muted)',
                      transform: cur ? 'scale(1.15)' : 'scale(1)',
                      boxShadow: cur ? `0 0 0 3px ${st.color}25, 0 0 10px ${st.color}40` : 'none',
                    }}>
                      {done||cur ? st.icon : ''}
                    </div>
                    <p className="p-label" style={{
                      color: cur ? st.color : done ? 'var(--text2)' : 'var(--muted)',
                      fontWeight: cur ? 700 : 500,
                    }}>{st.label}</p>
                  </div>
                  {i < STAGES.length-1 && (
                    <div className="p-line" style={{
                      background: !isRejected && curIdx>i
                        ? `linear-gradient(90deg,${st.color},${STAGES[i+1].color})`
                        : 'var(--border)',
                    }} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <div style={{ display:'flex', gap:'0.5rem', marginTop:'0.75rem', flexWrap:'wrap' }}>
            {!isRejected ? (
              <button className="hl-btn-danger" onClick={() => moveStage('rejected')} disabled={moving}>
                ✕ Reject
              </button>
            ) : (
              <button className="hl-btn hl-btn-ghost" style={{ fontSize:'0.78rem', padding:'0.4rem 0.85rem' }}
                onClick={() => moveStage('applied')} disabled={moving}>
                ↩ Restore
              </button>
            )}
          </div>
        </div>

        {/* ATS Analysis */}
        {showAn && analysis && (
          <div style={{ marginTop:'1.25rem', background:'rgba(124,58,237,0.05)',
            border:'1px solid rgba(124,58,237,0.15)', borderRadius:12, padding:'1.1rem',
            animation:'fadeUp 0.25s ease' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.85rem' }}>
              <strong style={{ color:'var(--accent)', fontSize:'0.85rem' }}>ATS Breakdown</strong>
              <span style={{ padding:'0.2rem 0.75rem', borderRadius:9999, fontSize:'0.75rem', fontWeight:800,
                background:scBg(analysis.score), color:scColor(analysis.score) }}>
                {analysis.score}/100 — {analysis.verdict}
              </span>
            </div>
            {analysis.breakdown && (
              <div style={{ marginBottom:'0.85rem' }}>
                <ScoreBar label="Required Skills"  points={analysis.breakdown.requiredSkills?.points}  max={55} />
                <ScoreBar label="Nice-to-Have"     points={analysis.breakdown.niceToHave?.points}      max={10} />
                <ScoreBar label="Experience Level" points={analysis.breakdown.experienceLevel?.points} max={15} />
                <ScoreBar label="Keyword Density"  points={analysis.breakdown.keywordDensity?.points}  max={20} />
              </div>
            )}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem', fontSize:'0.78rem' }}>
              <div>
                <p style={{ fontWeight:700, color:'#34D399', marginBottom:'0.3rem' }}>✅ Strengths</p>
                <ul style={{ paddingLeft:'1rem', color:'var(--text2)', lineHeight:1.8 }}>
                  {analysis.strengths?.map((s,i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div>
                <p style={{ fontWeight:700, color:'#FCA5A5', marginBottom:'0.3rem' }}>⚠ Gaps</p>
                {analysis.gaps?.length
                  ? <ul style={{ paddingLeft:'1rem', color:'var(--text2)', lineHeight:1.8 }}>
                      {analysis.gaps.map((g,i) => <li key={i}>{g}</li>)}
                    </ul>
                  : <p style={{ color:'var(--muted)' }}>None found</p>}
              </div>
            </div>
            {analysis.recommendation && (
              <p style={{ marginTop:'0.75rem', fontSize:'0.8rem', color:'var(--text2)', lineHeight:1.5,
                borderTop:'1px solid var(--border)', paddingTop:'0.65rem' }}>
                💡 {analysis.recommendation}
              </p>
            )}
          </div>
        )}

        {/* Buttons */}
        <div style={{ display:'flex', gap:'0.5rem', marginTop:'0.85rem', flexWrap:'wrap' }}>
          <button className="hl-btn hl-btn-primary" onClick={doScore} disabled={scoring}
            style={{ padding:'0.45rem 1.1rem', fontSize:'0.78rem' }}>
            {scoring ? <><span className="spinner" /> Scoring…</> : analysis ? '🔄 Re-score' : '📊 ATS Score'}
          </button>
          {analysis && (
            <button className="hl-btn hl-btn-ghost" onClick={() => setShowAn(v=>!v)}
              style={{ padding:'0.45rem 0.85rem', fontSize:'0.78rem' }}>
              {showAn ? 'Hide' : 'Show'} Breakdown
            </button>
          )}
        </div>
      </div>

      {showInt && (
        <InterviewModal
          name={app.applicant?.name}
          onCancel={() => setShowInt(false)}
          onConfirm={(d, n) => { setShowInt(false); moveStage('interview_scheduled', d, n); }}
        />
      )}
    </>
  );
}