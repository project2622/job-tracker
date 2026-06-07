import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth }   from '../context/AuthContext';
import { useTheme }  from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import api from '../api/axios';

export default function Navbar() {
  const { user, logout }    = useAuth();
  const { theme, toggle }   = useTheme();
  const { socket }          = useSocket();
  const navigate            = useNavigate();
  const isClient = user?.role === 'client';
  const isAdmin  = user?.role === 'admin';

  const [notifOpen, setNotifOpen]       = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread]             = useState(user?.unreadNotifications || 0);
  const notifRef = useRef();

  // Close dropdown on outside click
  useEffect(() => {
    const h = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Real-time socket notification listener
  useEffect(() => {
    if (!socket) return;
    const handler = (notif) => {
      setNotifications(prev => [notif, ...prev].slice(0, 50));
      setUnread(prev => prev + 1);
    };
    socket.on('notification', handler);
    return () => socket.off('notification', handler);
  }, [socket]);

  const fetchNotifs = async () => {
    try {
      const { data } = await api.get('/auth/notifications');
      setNotifications(data);
      setUnread(data.filter(n => !n.read).length);
    } catch {}
  };

  const openNotif = () => { if (!notifOpen) fetchNotifs(); setNotifOpen(v => !v); };

  const markRead = async () => {
    await api.patch('/auth/notifications/read').catch(() => {});
    setNotifications(p => p.map(n => ({ ...n, read: true })));
    setUnread(0);
  };

  const handleLogout = () => { logout(); navigate('/login'); };
  const linkCls = ({ isActive }) => `hl-nav-link${isActive ? ' active' : ''}`;

  const userLinks   = [{ to:'/user', label:'Jobs' }, { to:'/user/tracker', label:'Applications' }, { to:'/profile', label:'Profile' }];
  const clientLinks = [{ to:'/client', label:'My Jobs' }, { to:'/client/post-job', label:'Post Job' }, { to:'/profile', label:'Profile' }];
  const adminLinks  = [{ to:'/admin', label:'Dashboard' }];
  const links = isAdmin ? adminLinks : isClient ? clientLinks : userLinks;

  return (
    <nav className="hl-nav">
      <NavLink to={isAdmin ? '/admin' : isClient ? '/client' : '/user'} className="hl-nav-brand">
        <div className="hl-nav-brand-icon">✦</div>
        JobTracker Pro
      </NavLink>

      <div className="hl-nav-links">
        {links.map(l => (
          <NavLink key={l.to} to={l.to} end={l.to==='/user'||l.to==='/client'||l.to==='/admin'} className={linkCls}>
            {l.label}
          </NavLink>
        ))}
      </div>

      <div className="hl-nav-right">
        <button className="theme-toggle" onClick={toggle} title={theme==='dark'?'Light mode':'Dark mode'}>
          {theme==='dark' ? '☀️' : '🌙'}
        </button>

        {/* Notification bell */}
        <div ref={notifRef} className="notif-wrap" style={{ position:'relative' }}>
          <button className="hl-nav-btn-icon" onClick={openNotif} title="Notifications">
            🔔
            {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
          </button>

          {notifOpen && (
            <div className="notif-panel">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                padding:'0.9rem 1rem', borderBottom:'1px solid var(--border)' }}>
                <span style={{ fontWeight:700, fontSize:'0.9rem' }}>Notifications</span>
                {unread > 0 && (
                  <button onClick={markRead} style={{ background:'none', border:'none',
                    fontSize:'0.72rem', color:'var(--accent)', cursor:'pointer', fontWeight:600 }}>
                    Mark all read
                  </button>
                )}
              </div>
              <div style={{ maxHeight:360, overflowY:'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding:'2rem', textAlign:'center', color:'var(--muted)', fontSize:'0.83rem' }}>
                    🔕 No notifications yet
                  </div>
                ) : notifications.map(n => (
                  <div key={n._id} className={`notif-item${!n.read?' unread':''}`}
                    onClick={() => { if (n.link) { navigate(n.link); setNotifOpen(false); } }}
                    style={{ cursor: n.link ? 'pointer' : 'default' }}>
                    <div style={{ display:'flex', gap:'0.5rem', alignItems:'flex-start' }}>
                      <span>{n.type==='application_received' ? '📥' : n.type==='status_changed' ? '🔔' : 'ℹ️'}</span>
                      <div style={{ flex:1 }}>
                        <p style={{ color:'var(--text)', lineHeight:1.4, marginBottom:'0.2rem', fontSize:'0.82rem' }}>{n.message}</p>
                        <p style={{ color:'var(--muted)', fontSize:'0.7rem' }}>
                          {new Date(n.createdAt).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'})}
                        </p>
                      </div>
                      {!n.read && <div style={{ width:7, height:7, borderRadius:'50%', background:'var(--accent)', flexShrink:0, marginTop:4 }} />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Avatar + logout */}
        <button onClick={handleLogout} className="hl-btn hl-btn-ghost"
          style={{ padding:'0.4rem 0.9rem', fontSize:'0.8rem' }}>
          Logout
        </button>
      </div>
    </nav>
  );
}