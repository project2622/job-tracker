import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

export default function ClientDashboard() {
  const { user }   = useAuth();
  const toast      = useToast();
  const navigate   = useNavigate();
  const [jobs,    setJobs]   = useState([]);
  const [loading, setLoad]   = useState(true);
  const [toggling,setTog]    = useState({});

  const fetchJobs = useCallback(async () => {
    setLoad(true);
    try { const { data } = await api.get('/jobs/mine'); setJobs(data); }
    catch {}
    finally { setLoad(false); }
  }, []);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const toggleActive = async (job, e) => {
    e.stopPropagation();
    setTog(p => ({ ...p, [job._id]: true }));
    try {
      await api.patch(`/jobs/${job._id}`, { isActive: !job.isActive });
      toast.success(job.isActive ? 'Job closed' : 'Job reopened');
      fetchJobs();
    } catch { toast.error('Failed'); }
    finally { setTog(p => ({ ...p, [job._id]: false })); }
  };

  const deleteJob = async (job, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${job.title}"?`)) return;
    try { await api.delete(`/jobs/${job._id}`); toast.success('Job deleted'); fetchJobs(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <>
      <Navbar />
      <div className="app-bg">
        <div className="container page-enter" style={{ position:'relative', zIndex:1 }}>

          {/* Header */}
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end',
            flexWrap:'wrap', gap:'0.75rem', marginBottom:'1.75rem' }}>
            <div>
              <p className="section-label">RECRUITER</p>
              <h1 className="section-heading">My job posts</h1>
            </div>
            <Link to="/client/post-job" className="hl-btn hl-btn-primary"
              style={{ padding:'0.65rem 1.4rem', fontSize:'0.875rem' }}>
              + New post
            </Link>
          </div>

          {/* Skeleton */}
          {loading && (
            <div className="job-grid">
              {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height:160 }} />)}
            </div>
          )}

          {/* Empty */}
          {!loading && jobs.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon-wrap">📋</div>
              <p style={{ fontWeight:700, marginBottom:'0.4rem' }}>No job posts yet</p>
              <p style={{ color:'var(--muted)', fontSize:'0.875rem', marginBottom:'1rem' }}>
                Create your first job posting to start receiving applications
              </p>
              <Link to="/client/post-job" className="hl-btn hl-btn-primary"
                style={{ display:'inline-flex', padding:'0.65rem 1.5rem', fontSize:'0.875rem' }}>
                + Post a Job
              </Link>
            </div>
          )}

          {/* Jobs grid */}
          {!loading && jobs.length > 0 && (
            <div className="job-grid">
              {jobs.map(job => (
                <div key={job._id} className="job-card-hl"
                  onClick={() => navigate(`/client/job/${job._id}`)}>
                  {/* Title + status */}
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:'0.5rem' }}>
                    <div style={{ flex:1 }}>
                      <h3 style={{ fontWeight:800, fontSize:'0.97rem', lineHeight:1.3 }}>{job.title}</h3>
                      <p style={{ color:'var(--muted)', fontSize:'0.8rem', marginTop:'0.15rem' }}>{job.department}</p>
                    </div>
                    <span className={`status-pill ${job.isActive?'status-active':'status-closed'}`}>
                      {job.isActive ? 'Active' : 'Closed'}
                    </span>
                  </div>

                  {/* Meta */}
                  <div className="job-meta">
                    {job.location && <span className="job-meta-item">📍 {job.location}</span>}
                    {job.jobType  && <span className="job-meta-item">🗂 {job.jobType}</span>}
                  </div>

                  {/* Actions */}
                  <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', marginTop:'auto' }}
                    onClick={e => e.stopPropagation()}>
                    <button className="hl-btn hl-btn-primary"
                      style={{ padding:'0.45rem 1rem', fontSize:'0.78rem', flex:1 }}
                      onClick={() => navigate(`/client/job/${job._id}`)}>
                      👥 Applicants
                    </button>
                    <button className="hl-btn hl-btn-ghost"
                      style={{ padding:'0.45rem 0.85rem', fontSize:'0.78rem', flex:1 }}
                      disabled={toggling[job._id]}
                      onClick={e => toggleActive(job, e)}>
                      {job.isActive ? '⊘ Close' : '↩ Reopen'}
                    </button>
                    <button className="hl-btn-icon" onClick={e => deleteJob(job, e)}
                      title="Delete" style={{ flexShrink:0 }}>
                      🗑
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}