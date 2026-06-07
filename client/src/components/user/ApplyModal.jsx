import React, { useState, useRef } from 'react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function ApplyModal({ job, onClose, onSuccess }) {
  const toast = useToast();
  const [cover,    setCover]   = useState('');
  const [summary,  setSummary] = useState('');
  const [file,     setFile]    = useState(null);
  const [loading,  setLoad]    = useState(false);
  const [progress, setProgress]= useState(0);
  const fileRef = useRef();

  const handleFile = (f) => {
    if (!f) return;
    const ext  = f.name.split('.').pop().toLowerCase();
    const allowed = ['pdf','doc','docx'];
    if (!allowed.includes(ext)) { toast.error('Only PDF, DOC, DOCX files allowed.'); return; }
    if (f.size > 5 * 1024 * 1024) { toast.error('File must be under 5MB.'); return; }
    setFile(f);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cover.trim())   { toast.error('Cover Letter is required'); return; }
    if (!summary.trim()) { toast.error('Resume Summary is required'); return; }
    if (!file)           { toast.error('Resume file is required'); return; }

    setLoad(true); setProgress(0);
    try {
      const fd = new FormData();
      fd.append('jobId',          job._id);
      fd.append('coverLetter',    cover.trim());
      fd.append('resumeSummary',  summary.trim());
      fd.append('resume',         file);

      await api.post('/applications', fd, {
        headers: { 'Content-Type':'multipart/form-data' },
        onUploadProgress: (e) => setProgress(Math.round((e.loaded * 100) / e.total)),
      });

      setProgress(100);
      toast.success(`Applied to "${job.title}"! 🎉`);
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Application failed');
      setProgress(0);
    } finally { setLoad(false); }
  };

  const ta = {
    width:'100%', padding:'0.75rem 1rem',
    background:'var(--bg-card2)', border:'1.5px solid var(--border)',
    borderRadius:12, color:'var(--text)', fontSize:'0.88rem',
    outline:'none', fontFamily:'inherit', transition:'all 0.2s', resize:'vertical', lineHeight:1.6,
  };
  const focus = e => { e.target.style.borderColor='var(--accent)'; e.target.style.boxShadow='0 0 0 3px rgba(124,58,237,0.12)'; };
  const blur  = e => { e.target.style.borderColor='var(--border)';  e.target.style.boxShadow='none'; };

  return (
    <div className="hl-overlay" onClick={onClose}>
      <div className="hl-modal" onClick={e => e.stopPropagation()}>
        <div style={{ padding:'1.75rem' }}>

          {/* Header */}
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'1.5rem' }}>
            <div>
              <h3 style={{ fontWeight:800, fontSize:'1.15rem' }}>Apply for Position</h3>
              <p style={{ color:'var(--muted)', fontSize:'0.83rem', marginTop:'0.2rem' }}>
                {job.title} · {job.client?.company || job.company}
              </p>
            </div>
            <button onClick={onClose} style={{
              width:30, height:30, borderRadius:'50%', border:'1.5px solid var(--border)',
              background:'transparent', cursor:'pointer', color:'var(--muted)', fontSize:'0.85rem',
              display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s' }}>✕</button>
          </div>

          {/* Required skills */}
          {job.requiredSkills?.length > 0 && (
            <div style={{ background:'rgba(124,58,237,0.06)', border:'1px solid rgba(124,58,237,0.18)',
              borderRadius:10, padding:'0.75rem 1rem', marginBottom:'1.25rem' }}>
              <p style={{ fontSize:'0.7rem', fontWeight:800, color:'var(--accent)',
                textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:'0.4rem' }}>Required Skills</p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:'0.3rem' }}>
                {job.requiredSkills.map(s => <span key={s} className="skill-chip" style={{ fontSize:'0.7rem' }}>{s}</span>)}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            <div>
              <label className="hl-label">Cover Letter <span style={{ color:'#ef4444' }}>*</span></label>
              <textarea required style={{ ...ta, minHeight:90 }} value={cover}
                onChange={e => setCover(e.target.value)} onFocus={focus} onBlur={blur}
                placeholder="Why you're a great fit for this role..." />
            </div>

            <div>
              <label className="hl-label">Resume Summary <span style={{ color:'#ef4444' }}>*</span></label>
              <textarea required style={{ ...ta, minHeight:70 }} value={summary}
                onChange={e => setSummary(e.target.value)} onFocus={focus} onBlur={blur}
                placeholder="Key achievements and experience relevant to this role..." />
              <p style={{ fontSize:'0.7rem', color:'var(--muted)', marginTop:'0.25rem' }}>
                Helps the ATS engine match your skills to job requirements
              </p>
            </div>

            {/* File upload with progress */}
            <div>
              <label className="hl-label">Resume File <span style={{ color:'#ef4444' }}>*</span></label>
              <div onClick={() => fileRef.current?.click()}
                style={{ border:`1.5px dashed ${file?'rgba(16,185,129,0.4)':'var(--border2)'}`,
                  borderRadius:12, padding:'1.1rem', textAlign:'center', cursor:'pointer',
                  background: file?'rgba(16,185,129,0.05)':'transparent', transition:'all 0.2s' }}>
                <p style={{ fontSize:'1.4rem', marginBottom:'0.3rem' }}>{file ? '✅' : '📎'}</p>
                {file ? (
                  <>
                    <p style={{ fontWeight:700, fontSize:'0.83rem', color:'#34D399' }}>{file.name}</p>
                    <p style={{ fontSize:'0.72rem', color:'var(--muted)', marginTop:'0.15rem' }}>
                      {(file.size/1024/1024).toFixed(2)} MB · Click to replace
                    </p>
                  </>
                ) : (
                  <>
                    <p style={{ fontWeight:600, fontSize:'0.85rem', color:'var(--text2)' }}>Click to upload resume</p>
                    <p style={{ fontSize:'0.72rem', color:'var(--muted)', marginTop:'0.15rem' }}>PDF, DOC, DOCX · Max 5MB</p>
                  </>
                )}
              </div>
              <input ref={fileRef} type="file" accept=".pdf,.doc,.docx"
                style={{ display:'none' }} onChange={e => handleFile(e.target.files[0])} />

              {/* Upload progress bar */}
              {loading && progress > 0 && (
                <div style={{ marginTop:'0.6rem' }}>
                  <div className="upload-progress-wrap">
                    <div className="upload-progress-bar" style={{ width:`${progress}%` }} />
                  </div>
                  <p style={{ fontSize:'0.7rem', color:'var(--muted)', marginTop:'0.25rem' }}>
                    Uploading… {progress}%
                  </p>
                </div>
              )}
            </div>

            <div style={{ display:'flex', gap:'0.75rem', marginTop:'0.25rem' }}>
              <button type="submit" className="hl-btn hl-btn-primary" disabled={loading}
                style={{ flex:1, padding:'0.8rem' }}>
                {loading ? <><span className="spinner" /> Submitting…</> : '🚀 Submit Application'}
              </button>
              <button type="button" className="hl-btn hl-btn-ghost" onClick={onClose}
                style={{ padding:'0.8rem 1.25rem' }}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}