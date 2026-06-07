import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

const features = [
  { icon: '🎯', title: 'Smart Match', desc: 'Rank every active job for your profile using a transparent 100-point scoring engine.' },
  { icon: '📊', title: 'ATS Scoring', desc: 'Recruiters get instant strengths, gaps, and a recommendation per applicant.' },
  { icon: '📱', title: 'Mobile-first', desc: 'Thumb-friendly layouts, smooth transitions across every screen.' },
  { icon: '🔄', title: 'Full pipeline', desc: 'Applied → Shortlisted → Interview → Selected. With status notes.' },
  { icon: '🔒', title: 'Secure by design', desc: 'JWT auth, role-aware access for users and clients, file-validated uploads.' },
  { icon: '✨', title: 'Glassy & cinematic', desc: 'Premium gradients, glassmorphism, and motion that feels expensive.' },
];

export default function LandingPage() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="landing-bg">
      <div className="landing-orb-1" />
      <div className="landing-orb-2" />

      {/* Nav */}
      <nav className="landing-nav">
        <div style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
          <div style={{
            width:32, height:32, borderRadius:'50%',
            background:'linear-gradient(135deg,#7C3AED,#A855F7)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:'0.9rem',
            boxShadow:'0 0 14px rgba(124,58,237,0.5)',
          }}>✦</div>
          <span style={{ fontWeight:800, fontSize:'1.05rem', color:'var(--text)' }}>
            JobTracker Pro
          </span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
          <button className="theme-toggle" onClick={toggle} title="Toggle theme">
            {isDark ? '☀️' : '🌙'}
          </button>
          <Link to="/login" style={{ color:'var(--text2)', fontSize:'0.875rem', fontWeight:500 }}>
            Sign in
          </Link>
          <Link to="/register" className="hl-btn hl-btn-primary" style={{ padding:'0.55rem 1.25rem', fontSize:'0.875rem' }}>
            Get started →
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ textAlign:'center', padding:'5rem 2rem 3rem', position:'relative', zIndex:1 }}>
        <div className="hero-badge">
          <span className="dot" />
          Built-in ATS scoring · No external AI required
        </div>
        <h1>
          <span className="hero-title-white">Hire smarter.</span>
          <span className="hero-title-grad">Apply faster.</span>
        </h1>
        <p className="hero-sub">
          A cinematic, mobile-first job tracker with an instant ATS scoring
          engine that ranks every applicant — and every job — in real time.
        </p>
        <div style={{ display:'flex', justifyContent:'center', gap:'1rem', marginTop:'2.5rem', flexWrap:'wrap' }}>
          <Link to="/register" className="hl-btn hl-btn-primary" style={{ padding:'0.82rem 2rem', fontSize:'0.95rem' }}>
            Start free →
          </Link>
          <Link to="/login" className="hl-btn hl-btn-secondary" style={{ padding:'0.82rem 2rem', fontSize:'0.95rem' }}>
            I have an account
          </Link>
        </div>
      </div>

      {/* Browser Mockup */}
      <div style={{ padding:'0 2rem 4rem', position:'relative', zIndex:1 }}>
        <div className="mockup-browser">
          <div className="mockup-bar">
            <div className="mockup-dot" style={{ background:'#FF5F56' }} />
            <div className="mockup-dot" style={{ background:'#FFBD2E' }} />
            <div className="mockup-dot" style={{ background:'#27C93F' }} />
            <span className="mockup-url">jobtracker.app/applicants</span>
          </div>
          <div style={{ padding:'1.25rem', display:'flex', gap:'0.85rem', overflowX:'auto' }}>
            {[
              { name:'Avery J.', role:'Senior Frontend', score:92, color:'#10B981', w:92 },
              { name:'Mira K.',  role:'Full-stack Dev',  score:78, color:'#A855F7', w:78 },
              { name:'Theo R.',  role:'React Engineer',  score:64, color:'#F59E0B', w:64 },
            ].map(c => (
              <div key={c.name} className="mockup-card" style={{ flex:'1', minWidth:180 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'0.75rem' }}>
                  <div>
                    <div style={{ fontWeight:700, color:'#F0F6FC', fontSize:'0.95rem' }}>{c.name}</div>
                    <div style={{ fontSize:'0.75rem', color:'rgba(240,246,252,0.5)' }}>{c.role}</div>
                  </div>
                  <div className="mockup-score" style={{
                    background: `rgba(${c.color==='#10B981'?'16,185,129':c.color==='#A855F7'?'168,85,247':'245,158,11'},0.15)`,
                    color: c.color, border:`1px solid ${c.color}40`
                  }}>{c.score}</div>
                </div>
                <div className="ats-track">
                  <div className="ats-fill" style={{ width:`${c.w}%`, background:`linear-gradient(90deg, ${c.color}80, ${c.color})` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div style={{ padding:'0 2rem 6rem', position:'relative', zIndex:1 }}>
        <div style={{ maxWidth:960, margin:'0 auto' }}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'1rem' }}>
            {features.map(f => (
              <div key={f.title} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3 style={{ fontWeight:800, marginBottom:'0.5rem', fontSize:'1rem', color:'var(--text)' }}>{f.title}</h3>
                <p style={{ color:'var(--muted)', fontSize:'0.875rem', lineHeight:1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}