import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth }  from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function LoginPage() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const { login }  = useAuth();
  const { theme, toggle } = useTheme();
  const navigate   = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.user, data.token);
      if (data.user.role === 'admin')  return navigate('/admin');
      if (data.user.role === 'client') return navigate('/client');
      navigate('/user');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', padding:'2rem 1rem', position:'relative', overflow:'hidden' }}>
      <div style={{ position:'fixed', width:500, height:500, borderRadius:'50%',
        background:'radial-gradient(circle,rgba(124,58,237,0.1) 0%,transparent 70%)',
        top:-150, left:-150, pointerEvents:'none' }} />
      <div style={{ position:'fixed', width:400, height:400, borderRadius:'50%',
        background:'radial-gradient(circle,rgba(20,184,166,0.08) 0%,transparent 70%)',
        bottom:-100, right:-100, pointerEvents:'none' }} />

      <button className="theme-toggle" onClick={toggle}
        style={{ position:'absolute', top:'1.25rem', right:'1.25rem', zIndex:10 }}>
        {theme==='dark' ? '☀️' : '🌙'}
      </button>

      <div style={{ display:'flex', alignItems:'center', gap:'0.6rem', marginBottom:'2rem' }}>
        <div style={{ width:38, height:38, borderRadius:'50%', background:'linear-gradient(135deg,#7C3AED,#A855F7)',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:'1.1rem', boxShadow:'0 0 16px rgba(124,58,237,0.5)' }}>✦</div>
        <span style={{ fontWeight:800, fontSize:'1.15rem', color:'var(--text)' }}>JobTracker Pro</span>
      </div>

      <div className="auth-page-card">
        <h2 style={{ fontSize:'1.6rem', fontWeight:800, marginBottom:'0.35rem' }}>Welcome back</h2>
        <p style={{ color:'var(--muted)', fontSize:'0.875rem', marginBottom:'1.75rem' }}>
          Sign in to continue your hiring journey.
        </p>

        {error && (
          <div style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)',
            borderRadius:12, padding:'0.7rem 1rem', marginBottom:'1.25rem',
            fontSize:'0.83rem', color:'#FCA5A5', display:'flex', alignItems:'center', gap:'0.5rem' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          <div>
            <p className="hl-label">Email</p>
            <div className="hl-input-wrap">
              <span className="hl-input-icon">✉</span>
              <input className="hl-input" type="email" value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@email.com" required autoComplete="email" />
            </div>
          </div>

          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <p className="hl-label" style={{ margin:0 }}>Password</p>
              <Link to="/forgot-password"
                style={{ fontSize:'0.78rem', color:'var(--accent2)', textDecoration:'none', fontWeight:600 }}>
                Forgot Password?
              </Link>
            </div>
            <div className="hl-input-wrap" style={{ marginTop:'0.4rem' }}>
              <span className="hl-input-icon">🔒</span>
              <input className="hl-input" type={showPw ? 'text' : 'password'}
                value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" required autoComplete="current-password"
                style={{ paddingRight:'3rem' }} />
              <button type="button" className="hl-input-icon-right" onClick={() => setShowPw(v => !v)}>
                {showPw ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <button type="submit" className="hl-btn hl-btn-primary"
            disabled={loading} style={{ width:'100%', padding:'0.82rem', marginTop:'0.25rem', fontSize:'0.95rem' }}>
            {loading ? <><span className="spinner" /> Signing in…</> : 'Sign in →'}
          </button>
        </form>

        <p style={{ textAlign:'center', marginTop:'1.5rem', fontSize:'0.875rem', color:'var(--muted)' }}>
          New here?{' '}
          <Link to="/register" style={{ color:'var(--text)', fontWeight:700, textDecoration:'none' }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}