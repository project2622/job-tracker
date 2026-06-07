import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Pagination from '../components/Pagination';
import { useAuth }  from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

const LIMIT = 20;

const StatCard = ({ value, label, color='var(--accent)', icon }) => (
  <div className="admin-stat-card">
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
      <span style={{ fontSize:'1.6rem' }}>{icon}</span>
      <span style={{ fontSize:'0.68rem', fontWeight:800, textTransform:'uppercase',
        letterSpacing:'0.08em', color, background:`${color}18`,
        border:`1px solid ${color}33`, borderRadius:9999, padding:'2px 10px' }}>LIVE</span>
    </div>
    <div className="admin-stat-value" style={{ color }}>{value}</div>
    <div className="admin-stat-label">{label}</div>
  </div>
);

export default function AdminDashboard() {
  const { user }   = useAuth();
  const toast      = useToast();
  const navigate   = useNavigate();

  const [tab,       setTab]    = useState('overview');
  const [stats,     setStats]  = useState(null);
  const [users,     setUsers]  = useState([]);
  const [userSearch,setUSearch]= useState('');
  const [roleFilter,setRoleF]  = useState('');
  const [page,      setPage]   = useState(1);
  const [pagination,setPag]    = useState({ totalPages:1, totalItems:0 });
  const [loading,   setLoad]   = useState(true);
  const [analytics, setAnalytics]=useState(null);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data);
    } catch { toast.error('Could not load stats'); }
  }, []);

  const fetchUsers = useCallback(async (pg = 1) => {
    setLoad(true);
    try {
      const params = { page: pg, limit: LIMIT };
      if (userSearch) params.search = userSearch;
      if (roleFilter) params.role   = roleFilter;
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.users);
      setPag({ totalPages: data.totalPages, totalItems: data.totalItems });
      setPage(pg);
    } catch { toast.error('Could not load users'); }
    finally { setLoad(false); }
  }, [userSearch, roleFilter]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/analytics');
      setAnalytics(data);
    } catch {}
  }, []);

  useEffect(() => {
    fetchStats();
    fetchAnalytics();
  }, []);

  useEffect(() => {
    if (tab === 'users') fetchUsers(1);
  }, [tab, userSearch, roleFilter]);

  const handleToggleSuspend = async (userId, isSuspended) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/toggle-suspend`);
      toast.success(data.message);
      fetchUsers(page);
    } catch { toast.error('Action failed'); }
  };

  const handleDelete = async (userId, userName) => {
    if (!window.confirm(`Delete user "${userName}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      toast.success('User deleted.');
      fetchUsers(page);
      fetchStats();
    } catch { toast.error('Delete failed'); }
  };

  const TABS = [
    { k:'overview', label:'📊 Overview' },
    { k:'users',    label:'👥 Users' },
    { k:'analytics',label:'📈 Analytics' },
  ];

  return (
    <>
      <Navbar />
      <div className="app-bg">
        <div className="container page-enter" style={{ position:'relative', zIndex:1 }}>

          {/* Header */}
          <div style={{ marginBottom:'1.5rem' }}>
            <p className="section-label">ADMIN</p>
            <h1 className="section-heading">Admin Dashboard</h1>
            <p className="section-sub">Manage users, jobs, and platform health.</p>
          </div>

          {/* Tabs */}
          <div style={{ display:'flex', gap:'0.35rem', marginBottom:'1.5rem',
            background:'var(--bg-card2)', borderRadius:14, padding:'4px', width:'fit-content' }}>
            {TABS.map(t => (
              <button key={t.k} onClick={() => setTab(t.k)} style={{
                padding:'0.5rem 1.1rem', borderRadius:11, border:'none', cursor:'pointer',
                fontWeight:700, fontSize:'0.82rem', transition:'all 0.18s',
                background: tab===t.k ? 'var(--accent)' : 'transparent',
                color: tab===t.k ? '#fff' : 'var(--muted)',
              }}>{t.label}</button>
            ))}
          </div>

          {/* ── OVERVIEW ── */}
          {tab === 'overview' && stats && (
            <>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:'0.85rem', marginBottom:'1.5rem' }}>
                <StatCard value={stats.totalUsers}   label="Job Seekers"  icon="👤" color="#4F8EF7" />
                <StatCard value={stats.totalClients} label="Recruiters"   icon="🏢" color="#A855F7" />
                <StatCard value={stats.totalJobs}    label="Total Jobs"   icon="💼" color="#10B981" />
                <StatCard value={stats.activeJobs}   label="Active Jobs"  icon="✅" color="#06D6A0" />
                <StatCard value={stats.totalApps}    label="Applications" icon="📥" color="#F59E0B" />
                <StatCard value={stats.interviews}   label="Interviews"   icon="📅" color="#14B8A6" />
                <StatCard value={stats.offers}       label="Offers"       icon="🎉" color="#10B981" />
                <StatCard value={stats.rejections}   label="Rejections"   icon="✕"  color="#EF4444" />
              </div>

              {/* Registration growth */}
              {stats.growth?.length > 0 && (
                <div className="hl-card" style={{ padding:'1.25rem 1.5rem', marginBottom:'1rem' }}>
                  <p style={{ fontWeight:800, fontSize:'0.9rem', marginBottom:'1rem' }}>📈 Registrations — Last 7 Days</p>
                  <div style={{ display:'flex', alignItems:'flex-end', gap:'0.5rem', height:80 }}>
                    {stats.growth.map(g => {
                      const maxVal = Math.max(...stats.growth.map(x => x.count), 1);
                      const pct = (g.count / maxVal) * 100;
                      return (
                        <div key={g._id} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:'0.3rem' }}>
                          <span style={{ fontSize:'0.65rem', color:'var(--muted)', fontWeight:700 }}>{g.count}</span>
                          <div style={{ width:'100%', height:`${Math.max(pct, 5)}%`,
                            background:'linear-gradient(180deg,var(--accent),var(--accent2))',
                            borderRadius:'4px 4px 0 0', minHeight:4, transition:'height 0.3s' }} />
                          <span style={{ fontSize:'0.58rem', color:'var(--muted2)' }}>
                            {new Date(g._id).toLocaleDateString('en-IN',{month:'short',day:'numeric'})}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Top companies */}
              {stats.topCompanies?.length > 0 && (
                <div className="hl-card" style={{ padding:'1.25rem 1.5rem' }}>
                  <p style={{ fontWeight:800, fontSize:'0.9rem', marginBottom:'1rem' }}>🏆 Most Applied Companies</p>
                  <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
                    {stats.topCompanies.map((c, i) => (
                      <div key={c._id} style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
                        <span style={{ width:22, height:22, borderRadius:'50%', background:'var(--bg-card2)',
                          display:'flex', alignItems:'center', justifyContent:'center',
                          fontSize:'0.68rem', fontWeight:800, color:'var(--accent)', flexShrink:0 }}>{i+1}</span>
                        <span style={{ flex:1, fontSize:'0.85rem', fontWeight:600 }}>{c._id}</span>
                        <span style={{ fontSize:'0.75rem', fontWeight:800, color:'var(--accent2)' }}>{c.count} apps</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── USERS ── */}
          {tab === 'users' && (
            <>
              <div style={{ display:'flex', gap:'0.75rem', marginBottom:'1.25rem', flexWrap:'wrap' }}>
                <div className="search-bar" style={{ flex:1, minWidth:200 }}>
                  <span className="search-icon">🔍</span>
                  <input value={userSearch} onChange={e => setUSearch(e.target.value)}
                    placeholder="Search by name, email, company…" />
                  {userSearch && <button onClick={() => setUSearch('')}
                    style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer', fontSize:'0.85rem' }}>✕</button>}
                </div>
                <select className="hl-select" value={roleFilter} onChange={e => setRoleF(e.target.value)}>
                  <option value="">All roles</option>
                  <option value="user">Job Seekers</option>
                  <option value="client">Recruiters</option>
                </select>
              </div>

              {loading ? (
                <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
                  {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height:52 }} />)}
                </div>
              ) : (
                <>
                  <div className="hl-card" style={{ padding:0, overflow:'hidden' }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Role</th>
                          <th>Joined</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.length === 0 && (
                          <tr><td colSpan={5} style={{ textAlign:'center', padding:'2rem', color:'var(--muted)' }}>No users found</td></tr>
                        )}
                        {users.map(u => (
                          <tr key={u._id}>
                            <td>
                              <div style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
                                <div style={{ width:32, height:32, borderRadius:'50%', flexShrink:0, overflow:'hidden',
                                  background:'linear-gradient(135deg,#7C3AED,#A855F7)',
                                  display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.8rem' }}>
                                  {u.avatar
                                    ? <img src={u.avatar} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                                    : '👤'}
                                </div>
                                <div>
                                  <p style={{ fontWeight:700, fontSize:'0.82rem' }}>{u.name}</p>
                                  <p style={{ fontSize:'0.72rem', color:'var(--muted)' }}>{u.email}</p>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span style={{ padding:'2px 10px', borderRadius:9999, fontSize:'0.7rem', fontWeight:700,
                                background: u.role==='client'?'rgba(168,85,247,0.15)':'rgba(79,142,247,0.15)',
                                color: u.role==='client'?'#C4B5FD':'#93C5FD',
                                border: `1px solid ${u.role==='client'?'rgba(168,85,247,0.3)':'rgba(79,142,247,0.3)'}` }}>
                                {u.role}
                              </span>
                            </td>
                            <td style={{ fontSize:'0.78rem' }}>
                              {new Date(u.createdAt).toLocaleDateString('en-IN',{dateStyle:'medium'})}
                            </td>
                            <td>
                              <span style={{ padding:'2px 10px', borderRadius:9999, fontSize:'0.7rem', fontWeight:700,
                                background: u.suspended?'rgba(239,68,68,0.12)':'rgba(16,185,129,0.12)',
                                color: u.suspended?'#FCA5A5':'#34D399',
                                border: `1px solid ${u.suspended?'rgba(239,68,68,0.25)':'rgba(16,185,129,0.25)'}` }}>
                                {u.suspended ? 'Suspended' : 'Active'}
                              </span>
                            </td>
                            <td>
                              <div style={{ display:'flex', gap:'0.4rem' }}>
                                <button onClick={() => handleToggleSuspend(u._id, u.suspended)} style={{
                                  padding:'0.25rem 0.7rem', borderRadius:8, border:'1px solid var(--border)',
                                  background:'transparent', color: u.suspended?'#34D399':'#FCD34D',
                                  cursor:'pointer', fontSize:'0.72rem', fontWeight:700 }}>
                                  {u.suspended ? 'Unsuspend' : 'Suspend'}
                                </button>
                                <button onClick={() => handleDelete(u._id, u.name)} style={{
                                  padding:'0.25rem 0.7rem', borderRadius:8, border:'1px solid rgba(239,68,68,0.3)',
                                  background:'transparent', color:'#FCA5A5',
                                  cursor:'pointer', fontSize:'0.72rem', fontWeight:700 }}>
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination currentPage={page} totalPages={pagination.totalPages}
                    totalItems={pagination.totalItems} limit={LIMIT}
                    onPageChange={(pg) => fetchUsers(pg)} />
                </>
              )}
            </>
          )}

          {/* ── ANALYTICS ── */}
          {tab === 'analytics' && analytics && (
            <>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:'1rem' }}>
                {/* Status breakdown */}
                <div className="hl-card" style={{ padding:'1.25rem 1.5rem' }}>
                  <p style={{ fontWeight:800, fontSize:'0.9rem', marginBottom:'1rem' }}>📊 Applications by Status</p>
                  {analytics.statusBreakdown.map(s => {
                    const total = analytics.statusBreakdown.reduce((a,b) => a + b.count, 0) || 1;
                    const pct   = Math.round((s.count / total) * 100);
                    const colors = {
                      applied:'#4F8EF7', shortlisted:'#A855F7',
                      interview_scheduled:'#F59E0B', interview_completed:'#10B981',
                      selected:'#06D6A0', rejected:'#EF4444',
                    };
                    const c = colors[s._id] || '#6B7280';
                    return (
                      <div key={s._id} style={{ marginBottom:'0.7rem' }}>
                        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'0.25rem' }}>
                          <span style={{ fontSize:'0.78rem', fontWeight:600, textTransform:'capitalize' }}>
                            {s._id?.replace('_',' ')}
                          </span>
                          <span style={{ fontSize:'0.78rem', color:'var(--muted)' }}>{s.count} ({pct}%)</span>
                        </div>
                        <div style={{ height:6, background:'var(--border)', borderRadius:9999, overflow:'hidden' }}>
                          <div style={{ height:'100%', width:`${pct}%`, background:c, borderRadius:9999, transition:'width 0.4s' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Offer trend */}
                {analytics.offerTrend?.length > 0 && (
                  <div className="hl-card" style={{ padding:'1.25rem 1.5rem' }}>
                    <p style={{ fontWeight:800, fontSize:'0.9rem', marginBottom:'1rem' }}>🎉 Offers — Last 30 Days</p>
                    <div style={{ display:'flex', alignItems:'flex-end', gap:'0.4rem', height:80 }}>
                      {analytics.offerTrend.map(g => {
                        const maxVal = Math.max(...analytics.offerTrend.map(x => x.count), 1);
                        const pct = (g.count / maxVal) * 100;
                        return (
                          <div key={g._id} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:'0.25rem' }}>
                            <span style={{ fontSize:'0.6rem', color:'var(--muted)', fontWeight:700 }}>{g.count}</span>
                            <div style={{ width:'100%', height:`${Math.max(pct,5)}%`,
                              background:'linear-gradient(180deg,#06D6A0,#10B981)',
                              borderRadius:'4px 4px 0 0', minHeight:4 }} />
                            <span style={{ fontSize:'0.55rem', color:'var(--muted2)' }}>
                              {new Date(g._id).toLocaleDateString('en-IN',{month:'short',day:'numeric'})}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

        </div>
      </div>
    </>
  );
}