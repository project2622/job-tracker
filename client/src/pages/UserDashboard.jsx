import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ApplyModal from '../components/user/ApplyModal';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

function JobCardHL({ job, atsMode, alreadyApplied, onApply }) {
  const EXP  = { entry:'ENTRY', mid:'MID', senior:'SENIOR' };
  const FIT  = s => s >= 70 ? 'Excellent fit' : s >= 45 ? 'Possible fit' : 'Weak fit';
  const FITC = s => s >= 70 ? '#34D399' : s >= 45 ? '#FCD34D' : '#F87171';
  return (
    <div className="job-card-hl">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:'0.5rem' }}>
        <div style={{ flex:1 }}>
          {atsMode && job.atsScore != null && (
            <div className="match-badge" style={{ marginBottom:'0.5rem', fontSize:'0.72rem' }}>
              ✦ {job.atsScore}% match
            </div>
          )}
          <h3 style={{ fontWeight:800, fontSize:'0.97rem', lineHeight:1.3 }}>{job.title}</h3>
          <p style={{ color:'var(--muted)', fontSize:'0.8rem', marginTop:'0.2rem' }}>
            {job.client?.company || job.company}{job.department && ` · ${job.department}`}
          </p>
        </div>
        {job.experienceLevel && <span className="level-badge">{EXP[job.experienceLevel] || job.experienceLevel.toUpperCase()}</span>}
      </div>
      {job.requiredSkills?.length > 0 && (
        <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem' }}>
          {job.requiredSkills.slice(0,4).map(s => <span key={s} className="skill-chip">{s}</span>)}
          {job.requiredSkills.length > 4 && <span className="skill-chip" style={{ background:'var(--bg-card2)', color:'var(--muted)', borderColor:'var(--border)' }}>+{job.requiredSkills.length-4}</span>}
        </div>
      )}
      <div className="job-meta">
        {job.location && <span className="job-meta-item">📍 {job.location}</span>}
        {job.jobType   && <span className="job-meta-item">🗂 {job.jobType}</span>}
        <span className="job-meta-item">🕐 {new Date(job.createdAt).toLocaleDateString('en-IN')}</span>
      </div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:'auto' }}>
        {atsMode && job.atsScore != null
          ? <span style={{ fontSize:'0.78rem', color:FITC(job.atsScore), fontWeight:600 }}>{FIT(job.atsScore)}</span>
          : <span />}
        {alreadyApplied
          ? <span className="status-pill status-active" style={{ fontSize:'0.73rem' }}>✓ Applied</span>
          : <button className="hl-btn hl-btn-primary" style={{ padding:'0.45rem 1.1rem', fontSize:'0.78rem' }}
              onClick={e => { e.stopPropagation(); onApply(); }}>Apply →</button>}
      </div>
    </div>
  );
}

export default function UserDashboard({ smartMatch }) {
  const { user }   = useAuth();
  const location   = useLocation();
  const isSmartMatch = smartMatch || location.pathname === '/user/smart-match';

  const [jobs,       setJobs]    = useState([]);
  const [loading,    setLoading] = useState(true);
  const [atsLoading, setAtsLoad] = useState(false);
  const [atsError,   setAtsError]= useState('');
  const [search,     setSearch]  = useState('');
  const [showFilters,setShowF]   = useState(false);
  const [filters,    setFilters] = useState({ skills:'', jobType:'', experienceLevel:'' });
  const [applyTarget,setApply]   = useState(null);
  const [appliedIds, setApplied] = useState(new Set());

  // Debounce search
  const debounceRef = useRef(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const handleSearchChange = (val) => {
    setSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(val), 350);
  };

  useEffect(() => {
    api.get('/applications/mine', { params: { limit: 200 } })
      .then(({ data }) => {
        const apps = data.applications || data;
        setApplied(new Set(apps.map(a => a.job?._id || a.job)));
      }).catch(() => {});
  }, []);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.skills)          params.skills          = filters.skills;
      if (filters.jobType)         params.jobType         = filters.jobType;
      if (filters.experienceLevel) params.experienceLevel = filters.experienceLevel;
      if (debouncedSearch)         params.search          = debouncedSearch;
      const { data } = await api.get('/jobs', { params });
      setJobs(data);
    } catch {} finally { setLoading(false); }
  }, [filters, debouncedSearch]);

  const fetchSmartMatch = useCallback(async () => {
    setAtsLoad(true); setAtsError('');
    try {
      const { data } = await api.get('/jobs/ats-match');
      setJobs(data);
    } catch (err) {
      setAtsError(err.response?.data?.message || 'Smart Match failed'); setJobs([]);
    } finally { setAtsLoad(false); setLoading(false); }
  }, []);

  useEffect(() => {
    if (isSmartMatch) fetchSmartMatch();
    else fetchJobs();
  }, [isSmartMatch, fetchJobs, fetchSmartMatch]);

  // Client-side filter on top of server search (for smart match mode)
  const displayed = (isSmartMatch && search)
    ? jobs.filter(j => [j.title, j.client?.company||j.company, j.location||''].join(' ').toLowerCase().includes(search.toLowerCase()))
    : jobs;

  const hasSkills = (user?.skills || []).length > 0;

  return (
    <>
      <Navbar />
      <div className="app-bg">
        <div className="container page-enter" style={{ position:'relative', zIndex:1 }}>
          <div style={{ marginBottom:'1.5rem' }}>
            <p className="section-label">{isSmartMatch ? 'ATS-POWERED' : 'DISCOVER'}</p>
            <h1 className="section-heading" style={{ fontSize:'2.2rem' }}>
              {isSmartMatch ? 'Smart Match' : `Hello, ${user?.name?.split(' ')[0]}`}
            </h1>
            <p className="section-sub">
              {isSmartMatch ? 'Jobs ranked by profile fit — transparent 100-point scoring.' : 'Find your next role from active openings.'}
            </p>
          </div>

          {/* Search + actions */}
          <div style={{ display:'flex', gap:'0.75rem', marginBottom:'1.25rem', alignItems:'center' }}>
            <div className="search-bar" style={{ flex:1 }}>
              <span className="search-icon">🔍</span>
              <input value={search} onChange={e => handleSearchChange(e.target.value)}
                placeholder={isSmartMatch ? 'Filter results…' : 'Search title, company, skills…'} />
              {search && <button onClick={() => { setSearch(''); setDebouncedSearch(''); }}
                style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer', fontSize:'0.85rem', padding:'0 0.25rem' }}>✕</button>}
            </div>
            {!isSmartMatch && (
              <button className="hl-nav-btn-icon" style={{ flexShrink:0, borderRadius:12 }}
                onClick={() => setShowF(v => !v)} title="Filters">⚙</button>
            )}
            {!isSmartMatch && (
              <Link to="/user/smart-match" className="hl-btn hl-btn-primary"
                style={{ padding:'0.65rem 1.25rem', fontSize:'0.85rem', flexShrink:0,
                  opacity:hasSkills?1:0.5, pointerEvents:hasSkills?'auto':'none' }}>
                ✦ Smart Match
              </Link>
            )}
            {isSmartMatch && (
              <Link to="/user" className="hl-btn hl-btn-secondary"
                style={{ padding:'0.65rem 1.25rem', fontSize:'0.85rem', flexShrink:0 }}>
                ← All Jobs
              </Link>
            )}
          </div>

          {/* Filters */}
          {showFilters && !isSmartMatch && (
            <div style={{ display:'flex', gap:'0.75rem', marginBottom:'1.25rem', flexWrap:'wrap', animation:'fadeUp 0.2s ease' }}>
              <div className="search-bar" style={{ minWidth:200, flex:'0 0 auto' }}>
                <span className="search-icon">🏷</span>
                <input value={filters.skills} onChange={e => setFilters(p=>({...p,skills:e.target.value}))} placeholder="Skills (comma-separated)" />
              </div>
              <select className="hl-select" value={filters.jobType} onChange={e => setFilters(p=>({...p,jobType:e.target.value}))}>
                <option value="">All types</option>
                <option value="full-time">Full-Time</option>
                <option value="part-time">Part-Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
              <select className="hl-select" value={filters.experienceLevel} onChange={e => setFilters(p=>({...p,experienceLevel:e.target.value}))}>
                <option value="">All levels</option>
                <option value="entry">Entry</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
              </select>
              {(filters.skills||filters.jobType||filters.experienceLevel) && (
                <button className="hl-btn hl-btn-ghost" onClick={() => setFilters({ skills:'', jobType:'', experienceLevel:'' })}>Clear</button>
              )}
            </div>
          )}

          {atsError && (
            <div style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)',
              borderRadius:12, padding:'0.85rem 1rem', marginBottom:'1.25rem', color:'#FCA5A5', fontSize:'0.875rem' }}>
              {atsError} {!hasSkills && <Link to="/profile" style={{ color:'var(--accent)', fontWeight:600 }}>Add skills →</Link>}
            </div>
          )}

          {(loading||atsLoading) && (
            <div className="job-grid">{[1,2,3,4,5,6].map(i => <div key={i} className="skeleton" style={{ height:180 }} />)}</div>
          )}

          {!loading && !atsLoading && displayed.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon-wrap">🔍</div>
              <p style={{ fontWeight:700, marginBottom:'0.4rem' }}>No jobs found</p>
              <p style={{ color:'var(--muted)', fontSize:'0.875rem' }}>Try different keywords or clear filters.</p>
            </div>
          )}

          {!loading && !atsLoading && displayed.length > 0 && (
            <div className="job-grid">
              {displayed.map(job => (
                <JobCardHL key={job._id} job={job} atsMode={isSmartMatch}
                  alreadyApplied={appliedIds.has(job._id)}
                  onApply={() => setApply(job)} />
              ))}
            </div>
          )}
        </div>
      </div>
      {applyTarget && (
        <ApplyModal job={applyTarget} onClose={() => setApply(null)}
          onSuccess={() => { setApply(null); setApplied(p => new Set([...p, applyTarget._id])); }} />
      )}
    </>
  );
}