import React from 'react';

const JOB_TYPE_COLOR = {
  'full-time':  { color:'#10B981', bg:'rgba(16,185,129,0.12)',  border:'rgba(16,185,129,0.3)'  },
  'part-time':  { color:'#8B5CF6', bg:'rgba(139,92,246,0.12)', border:'rgba(139,92,246,0.3)' },
  'contract':   { color:'#F59E0B', bg:'rgba(245,158,11,0.12)', border:'rgba(245,158,11,0.3)' },
  'internship': { color:'#4F8EF7', bg:'rgba(79,142,247,0.12)', border:'rgba(79,142,247,0.3)' },
};
const EXP_META = {
  entry:  { label:'Entry Level',  color:'#6EE7B7' },
  mid:    { label:'Mid Level',    color:'#93c5fd' },
  senior: { label:'Senior Level', color:'#C4B5FD' },
};

export default function JobCard({ job, atsMode, alreadyApplied, onApply }) {
  const jt   = JOB_TYPE_COLOR[job.jobType] || JOB_TYPE_COLOR['full-time'];
  const exp  = EXP_META[job.experienceLevel] || { label: job.experienceLevel, color:'var(--muted)' };
  const initials = (job.company || 'J').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();

  const scoreColor = s => s >= 70 ? '#10B981' : s >= 40 ? '#F59E0B' : '#EF4444';

  return (
    <div className="job-card card-hover" style={{
      '--left-color': atsMode && job.atsScore != null
        ? scoreColor(job.atsScore)
        : 'var(--blue)',
    }}>
      {/* Left accent bar */}
      <div style={{ position:'absolute', top:0, left:0, width:4, height:'100%',
        background: atsMode && job.atsScore != null
          ? scoreColor(job.atsScore)
          : 'linear-gradient(180deg, var(--blue), var(--purple))',
        borderRadius:'var(--radius-lg) 0 0 var(--radius-lg)',
      }} />

      <div style={{ paddingLeft:'0.5rem' }}>
        {/* Top row */}
        <div style={{ display:'flex', justifyContent:'space-between',
          alignItems:'flex-start', gap:'0.75rem', flexWrap:'wrap' }}>
          <div style={{ display:'flex', gap:'0.85rem', alignItems:'flex-start', flex:1 }}>
            {/* Company Logo */}
            <div style={{
              width:48, height:48, borderRadius:12,
              background:'linear-gradient(135deg, var(--blue), var(--purple))',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:'0.95rem', fontWeight:900, color:'#fff', flexShrink:0,
              boxShadow:'0 2px 12px rgba(79,142,247,0.3)',
            }}>
              {initials}
            </div>

            <div style={{ flex:1 }}>
              <h3 style={{ fontSize:'1.05rem', fontWeight:800, marginBottom:'0.2rem' }}>
                {job.title}
              </h3>
              <p style={{ color:'var(--muted)', fontSize:'0.83rem' }}>
                {job.client?.company || job.company}
                {job.location && <span> · {job.location}</span>}
              </p>
            </div>
          </div>

          {/* ATS Score badge */}
          {atsMode && job.atsScore != null && (
            <div style={{ textAlign:'right', flexShrink:0 }}>
              <div style={{
                fontWeight:900, fontSize:'1.1rem',
                color: scoreColor(job.atsScore),
              }}>
                {job.atsScore}%
              </div>
              <div style={{ fontSize:'0.68rem', color:'var(--muted)', fontWeight:700,
                textTransform:'uppercase', letterSpacing:'0.05em' }}>
                Match
              </div>
            </div>
          )}
        </div>

        {/* ATS Reason */}
        {atsMode && job.atsReason && (
          <p style={{
            marginTop:'0.6rem', fontSize:'0.78rem',
            color: job.atsScore >= 60 ? '#6EE7B7' : 'var(--muted)',
            background: job.atsScore >= 60 ? 'rgba(16,185,129,0.06)' : 'transparent',
            padding: job.atsScore >= 60 ? '0.3rem 0.6rem' : '0',
            borderRadius:'var(--radius-sm)',
            fontStyle:'italic',
          }}>
            📊 {job.atsReason}
          </p>
        )}

        {/* Tags row */}
        <div style={{ display:'flex', flexWrap:'wrap', gap:'0.4rem', marginTop:'0.75rem' }}>
          <span style={{
            padding:'0.22rem 0.7rem', borderRadius:'var(--radius-full)',
            fontSize:'0.73rem', fontWeight:700,
            background: jt.bg, color: jt.color, border:`1px solid ${jt.border}`,
          }}>
            {job.jobType}
          </span>
          <span style={{
            padding:'0.22rem 0.7rem', borderRadius:'var(--radius-full)',
            fontSize:'0.73rem', fontWeight:600,
            background:'rgba(255,255,255,0.05)', color: exp.color,
            border:'1px solid rgba(255,255,255,0.1)',
          }}>
            {exp.label}
          </span>
          {job.department && (
            <span className="tag tag-purple">{job.department}</span>
          )}
          {job.salary && (
            <span className="tag tag-green">💰 {job.salary}</span>
          )}
        </div>

        {/* Required skills */}
        {job.requiredSkills?.length > 0 && (
          <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem', marginTop:'0.7rem' }}>
            {job.requiredSkills.slice(0,6).map(s => (
              <span key={s} className="tag tag-blue" style={{ fontSize:'0.72rem' }}>{s}</span>
            ))}
            {job.requiredSkills.length > 6 && (
              <span className="tag tag-gray" style={{ fontSize:'0.72rem' }}>
                +{job.requiredSkills.length-6} more
              </span>
            )}
          </div>
        )}

        {/* Bottom row */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
          marginTop:'1rem', flexWrap:'wrap', gap:'0.5rem' }}>
          <div style={{ fontSize:'0.76rem', color:'var(--muted)' }}>
            Posted {new Date(job.createdAt).toLocaleDateString('en-IN',{dateStyle:'medium'})}
            {job.deadline && (
              <span style={{ marginLeft:'0.6rem', color:'#FCD34D' }}>
                · Deadline: {new Date(job.deadline).toLocaleDateString('en-IN',{dateStyle:'medium'})}
              </span>
            )}
          </div>

          {alreadyApplied ? (
            <span style={{
              padding:'0.45rem 1.1rem', borderRadius:'var(--radius-sm)',
              fontSize:'0.82rem', fontWeight:700,
              background:'rgba(16,185,129,0.12)', color:'#6EE7B7',
              border:'1px solid rgba(16,185,129,0.3)',
            }}>
              ✅ Applied
            </span>
          ) : (
            <button className="btn-primary" onClick={onApply}
              style={{ fontSize:'0.82rem', padding:'0.5rem 1.25rem' }}>
              Apply Now →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}