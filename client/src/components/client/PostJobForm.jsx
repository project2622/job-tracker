import React, { useState } from 'react';
import SkillTagInput from '../user/SkillTagInput';
import { useToast } from '../../context/ToastContext';
import api from '../../api/axios';

export default function PostJobForm({ onSuccess }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '', department: '', location: '', jobType: 'full-time',
    description: '', experienceLevel: 'mid', salary: '', deadline: '',
  });
  const [requiredSkills,   setReqSkills]  = useState([]);
  const [niceToHaveSkills, setNiceSkills] = useState([]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.department || !form.description) {
      toast.error('Title, department and description are required'); return;
    }
    if (requiredSkills.length === 0) {
      toast.error('Add at least one required skill'); return;
    }
    setSaving(true);
    try {
      await api.post('/jobs', { ...form, requiredSkills, niceToHaveSkills });
      toast.success('Job posted successfully! 🎉');
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post job');
    } finally { setSaving(false); }
  };

  const inp = {
    width:'100%', padding:'0.72rem 1rem',
    background:'rgba(255,255,255,0.04)',
    border:'1px solid var(--border)',
    borderRadius:'var(--radius-sm)',
    color:'var(--text)', fontSize:'0.9rem',
    outline:'none', fontFamily:'inherit',
    transition:'all 0.2s', colorScheme:'dark',
  };

  const Field = ({ label, children }) => (
    <div>
      <label className="label-dark">{label}</label>
      {children}
    </div>
  );

  return (
    <div style={{
      background:'var(--card-bg)',
      border:'1px solid var(--card-border)',
      borderRadius:'var(--radius-xl)',
      overflow:'hidden',
      marginBottom:'1.5rem',
    }}>
      {/* Header */}
      <div style={{
        padding:'1.25rem 1.75rem',
        background:'linear-gradient(135deg, rgba(139,92,246,0.14) 0%, rgba(79,142,247,0.1) 100%)',
        borderBottom:'1px solid var(--card-border)',
      }}>
        <h3 style={{ fontSize:'1.1rem', fontWeight:800 }}>📋 Post New Job</h3>
        <p style={{ color:'var(--muted)', fontSize:'0.83rem', marginTop:'0.2rem' }}>
          Fill in the details — your posting will be visible to all job seekers
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ padding:'1.75rem' }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem', marginBottom:'1rem' }}>
          <Field label="Job Title *">
            <input value={form.title} onChange={e=>set('title',e.target.value)}
              placeholder="e.g. Full Stack Developer" style={inp} required
              onFocus={e=>e.target.style.borderColor='var(--purple)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'} />
          </Field>
          <Field label="Department *">
            <input value={form.department} onChange={e=>set('department',e.target.value)}
              placeholder="e.g. Engineering" style={inp} required
              onFocus={e=>e.target.style.borderColor='var(--purple)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'} />
          </Field>
          <Field label="Location">
            <input value={form.location} onChange={e=>set('location',e.target.value)}
              placeholder="e.g. Hyderabad / Remote" style={inp}
              onFocus={e=>e.target.style.borderColor='var(--purple)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'} />
          </Field>
          <Field label="Salary">
            <input value={form.salary} onChange={e=>set('salary',e.target.value)}
              placeholder="e.g. ₹8-12 LPA" style={inp}
              onFocus={e=>e.target.style.borderColor='var(--purple)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'} />
          </Field>
          <Field label="Job Type">
            <select value={form.jobType} onChange={e=>set('jobType',e.target.value)} style={inp}
              onFocus={e=>e.target.style.borderColor='var(--purple)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'}>
              <option value="full-time">Full-Time</option>
              <option value="part-time">Part-Time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
            </select>
          </Field>
          <Field label="Experience Level">
            <select value={form.experienceLevel} onChange={e=>set('experienceLevel',e.target.value)} style={inp}
              onFocus={e=>e.target.style.borderColor='var(--purple)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'}>
              <option value="entry">Entry Level</option>
              <option value="mid">Mid Level</option>
              <option value="senior">Senior Level</option>
            </select>
          </Field>
        </div>

        {/* Deadline — full width with proper date styling */}
        <div style={{ marginBottom:'1rem' }}>
          <Field label="Application Deadline">
            <input type="date" value={form.deadline}
              min={new Date().toISOString().slice(0,10)}
              onChange={e=>set('deadline',e.target.value)}
              style={{ ...inp, cursor:'pointer' }}
              onFocus={e=>e.target.style.borderColor='var(--purple)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'} />
          </Field>
        </div>

        {/* Description */}
        <div style={{ marginBottom:'1rem' }}>
          <Field label="Job Description *">
            <textarea value={form.description} onChange={e=>set('description',e.target.value)}
              placeholder="Describe the role, responsibilities, company culture, benefits..."
              rows={4} style={{ ...inp, resize:'vertical', lineHeight:1.6 }} required
              onFocus={e=>e.target.style.borderColor='var(--purple)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'} />
          </Field>
        </div>

        {/* Skills */}
        <div style={{ marginBottom:'1rem' }}>
          <label className="label-dark">Required Skills * (used for ATS scoring)</label>
          <SkillTagInput skills={requiredSkills} onChange={setReqSkills}
            placeholder="Add required skills (e.g. React, Node.js)..." />
        </div>
        <div style={{ marginBottom:'1.5rem' }}>
          <label className="label-dark">Nice-to-Have Skills</label>
          <SkillTagInput skills={niceToHaveSkills} onChange={setNiceSkills}
            placeholder="Add bonus skills..." />
        </div>

        <div style={{ display:'flex', gap:'0.75rem' }}>
          <button type="submit" className="btn-purple" disabled={saving}
            style={{ padding:'0.75rem 2rem' }}>
            {saving
              ? <span style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
                  <span style={{ width:16,height:16,border:'2px solid rgba(255,255,255,0.3)',
                    borderTop:'2px solid #fff',borderRadius:'50%',
                    display:'inline-block',animation:'spin 0.8s linear infinite' }} />
                  Posting…
                </span>
              : '🚀 Post Job'}
          </button>
        </div>
      </form>
    </div>
  );
}