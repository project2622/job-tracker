import React from 'react';
export default function SkillsFilter({ filters, onChange }) {
  const set = (key, val) => onChange({ ...filters, [key]: val });
  const hasFilters = filters.skills || filters.department || filters.jobType || filters.experienceLevel;

  const sel = {
    padding:'0.55rem 0.85rem',
    background:'rgba(255,255,255,0.04)',
    border:'1px solid var(--border)',
    borderRadius:'var(--radius-sm)',
    color:'var(--text)',
    fontSize:'0.83rem',
    outline:'none',
    cursor:'pointer',
    transition:'all 0.2s',
    colorScheme:'dark',
    fontFamily:'inherit',
  };

  return (
    <div style={{
      background:'rgba(255,255,255,0.02)',
      border:'1px solid var(--card-border)',
      borderRadius:'var(--radius-lg)',
      padding:'1rem 1.25rem',
      marginBottom:'1.25rem',
      display:'flex',
      flexWrap:'wrap',
      gap:'0.6rem',
      alignItems:'center',
    }}>
      <span style={{ fontSize:'0.75rem', fontWeight:700, color:'var(--muted)',
        textTransform:'uppercase', letterSpacing:'0.06em', marginRight:'0.25rem' }}>
        🔍 Filters
      </span>

      <input
        value={filters.skills}
        onChange={e => set('skills', e.target.value)}
        placeholder="Search skills (e.g. React, Python)"
        style={{
          ...sel,
          minWidth:200,
          flex:1,
        }}
        onFocus={e=>e.target.style.borderColor='var(--blue)'}
        onBlur={e=>e.target.style.borderColor='var(--border)'}
      />

      <input
        value={filters.department}
        onChange={e => set('department', e.target.value)}
        placeholder="Department"
        style={{ ...sel, minWidth:130 }}
        onFocus={e=>e.target.style.borderColor='var(--blue)'}
        onBlur={e=>e.target.style.borderColor='var(--border)'}
      />

      <select value={filters.jobType} onChange={e => set('jobType', e.target.value)}
        style={sel}
        onFocus={e=>e.target.style.borderColor='var(--blue)'}
        onBlur={e=>e.target.style.borderColor='var(--border)'}
      >
        <option value="">All Types</option>
        <option value="full-time">Full-Time</option>
        <option value="part-time">Part-Time</option>
        <option value="contract">Contract</option>
        <option value="internship">Internship</option>
      </select>

      <select value={filters.experienceLevel} onChange={e => set('experienceLevel', e.target.value)}
        style={sel}
        onFocus={e=>e.target.style.borderColor='var(--blue)'}
        onBlur={e=>e.target.style.borderColor='var(--border)'}
      >
        <option value="">All Levels</option>
        <option value="entry">Entry Level</option>
        <option value="mid">Mid Level</option>
        <option value="senior">Senior Level</option>
      </select>

      {hasFilters && (
        <button onClick={() => onChange({ skills:'', department:'', jobType:'', experienceLevel:'' })}
          style={{
            background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)',
            borderRadius:'var(--radius-sm)', padding:'0.5rem 0.85rem',
            color:'#FCA5A5', fontSize:'0.8rem', fontWeight:600, cursor:'pointer',
            transition:'all 0.15s',
          }}
          onMouseEnter={e=>e.currentTarget.style.background='rgba(239,68,68,0.18)'}
          onMouseLeave={e=>e.currentTarget.style.background='rgba(239,68,68,0.1)'}
        >
          ✕ Clear
        </button>
      )}
    </div>
  );
}