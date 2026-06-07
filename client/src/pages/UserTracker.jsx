import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Pagination from '../components/Pagination';
import api from '../api/axios';

const STATUS_META = {
  applied:             { label:'Applied',            cls:'status-applied',    icon:'📥' },
  shortlisted:         { label:'Shortlisted',        cls:'status-shortlisted',icon:'⭐' },
  interview_scheduled: { label:'Interview Scheduled',cls:'status-interview',  icon:'📅' },
  interview_completed: { label:'Interview Completed',cls:'status-interview',  icon:'🤝' },
  selected:            { label:'Selected',           cls:'status-selected',   icon:'🎉' },
  rejected:            { label:'Not Selected',       cls:'status-rejected',   icon:'✕'  },
};
const PIPELINE = ['applied','shortlisted','interview_scheduled','interview_completed','selected'];
const LIMIT = 8;

export default function UserTracker() {
  const [apps,       setApps]    = useState([]);
  const [loading,    setLoad]    = useState(true);
  const [filter,     setFilter]  = useState('');
  const [page,       setPage]    = useState(1);
  const [pagination, setPag]     = useState({ totalPages:1, totalItems:0 });

  const fetchApps = useCallback(async (pg = 1, statusFilter = '') => {
    setLoad(true);
    try {
      const params = { page: pg, limit: LIMIT };
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/applications/mine', { params });
      setApps(data.applications);
      setPag({ totalPages: data.totalPages, totalItems: data.totalItems });
      setPage(pg);
    } catch {} finally { setLoad(false); }
  }, []);

  useEffect(() => { fetchApps(1, filter); }, [filter]);

  const handlePageChange = (pg) => fetchApps(pg, filter);

  return (
    <>
      <Navbar />
      <div className="app-bg">
        <div className="container page-enter" style={{ position:'relative', zIndex:1 }}>
          <div style={{ marginBottom:'1.5rem' }}>
            <p className="section-label">TRACKER</p>
            <h1 className="section-heading">Your applications</h1>
            <p className="section-sub">Follow every conversation in one place.</p>
          </div>

          {/* Filter chips */}
          {pagination.totalItems > 0 && (
            <div style={{ display:'flex', flexWrap:'wrap', gap:'0.4rem', marginBottom:'1.25rem' }}>
              {[['','All'], ...Object.entries(STATUS_META).map(([k,v]) => [k, v.label])].map(([k, label]) => (
                <button key={k} onClick={() => setFilter(k)} style={{
                  padding:'0.3rem 0.85rem', borderRadius:9999, fontSize:'0.75rem', fontWeight:700,
                  border:`1px solid ${filter===k?'var(--accent)':'var(--border)'}`,
                  background: filter===k?'rgba(124,58,237,0.15)':'transparent',
                  color: filter===k?'#C4B5FD':'var(--muted)', cursor:'pointer', transition:'all 0.18s',
                }}>{label}</button>
              ))}
            </div>
          )}

          {loading && (
            <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
              {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:130 }} />)}
            </div>
          )}

          {!loading && apps.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon-wrap">💼</div>
              <p style={{ fontWeight:700, marginBottom:'0.4rem' }}>
                {filter ? 'No applications with this status.' : "You haven't applied to anything yet."}
              </p>
              <Link to="/user" className="hl-btn hl-btn-primary"
                style={{ display:'inline-flex', marginTop:'1rem', padding:'0.6rem 1.5rem', fontSize:'0.875rem' }}>
                Browse Jobs →
              </Link>
            </div>
          )}

          <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
            {apps.map(app => {
              const meta  = STATUS_META[app.status] || STATUS_META.applied;
              const curIdx= PIPELINE.indexOf(app.status);
              const jobSkills = app.job?.requiredSkills || [];
              return (
                <div key={app._id} className="hl-card" style={{ padding:'1.25rem 1.5rem' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'0.75rem' }}>
                    <div>
                      <h3 style={{ fontWeight:800, fontSize:'1rem' }}>{app.job?.title}</h3>
                      <p style={{ color:'var(--muted)', fontSize:'0.82rem', marginTop:'0.15rem' }}>
                        {app.job?.company}{app.job?.department && ` · ${app.job.department}`}{app.job?.location && ` · ${app.job.location}`}
                      </p>
                      <p style={{ color:'var(--muted2)', fontSize:'0.73rem', marginTop:'0.1rem' }}>
                        Applied {new Date(app.createdAt).toLocaleDateString('en-IN',{dateStyle:'medium'})}
                      </p>
                    </div>
                    <span className={`status-pill ${meta.cls}`}>{meta.icon} {meta.label}</span>
                  </div>

                  {/* Interview date */}
                  {app.interviewDate && (
                    <div style={{ marginTop:'0.85rem', display:'flex', alignItems:'center', gap:'0.6rem',
                      background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.2)',
                      borderRadius:10, padding:'0.6rem 0.9rem' }}>
                      <span>📅</span>
                      <div>
                        <p style={{ fontWeight:700, fontSize:'0.8rem', color:'#FCD34D' }}>Interview Scheduled</p>
                        <p style={{ fontSize:'0.75rem', color:'var(--muted)', marginTop:'0.1rem' }}>
                          {new Date(app.interviewDate).toLocaleString('en-IN',{dateStyle:'full',timeStyle:'short'})}
                        </p>
                        {app.interviewNote && <p style={{ fontSize:'0.75rem', color:'var(--text2)', marginTop:'0.15rem' }}>📝 {app.interviewNote}</p>}
                      </div>
                    </div>
                  )}

                  {/* Skill chips */}
                  {jobSkills.length > 0 && (
                    <div style={{ display:'flex', flexWrap:'wrap', gap:'0.3rem', marginTop:'0.75rem' }}>
                      {jobSkills.map(s => <span key={s} className="skill-chip" style={{ fontSize:'0.7rem' }}>{s}</span>)}
                    </div>
                  )}

                  {/* ATS score */}
                  {app.aiScore != null && (
                    <div style={{ display:'flex', alignItems:'center', gap:'0.6rem', marginTop:'0.65rem' }}>
                      <span style={{ fontSize:'0.75rem', color:'var(--muted)' }}>ATS Score:</span>
                      <span style={{ padding:'0.18rem 0.65rem', borderRadius:9999, fontSize:'0.73rem', fontWeight:800,
                        background: app.aiScore>=70?'rgba(16,185,129,0.12)':app.aiScore>=40?'rgba(245,158,11,0.12)':'rgba(239,68,68,0.12)',
                        color: app.aiScore>=70?'#34D399':app.aiScore>=40?'#FCD34D':'#FCA5A5' }}>
                        {app.aiScore}/100
                      </span>
                    </div>
                  )}

                  {/* Mini pipeline */}
                  {app.status !== 'rejected' && (
                    <div style={{ marginTop:'1rem' }}>
                      <div style={{ display:'flex', alignItems:'center' }}>
                        {PIPELINE.map((stage, i) => {
                          const done = curIdx > i, cur = curIdx === i;
                          const m = STATUS_META[stage];
                          return (
                            <React.Fragment key={stage}>
                              <div style={{ width:26, height:26, borderRadius:'50%', flexShrink:0,
                                border:`2px solid ${done||cur?'var(--accent)':'var(--border)'}`,
                                background: done||cur?'var(--accent)':'transparent',
                                display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.65rem',
                                boxShadow: cur?'0 0 8px rgba(124,58,237,0.5)':'none', transition:'all 0.3s' }}>
                                {(done||cur) ? m.icon : ''}
                              </div>
                              {i < PIPELINE.length-1 && (
                                <div style={{ flex:1, height:2, minWidth:8,
                                  background: done?'var(--accent)':'var(--border)', transition:'background 0.3s' }} />
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                      <p style={{ fontSize:'0.67rem', color:'var(--muted)', marginTop:'0.35rem',
                        fontWeight:700, textTransform:'uppercase', letterSpacing:'0.05em' }}>
                        {meta.label} · Step {Math.max(curIdx,0)+1} of {PIPELINE.length}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <Pagination currentPage={page} totalPages={pagination.totalPages}
            totalItems={pagination.totalItems} limit={LIMIT} onPageChange={handlePageChange} />
        </div>
      </div>
    </>
  );
}
