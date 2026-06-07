import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';

const strengthOf = pw => {
  if (!pw) return { s:0, label:'', color:'' };
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[a-z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~]/.test(pw)) s++;
  const m = [
    { label:'Very Weak', color:'#EF4444' }, { label:'Weak', color:'#F97316' },
    { label:'Fair', color:'#F59E0B' }, { label:'Good', color:'#10B981' },
    { label:'Strong', color:'#10B981' }, { label:'Very Strong', color:'#06D6A0' },
  ];
  return { s, ...m[s] };
};

export default function RegisterPage() {
  const [role,     setRole]    = useState('user');
  const [name,     setName]    = useState('');
  const [email,    setEmail]   = useState('');
  const [password, setPass]    = useState('');
  const [company,  setCompany] = useState('');
  const [website,  setWebsite] = useState('');
  const [skills,   setSkills]  = useState('');
  const [headline, setHeadline]= useState('');
  const [showPw,   setShowPw]  = useState(false);
  const [loading,  setLoading] = useState(false);
  const toast = useToast();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const str = strengthOf(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (str.s < 4) { toast.error('Password is too weak. Add uppercase, number & special character.'); return; }
    setLoading(true);
    try {
      const skillArr = skills.split(',').map(s => s.trim()).filter(Boolean);
      const payload = {
        name, email, password, role,
        ...(role === 'client' ? { company, companyWebsite: website } : { skills: skillArr, resumeHeadline: headline }),
      };
      const { data } = await api.post('/auth/register', payload);
      // Backend now sends OTP — redirect to verify page
      toast.success('Verification code sent to your email! 📧');
      navigate('/verify-account', { state: { email: data.email } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', padding:'2rem 1rem', position:'relative', overflow:'hidden' }}>
      <div style={{ position:'fixed', width:500, height:500, borderRadius:'50%',
        background:'radial-gradient(circle,rgba(124,58,237,0.1) 0%,transparent 70%)',
        top:-150, right:-150, pointerEvents:'none' }} />
      <button className="theme-toggle" onClick={toggle}
        style={{ position:'absolute', top:'1.25rem', right:'1.25rem', zIndex:10 }}>
        {theme==='dark' ? '☀️' : '🌙'}
      </button>

      <div style={{ display:'flex', alignItems:'center', gap:'0.6rem', marginBottom:'2rem' }}>
        <div style={{ width:38, height:38, borderRadius:'50%', background:'linear-gradient(135deg,#7C3AED,#A855F7)',
          display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.1rem', boxShadow:'0 0 16px rgba(124,58,237,0.5)' }}>✦</div>
        <span style={{ fontWeight:800, fontSize:'1.15rem', color:'var(--text)' }}>JobTracker Pro</span>
      </div>

      <div className="auth-page-card">
        <h2 style={{ fontSize:'1.6rem', fontWeight:800, marginBottom:'0.25rem' }}>Create your account</h2>
        <p style={{ color:'var(--muted)', fontSize:'0.875rem', marginBottom:'1.5rem' }}>Join JobTracker Pro in seconds.</p>

        <div className="role-toggle-wrap">
          <button type="button" className={`role-toggle-btn${role==='user'?' active':''}`} onClick={() => setRole('user')}>Job Seeker</button>
          <button type="button" className={`role-toggle-btn${role==='client'?' active':''}`} onClick={() => setRole('client')}>Recruiter</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          {[
            { label:'Name', icon:'👤', val:name, set:setName, placeholder:'Your full name', type:'text', req:true },
            { label:'Email', icon:'✉', val:email, set:setEmail, placeholder:'you@email.com', type:'email', req:true },
          ].map(f => (
            <div key={f.label}>
              <p className="hl-label">{f.label}</p>
              <div className="hl-input-wrap">
                <span className="hl-input-icon">{f.icon}</span>
                <input className="hl-input" type={f.type} value={f.val} onChange={e => f.set(e.target.value)}
                  placeholder={f.placeholder} required={f.req} />
              </div>
            </div>
          ))}

          <div>
            <p className="hl-label">Password</p>
            <div className="hl-input-wrap">
              <span className="hl-input-icon">🔒</span>
              <input className="hl-input" type={showPw?'text':'password'} value={password}
                onChange={e => setPass(e.target.value)} placeholder="Min 8 chars + special char"
                required style={{ paddingRight:'3rem' }} />
              <button type="button" className="hl-input-icon-right" onClick={() => setShowPw(v => !v)}>
                {showPw?'🙈':'👁️'}
              </button>
            </div>
            {password && (
              <div style={{ marginTop:'0.4rem' }}>
                <div className="pw-bar" style={{ width:`${(str.s/5)*100}%`, background:str.color }} />
                <p style={{ fontSize:'0.7rem', color:str.color, marginTop:'0.2rem', fontWeight:600 }}>{str.label}</p>
              </div>
            )}
          </div>

          {role === 'client' && <>
            <div>
              <p className="hl-label">Company</p>
              <div className="hl-input-wrap">
                <span className="hl-input-icon">🏢</span>
                <input className="hl-input" value={company} onChange={e => setCompany(e.target.value)} placeholder="Acme Inc." required />
              </div>
            </div>
            <div>
              <p className="hl-label">Company Website</p>
              <div className="hl-input-wrap">
                <span className="hl-input-icon">🌐</span>
                <input className="hl-input" value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://acme.com" />
              </div>
            </div>
          </>}
          {role === 'user' && <>
            <div>
              <p className="hl-label">Headline</p>
              <div className="hl-input-wrap">
                <span className="hl-input-icon">🏷</span>
                <input className="hl-input" value={headline} onChange={e => setHeadline(e.target.value)} placeholder="Senior React Engineer" />
              </div>
            </div>
            <div>
              <p className="hl-label">Skills (comma-separated)</p>
              <div className="hl-input-wrap">
                <span className="hl-input-icon">🏷</span>
                <input className="hl-input" value={skills} onChange={e => setSkills(e.target.value)} placeholder="react, typescript, node" />
              </div>
            </div>
          </>}

          <button type="submit" className="hl-btn hl-btn-primary"
            disabled={loading} style={{ width:'100%', padding:'0.82rem', marginTop:'0.25rem', fontSize:'0.95rem' }}>
            {loading ? <><span className="spinner" /> Sending OTP…</> : 'Continue →'}
          </button>
        </form>

        <p style={{ textAlign:'center', marginTop:'1.5rem', fontSize:'0.875rem', color:'var(--muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color:'var(--text)', fontWeight:700, textDecoration:'none' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}