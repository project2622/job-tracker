import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth }  from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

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

export default function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const toast    = useToast();
  const navigate = useNavigate();
  const fileRef  = useRef();
  const isClient = user?.role === 'client';

  const [saving,     setSaving]  = useState(false);
  const [avatarFile, setAF]      = useState(null);
  const [avatarPrev, setAP]      = useState(null);
  const [dragOver,   setDragOver]= useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [name,     setName]    = useState(user?.name || '');
  const [company,  setCompany] = useState(user?.company || '');
  const [website,  setWebsite] = useState(user?.companyWebsite || '');
  const [headline, setHeadline]= useState(user?.resumeHeadline || '');
  const [skills,   setSkills]  = useState((user?.skills || []).join(', '));

  const [curPw,   setCurPw]  = useState('');
  const [newPw,   setNewPw]  = useState('');
  const [confPw,  setConfPw] = useState('');
  const [pwSaving,setPwSave] = useState(false);
  const [showPw,  setShowPw] = useState({ c:false, n:false, cf:false });
  const str = strengthOf(newPw);

  const processAvatarFile = (f) => {
    if (!f) return;
    const allowed = ['image/png','image/jpeg','image/jpg','image/webp'];
    if (!allowed.includes(f.type)) { toast.error('Only PNG/JPG/JPEG/WEBP allowed.'); return; }
    if (f.size > 3 * 1024 * 1024)  { toast.error('Image must be under 3MB.'); return; }
    setAF(f);
    const r = new FileReader(); r.onload = () => setAP(r.result); r.readAsDataURL(f);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    processAvatarFile(f);
  }, []);

  const saveProfile = async () => {
    if (!name.trim()) { toast.error('Name is required'); return; }
    setSaving(true); setUploadProgress(0);
    try {
      if (avatarFile) {
        const fd = new FormData(); fd.append('avatar', avatarFile);
        await api.post('/auth/upload-avatar', fd, {
          headers: { 'Content-Type':'multipart/form-data' },
          onUploadProgress: (e) => setUploadProgress(Math.round((e.loaded * 100) / e.total)),
        });
        setUploadProgress(100);
      }
      const skillArr = skills.split(',').map(s => s.trim()).filter(Boolean);
      await api.patch('/auth/profile', {
        name,
        ...(isClient
          ? { company, companyWebsite: website }
          : { resumeHeadline: headline, skills: skillArr }),
      });
      await refreshUser();
      toast.success('Profile saved!');
      setAF(null); setAP(null); setUploadProgress(0);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const changePassword = async () => {
    if (!curPw || !newPw || !confPw) { toast.error('All fields are required'); return; }
    if (newPw !== confPw)            { toast.error('Passwords do not match'); return; }
    if (str.s < 4)                   { toast.error('Password is too weak'); return; }
    setPwSave(true);
    try {
      await api.patch('/auth/change-password', { currentPassword: curPw, newPassword: newPw });
      toast.success('Password changed! Signing you out…');
      setTimeout(() => { logout(); navigate('/login'); }, 1800);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setPwSave(false); }
  };

  const inp = {
    width:'100%', padding:'0.72rem 1rem',
    background:'var(--bg-card2)', border:'1.5px solid var(--border)',
    borderRadius:12, color:'var(--text)', fontSize:'0.9rem',
    outline:'none', fontFamily:'inherit', transition:'all 0.2s',
  };
  const focus = e => { e.target.style.borderColor='var(--accent)'; e.target.style.boxShadow='0 0 0 3px rgba(124,58,237,0.12)'; };
  const blur  = e => { e.target.style.borderColor='var(--border)';  e.target.style.boxShadow='none'; };

  const avatarSrc = avatarPrev || user?.avatar || null;

  return (
    <>
      <Navbar />
      <div className="app-bg">
        <div className="container page-enter" style={{ maxWidth:680, position:'relative', zIndex:1 }}>

          <div style={{ marginBottom:'1.5rem' }}>
            <p className="section-label">ACCOUNT</p>
            <h1 className="section-heading">Your profile</h1>
          </div>

          {/* Identity card with drag & drop avatar */}
          <div className="profile-identity-card">
            <div style={{ position:'relative', flexShrink:0 }}>
              <div
                className={`avatar-drop-zone${dragOver ? ' drag-over' : ''}`}
                style={{ width:80, height:80, padding:0, borderRadius:14, overflow:'hidden', position:'relative' }}
                onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                title="Click or drag to change avatar"
              >
                {avatarSrc
                  ? <img src={avatarSrc} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                  : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center',
                      justifyContent:'center', background:'linear-gradient(135deg,#7C3AED,#A855F7)' }}>
                      <span style={{ fontSize:'1.6rem' }}>👤</span>
                    </div>}
                <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.35)', display:'flex',
                  alignItems:'center', justifyContent:'center', opacity:0, transition:'opacity 0.2s',
                  borderRadius:14, fontSize:'1.3rem' }}
                  onMouseEnter={e => e.currentTarget.style.opacity=1}
                  onMouseLeave={e => e.currentTarget.style.opacity=0}>
                  📷
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/jpg,image/webp"
                style={{ display:'none' }} onChange={e => processAvatarFile(e.target.files[0])} />
            </div>
            <div style={{ flex:1 }}>
              <p style={{ fontWeight:800, fontSize:'1.05rem' }}>{user?.name}</p>
              <p style={{ color:'var(--muted)', fontSize:'0.83rem', marginTop:'0.1rem' }}>{user?.email}</p>
              <span className={`status-pill ${isClient?'role-client-pill':'role-user-pill'}`}
                style={{ marginTop:'0.4rem', display:'inline-block', fontSize:'0.68rem' }}>
                {isClient ? 'CLIENT' : 'USER'}
              </span>
              <p style={{ color:'var(--muted2)', fontSize:'0.72rem', marginTop:'0.35rem' }}>
                Click or drag image onto avatar to change · PNG/JPG/WEBP · max 3MB
              </p>
            </div>
          </div>

          {/* Upload progress */}
          {saving && avatarFile && uploadProgress > 0 && uploadProgress < 100 && (
            <div style={{ marginBottom:'0.75rem' }}>
              <div className="upload-progress-wrap">
                <div className="upload-progress-bar" style={{ width:`${uploadProgress}%` }} />
              </div>
              <p style={{ fontSize:'0.72rem', color:'var(--muted)', marginTop:'0.3rem' }}>
                Uploading avatar… {uploadProgress}%
              </p>
            </div>
          )}

          {/* Profile form */}
          <div className="profile-form-card" style={{ marginBottom:'1rem' }}>
            <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <div>
                <label className="hl-label">Name</label>
                <input style={inp} value={name} onChange={e => setName(e.target.value)} onFocus={focus} onBlur={blur} />
              </div>

              {isClient ? <>
                <div>
                  <label className="hl-label">Company</label>
                  <input style={inp} value={company} onChange={e => setCompany(e.target.value)} onFocus={focus} onBlur={blur} />
                </div>
                <div>
                  <label className="hl-label">Company Website</label>
                  <input style={inp} value={website} onChange={e => setWebsite(e.target.value)}
                    placeholder="https://yourcompany.com" onFocus={focus} onBlur={blur} />
                </div>
              </> : <>
                <div>
                  <label className="hl-label">Headline</label>
                  <input style={inp} value={headline} onChange={e => setHeadline(e.target.value)}
                    placeholder="Senior Frontend Engineer · 6yrs" onFocus={focus} onBlur={blur} />
                </div>
                <div>
                  <label className="hl-label">Skills (comma-separated)</label>
                  <input style={inp} value={skills} onChange={e => setSkills(e.target.value)}
                    placeholder="React, TypeScript, Node.js" onFocus={focus} onBlur={blur} />
                  <p style={{ fontSize:'0.7rem', color:'var(--muted)', marginTop:'0.3rem' }}>
                    These update your ATS score on all applications
                  </p>
                </div>
              </>}

              <button className="hl-btn hl-btn-primary" onClick={saveProfile} disabled={saving}
                style={{ width:'100%', padding:'0.82rem' }}>
                {saving ? <><span className="spinner" /> Saving…</> : 'Save changes'}
              </button>
            </div>
          </div>

          {/* Password change */}
          <div className="profile-form-card">
            <p style={{ fontWeight:800, fontSize:'1rem', marginBottom:'1.25rem' }}>🔐 Change Password</p>
            <div style={{ background:'rgba(245,158,11,0.07)', border:'1px solid rgba(245,158,11,0.2)',
              borderRadius:10, padding:'0.7rem 1rem', marginBottom:'1.25rem',
              fontSize:'0.78rem', color:'#FCD34D', lineHeight:1.6 }}>
              Requirements: 8+ chars · uppercase · lowercase · number · special character · cannot reuse last 5 passwords
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              {[
                { label:'Current Password', val:curPw, set:setCurPw, key:'c' },
                { label:'New Password',     val:newPw, set:setNewPw, key:'n' },
                { label:'Confirm New',      val:confPw,set:setConfPw,key:'cf' },
              ].map(({ label, val, set, key }) => (
                <div key={key}>
                  <label className="hl-label">{label}</label>
                  <div style={{ position:'relative' }}>
                    <input style={{ ...inp, paddingRight:'2.75rem' }}
                      type={showPw[key] ? 'text' : 'password'}
                      value={val} onChange={e => set(e.target.value)}
                      placeholder="••••••••"
                      onFocus={focus} onBlur={blur} />
                    <button type="button" onClick={() => setShowPw(p => ({ ...p, [key]:!p[key] }))}
                      style={{ position:'absolute', right:'0.85rem', top:'50%', transform:'translateY(-50%)',
                        background:'none', border:'none', cursor:'pointer', fontSize:'0.9rem', color:'var(--muted)', padding:0 }}>
                      {showPw[key] ? '🙈' : '👁️'}
                    </button>
                  </div>
                  {key==='n' && newPw && (
                    <>
                      <div className="pw-bar" style={{ width:`${(str.s/5)*100}%`, background:str.color, marginTop:'0.4rem' }} />
                      <p style={{ fontSize:'0.7rem', color:str.color, marginTop:'0.2rem', fontWeight:600 }}>{str.label}</p>
                    </>
                  )}
                  {key==='cf' && confPw && confPw !== newPw && (
                    <p style={{ fontSize:'0.7rem', color:'var(--red)', marginTop:'0.25rem' }}>Passwords don't match</p>
                  )}
                </div>
              ))}
              <button className="hl-btn hl-btn-primary" onClick={changePassword} disabled={pwSaving}
                style={{ width:'100%', padding:'0.82rem' }}>
                {pwSaving ? <><span className="spinner" /> Changing…</> : 'Change Password'}
              </button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}