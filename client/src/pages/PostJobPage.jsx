import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

export default function PostJobPage() {
  const { user } = useAuth();
  const toast    = useToast();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '', department: '', location: '',
    jobType: 'full-time', experienceLevel: 'mid',
    salary: '', deadline: '', description: '',
  });
  const [requiredSkills,   setReq]  = useState('');
  const [niceToHaveSkills, setNice] = useState('');

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.department || !form.description) {
      toast.error('Title, department and description are required'); return;
    }
    const req = requiredSkills.split(',').map(s=>s.trim()).filter(Boolean);
    if (!req.length) { toast.error('Add at least one required skill'); return; }
    setSaving(true);
    try {
      await api.post('/jobs', {
        ...form,
        requiredSkills: req,
        niceToHaveSkills: niceToHaveSkills.split(',').map(s=>s.trim()).filter(Boolean),
      });
      toast.success('Job posted successfully! 🎉');
      navigate('/client');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to post job'); }
    finally { setSaving(false); }
  };

  const inp = {
    width:'100%', padding:'0.75rem 1rem',
    background:'var(--bg-card2)', border:'1.5px solid var(--border)',
    borderRadius:9999, color:'var(--text)', fontSize:'0.88rem',
    outline:'none', fontFamily:'inherit', transition:'all 0.2s',
    colorScheme:'dark',
  };
  const inpSq = { ...inp, borderRadius:12 };
  const focus = e => { e.target.style.borderColor='var(--accent)'; e.target.style.boxShadow='0 0 0 3px rgba(124,58,237,0.12)'; };
  const blur  = e => { e.target.style.borderColor='var(--border)'; e.target.style.boxShadow='none'; };

  return (
    <>
      <Navbar />
      <div className="app-bg">
        <div className="container page-enter" style={{ maxWidth:780, position:'relative', zIndex:1 }}>

          {/* Header */}
          <div style={{ marginBottom:'1.75rem' }}>
            <div style={{ display:'inline-flex', alignItems:'center', gap:'0.4rem',
              padding:'0.25rem 0.75rem', borderRadius:9999, fontSize:'0.72rem', fontWeight:700,
              background:'rgba(124,58,237,0.1)', color:'#C4B5FD',
              border:'1px solid rgba(124,58,237,0.25)', marginBottom:'0.75rem' }}>
              🗂 New posting
            </div>
            <h1 className="section-heading">Post a job</h1>
            <p className="section-sub">Sharp skill lists yield sharper ATS scores.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="hl-card" style={{ padding:'2rem' }}>
              {/* Row 1: Title + Department */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.25rem', marginBottom:'1.25rem' }}>
                <div>
                  <label className="hl-label">Title *</label>
                  <input style={inp} value={form.title} onChange={e=>set('title',e.target.value)}
                    required onFocus={focus} onBlur={blur} />
                </div>
                <div>
                  <label className="hl-label">Department *</label>
                  <input style={inp} value={form.department} onChange={e=>set('department',e.target.value)}
                    required onFocus={focus} onBlur={blur} />
                </div>
              </div>

              {/* Row 2: Company + Location */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.25rem', marginBottom:'1.25rem' }}>
                <div>
                  <label className="hl-label">Company *</label>
                  <input style={inp} value={user?.company || ''} readOnly
                    style={{ ...inp, opacity:0.7, cursor:'not-allowed' }} />
                </div>
                <div>
                  <label className="hl-label">Location</label>
                  <input style={inp} value={form.location} onChange={e=>set('location',e.target.value)}
                    placeholder="Remote · Global" onFocus={focus} onBlur={blur} />
                </div>
              </div>

              {/* Row 3: Job Type + Experience */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.25rem', marginBottom:'1.25rem' }}>
                <div>
                  <label className="hl-label">Job Type</label>
                  <select style={inp} value={form.jobType} onChange={e=>set('jobType',e.target.value)}
                    onFocus={focus} onBlur={blur}>
                    <option value="full-time">Full-Time</option>
                    <option value="part-time">Part-Time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>
                <div>
                  <label className="hl-label">Experience Level</label>
                  <select style={inp} value={form.experienceLevel} onChange={e=>set('experienceLevel',e.target.value)}
                    onFocus={focus} onBlur={blur}>
                    <option value="entry">Entry</option>
                    <option value="mid">Mid</option>
                    <option value="senior">Senior</option>
                  </select>
                </div>
              </div>

              {/* Row 4: Salary + Deadline */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.25rem', marginBottom:'1.25rem' }}>
                <div>
                  <label className="hl-label">Salary</label>
                  <input style={inp} value={form.salary} onChange={e=>set('salary',e.target.value)}
                    placeholder="$120k - $150k" onFocus={focus} onBlur={blur} />
                </div>
                <div>
                  <label className="hl-label">Deadline</label>
                  <input type="date" style={inp} value={form.deadline}
                    min={new Date().toISOString().slice(0,10)}
                    onChange={e=>set('deadline',e.target.value)} onFocus={focus} onBlur={blur} />
                </div>
              </div>

              {/* Description */}
              <div style={{ marginBottom:'1.25rem' }}>
                <label className="hl-label">Description *</label>
                <textarea style={{ ...inpSq, borderRadius:14, resize:'vertical', lineHeight:1.6, minHeight:120 }}
                  value={form.description} onChange={e=>set('description',e.target.value)}
                  required onFocus={focus} onBlur={blur} />
              </div>

              {/* Required Skills */}
              <div style={{ marginBottom:'1.25rem' }}>
                <label className="hl-label">Required Skills * (comma-separated)</label>
                <input style={inp} value={requiredSkills} onChange={e=>setReq(e.target.value)}
                  placeholder="React, TypeScript, Node.js" onFocus={focus} onBlur={blur} />
                <p style={{ fontSize:'0.7rem', color:'var(--muted)', marginTop:'0.3rem' }}>Used for ATS scoring</p>
              </div>

              {/* Nice-to-have */}
              <div style={{ marginBottom:'1.75rem' }}>
                <label className="hl-label">Nice-to-Have Skills (comma-separated)</label>
                <input style={inp} value={niceToHaveSkills} onChange={e=>setNice(e.target.value)}
                  placeholder="Docker, AWS, GraphQL" onFocus={focus} onBlur={blur} />
              </div>

              {/* Actions */}
              <div style={{ display:'flex', gap:'0.75rem' }}>
                <button type="submit" className="hl-btn hl-btn-primary"
                  disabled={saving} style={{ padding:'0.82rem 2.5rem', fontSize:'0.9rem' }}>
                  {saving ? <><span className="spinner" /> Posting…</> : '🚀 Post Job'}
                </button>
                <button type="button" className="hl-btn hl-btn-ghost"
                  onClick={() => navigate('/client')} style={{ padding:'0.82rem 1.5rem' }}>
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}