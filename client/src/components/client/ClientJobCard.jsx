import React, { useState } from 'react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function ClientJobCard({ job, onViewApplicants, onRefresh }) {
  const toast = useToast();
  const [toggling, setToggling] = useState(false);

  const toggleActive = async (e) => {
    e.stopPropagation();
    setToggling(true);
    try {
      await api.patch(`/jobs/${job._id}`, { isActive: !job.isActive });
      toast.success(job.isActive ? 'Job closed' : 'Job reopened');
      onRefresh();
    } catch { toast.error('Failed to update job'); }
    finally { setToggling(false); }
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${job.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/jobs/${job._id}`);
      toast.success('Job deleted');
      onRefresh();
    } catch { toast.error('Failed to delete job'); }
  };

  return (
    <div className="glass-card card-hover" style={{
      padding:'1.5rem 1.75rem',
      borderLeft:`4px solid ${job.isActive ? 'var(--purple)' : 'var(--muted)'}`,
      opacity: job.isActive ? 1 : 0.7,
      cursor:'pointer',
    }} onClick={onViewApplicants}>

      <div style={{ display:'flex', justifyContent:'space-between',
        alignItems:'flex-start', gap:'0.75rem', flexWrap:'wrap' }}>
        <div style={{ flex:1 }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.6rem', flexWrap:'wrap' }}>
            <h3 style={{ fontSize:'1.05rem', fontWeight:800 }}>{job.title}</h3>
            <span className={`tag ${job.isActive ? 'tag-green' : 'tag-gray'}`}>
              {job.isActive ? '🟢 Active' : '🔒 Closed'}
            </span>
          </div>
          <p style={{ color:'var(--muted)', fontSize:'0.83rem', marginTop:'0.2rem' }}>
            {job.department} · {job.company}
            {job.location && ` · ${job.location}`} · {job.jobType}
          </p>
        </div>

        {/* Actions */}
        <div style={{ display:'flex', gap:'0.5rem', alignItems:'center', flexShrink:0 }}
          onClick={e => e.stopPropagation()}>
          <button className="btn-primary" onClick={onViewApplicants}
            style={{ fontSize:'0.8rem', padding:'0.45rem 0.95rem' }}>
            👥 View Applicants
          </button>
          <button onClick={toggleActive} disabled={toggling}
            className="btn-secondary"
            style={{ fontSize:'0.8rem', padding:'0.45rem 0.85rem' }}>
            {job.isActive ? '🔒 Close' : '🔓 Reopen'}
          </button>
          <button onClick={handleDelete}
            className="btn-danger"
            style={{ fontSize:'0.8rem', padding:'0.45rem 0.75rem' }}>
            🗑️
          </button>
        </div>
      </div>

      {/* Skills */}
      {job.requiredSkills?.length > 0 && (
        <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem', marginTop:'0.75rem' }}>
          {job.requiredSkills.slice(0,5).map(s => (
            <span key={s} className="tag tag-blue" style={{ fontSize:'0.72rem' }}>{s}</span>
          ))}
          {job.requiredSkills.length > 5 && (
            <span className="tag tag-gray" style={{ fontSize:'0.72rem' }}>
              +{job.requiredSkills.length-5}
            </span>
          )}
        </div>
      )}

      {/* Footer */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
        marginTop:'0.85rem', flexWrap:'wrap', gap:'0.4rem' }}>
        <span style={{ fontSize:'0.75rem', color:'var(--muted)' }}>
          Posted {new Date(job.createdAt).toLocaleDateString('en-IN',{dateStyle:'medium'})}
          {job.deadline && (
            <span style={{ marginLeft:'0.6rem', color:'#FCD34D' }}>
              · Deadline: {new Date(job.deadline).toLocaleDateString('en-IN',{dateStyle:'medium'})}
            </span>
          )}
        </span>
        <span style={{ fontSize:'0.78rem', color:'var(--purple)', fontWeight:700 }}>
          Click to manage applicants →
        </span>
      </div>
    </div>
  );
}