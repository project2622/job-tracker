import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ApplicantCard from '../components/client/ApplicantCard';
import Pagination from '../components/Pagination';
import api from '../api/axios';

const STATUS_OPTS = [
  { v:'', l:'All' }, { v:'applied', l:'Applied' }, { v:'shortlisted', l:'Shortlisted' },
  { v:'interview_scheduled', l:'Interview Scheduled' }, { v:'interview_completed', l:'Interview Completed' },
  { v:'selected', l:'Selected' }, { v:'rejected', l:'Rejected' },
];
const LIMIT = 10;

export default function ClientJobDetail() {
  const { jobId }   = useParams();
  const navigate    = useNavigate();
  const [job,    setJob]    = useState(null);
  const [apps,   setApps]   = useState([]);
  const [loading,setLoad]   = useState(true);
  const [filter, setFilter] = useState('');
  const [page,   setPage]   = useState(1);
  const [pagination, setPag]= useState({ totalPages:1, totalItems:0 });

  const fetchData = useCallback(async (pg = 1, statusFilter = '') => {
    setLoad(true);
    try {
      const params = { page: pg, limit: LIMIT };
      if (statusFilter) params.status = statusFilter;
      const [jr, ar] = await Promise.all([
        api.get(`/jobs/${jobId}`),
        api.get(`/applications/job/${jobId}`, { params }),
      ]);
      setJob(jr.data);
      setApps(ar.data.applications);
      setPag({ totalPages: ar.data.totalPages, totalItems: ar.data.totalItems });
      setPage(pg);
    } catch { navigate('/client'); }
    finally { setLoad(false); }
  }, [jobId, navigate]);

  useEffect(() => { fetchData(1, filter); }, [filter]);

  if (loading) return (
    <>
      <Navbar />
      <div className="app-bg">
        <div className="container" style={{ position:'relative', zIndex:1 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:i===1?100:170, marginBottom:'1rem' }} />)}
        </div>
      </div>
    </>
  );

  return (
    <>
      <Navbar />
      <div className="app-bg">
        <div className="container page-enter" style={{ position:'relative', zIndex:1 }}>
          <button className="hl-btn hl-btn-ghost" onClick={() => navigate('/client')}
            style={{ marginBottom:'1.25rem', padding:'0.45rem 1rem', fontSize:'0.82rem' }}>
            ← Back
          </button>

          {/* Job header */}
          <div className="hl-card" style={{ padding:'1.5rem', marginBottom:'1.25rem' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'0.75rem' }}>
              <div>
                <h2 style={{ fontWeight:800, fontSize:'1.35rem' }}>{job?.title}</h2>
                <p style={{ color:'var(--muted)', fontSize:'0.85rem', marginTop:'0.2rem' }}>
                  {job?.department} · {job?.company}{job?.location && ` · ${job.location}`} · {job?.jobType}
                </p>
              </div>
              <span className={`status-pill ${job?.isActive?'status-active':'status-closed'}`} style={{ fontSize:'0.8rem' }}>
                {job?.isActive ? '● Active' : '● Closed'}
              </span>
            </div>
            {job?.requiredSkills?.length > 0 && (
              <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem', marginTop:'0.85rem' }}>
                {job.requiredSkills.map(s => <span key={s} className="skill-chip">{s}</span>)}
              </div>
            )}
          </div>

          {/* Applicants header + filter */}
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
            flexWrap:'wrap', gap:'0.75rem', marginBottom:'1rem' }}>
            <div>
              <h3 style={{ fontWeight:800, fontSize:'1.05rem' }}>{pagination.totalItems} Applicant{pagination.totalItems !== 1 ? 's' : ''}</h3>
              <p style={{ fontSize:'0.75rem', color:'var(--muted)', marginTop:'0.1rem' }}>Auto-sorted by ATS score</p>
            </div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem' }}>
              {STATUS_OPTS.map(o => (
                <button key={o.v} onClick={() => setFilter(o.v)} style={{
                  padding:'0.28rem 0.75rem', borderRadius:9999, fontSize:'0.72rem', fontWeight:700, cursor:'pointer',
                  border:`1px solid ${filter===o.v?'var(--accent)':'var(--border)'}`,
                  background: filter===o.v?'rgba(124,58,237,0.15)':'transparent',
                  color: filter===o.v?'#C4B5FD':'var(--muted)', transition:'all 0.15s',
                }}>{o.l}</button>
              ))}
            </div>
          </div>

          {apps.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon-wrap">👥</div>
              <p style={{ fontWeight:700 }}>No applicants in this category</p>
            </div>
          )}

          <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            {apps.map(app => (
              <ApplicantCard key={app._id} application={app}
                jobSkills={job?.requiredSkills || []}
                onRefresh={() => fetchData(page, filter)} />
            ))}
          </div>

          <Pagination currentPage={page} totalPages={pagination.totalPages}
            totalItems={pagination.totalItems} limit={LIMIT}
            onPageChange={(pg) => fetchData(pg, filter)} />
        </div>
      </div>
    </>
  );
}