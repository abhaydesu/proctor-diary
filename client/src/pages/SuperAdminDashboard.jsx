import React, { useEffect, useState, useContext, useCallback } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5001/api';
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

/* ── tiny helpers ─────────────────────────────────────────────────────── */
const StatCard = ({ label, value, color = '#000' }) => (
  <div style={{
    background: '#fff', border: '1px solid var(--border-color)', borderRadius: 12,
    padding: '1.5rem 2rem', boxShadow: 'var(--shadow-sm)', flex: 1, minWidth: 170,
  }}>
    <div className="label-text" style={{ marginBottom: '0.5rem' }}>{label}</div>
    <div style={{ fontSize: '2.5rem', fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
  </div>
);

const Badge = ({ children, color }) => (
  <span style={{
    display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: 4,
    fontFamily: "'Space Mono', monospace", fontSize: '0.7rem', fontWeight: 700,
    letterSpacing: '0.05em', textTransform: 'uppercase',
    background: color || 'var(--surface-alt)', border: '1px solid var(--border-color)',
  }}>
    {children}
  </span>
);

/* ─── Student Detail Modal ────────────────────────────────────────── */
const StudentModal = ({ student, proctors, onClose, onAssign, token }) => {
  const [activeSem, setActiveSem]   = useState(student.currentSemester);
  const [selProctor, setSelProctor] = useState('');
  const [proctorSearch, setProctorSearch] = useState('');
  const [msg, setMsg]   = useState('');
  const [saving, setSaving] = useState(false);

  // Pre-fill proctor picker when switching semester
  useEffect(() => {
    const asgn = student.proctorAssignments?.find(a => a.semester === activeSem);
    setSelProctor(asgn?.proctorId?._id || asgn?.proctorId?.toString() || '');
    setMsg('');
  }, [activeSem, student]);

  const getPName = (id) => {
    const p = proctors.find(p => p._id === id?.toString());
    return p ? p.name : '—';
  };

  const filteredProctors = proctors.filter(p =>
    !proctorSearch || p.name.toLowerCase().includes(proctorSearch.toLowerCase())
  );

  const handleAssign = async () => {
    if (!selProctor) { setMsg('Select a proctor first.'); return; }
    setSaving(true);
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`${API}/admin/assign`, {
        studentId: student._id,
        semester: activeSem,
        proctorId: selProctor,
      }, config);
      setMsg('✓ Assigned successfully');
      onAssign();
      setTimeout(() => setMsg(''), 2500);
    } catch {
      setMsg('Assignment failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: '1rem', backdropFilter: 'blur(4px)',
    }} onClick={onClose}>
      <div style={{
        background: '#fff', borderRadius: 18, padding: '2rem',
        width: '100%', maxWidth: 760, maxHeight: '92vh', overflowY: 'auto',
        boxShadow: '0 28px 70px rgba(0,0,0,0.2)',
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem',
      }} onClick={e => e.stopPropagation()}>

        {/* ── LEFT COLUMN: identity + semester list ── */}
        <div>
          {/* Header */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', alignItems: 'flex-start' }}>
            {student.imageBase64 ? (
              <img src={student.imageBase64} alt=""
                style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border-color)', flexShrink: 0 }} />
            ) : (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', flexShrink: 0 }}>👤</div>
            )}
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.35rem', lineHeight: 1.2 }}>{student.name}</h3>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <Badge>{student.usn}</Badge>
                <Badge color="#e0f2fe">Sem {student.currentSemester}</Badge>
              </div>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0, lineHeight: 1 }}>✕</button>
          </div>

          {/* Quick info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <InfoBlock label="DOB" value={student.dob ? new Date(student.dob).toLocaleDateString('en-IN') : '—'} />
            <InfoBlock label="Phone" value={student.contacts?.student?.phone || '—'} />
            <InfoBlock label="Mother" value={student.parents?.mother?.name || '—'} sub={student.parents?.mother?.occupation} />
            <InfoBlock label="Father" value={student.parents?.father?.name || '—'} sub={student.parents?.father?.occupation} />
          </div>

          {/* Semester grid — click to edit */}
          <p className="label-text" style={{ marginBottom: '0.6rem' }}>Click a semester to assign</p>
          <div style={{ display: 'grid', gap: '0.4rem' }}>
            {SEMESTERS.map(s => {
              const asgn = student.proctorAssignments?.find(a => a.semester === s);
              const isActive = s === activeSem;
              const isCurrent = s === student.currentSemester;
              return (
                <button
                  key={s}
                  onClick={() => setActiveSem(s)}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '0.6rem 0.875rem', border: `2px solid ${
                      isActive ? 'var(--primary-color)' : isCurrent ? '#bae6fd' : 'var(--border-color)'
                    }`,
                    borderRadius: 8, background: isActive ? '#eff6ff' : isCurrent ? '#f0f9ff' : 'var(--surface-alt)',
                    cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s', width: '100%',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', fontFamily: "'Space Mono', monospace" }}>SEM {s}</span>
                    {isCurrent && <Badge color="#bae6fd">Current</Badge>}
                  </div>
                  <span style={{ fontSize: '0.82rem', color: asgn ? '#15803d' : 'var(--text-muted)', fontWeight: asgn ? 700 : 400 }}>
                    {asgn ? getPName(asgn.proctorId?._id || asgn.proctorId) : 'Unassigned'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── RIGHT COLUMN: proctor picker ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <p className="label-text" style={{ marginBottom: '0.2rem' }}>Assign Proctor</p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>for Semester {activeSem}</p>

            <input
              type="search"
              placeholder="Search proctor name…"
              value={proctorSearch}
              onChange={e => setProctorSearch(e.target.value)}
              style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid var(--border-color)', borderRadius: 8, fontFamily: 'inherit', fontSize: '0.875rem', marginBottom: '0.75rem', boxSizing: 'border-box' }}
            />

            <div style={{ display: 'grid', gap: '0.4rem', maxHeight: '40vh', overflowY: 'auto', paddingRight: '0.25rem' }}>
              {filteredProctors.map(p => {
                const isSelected = selProctor === p._id;
                return (
                  <button
                    key={p._id}
                    onClick={() => setSelProctor(p._id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem',
                      padding: '0.75rem 1rem', borderRadius: 10,
                      border: `2px solid ${isSelected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                      background: isSelected ? '#eff6ff' : '#fff',
                      cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s', width: '100%',
                    }}
                  >
                    <div style={{
                      width: 38, height: 38, borderRadius: '50%',
                      background: isSelected ? 'var(--primary-color)' : 'var(--surface-alt)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.95rem', fontWeight: 800,
                      color: isSelected ? '#fff' : 'var(--text-main)', flexShrink: 0,
                    }}>{p.name.charAt(0)}</div>
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.studentCount} students</div>
                    </div>
                    {isSelected && <span style={{ fontSize: '1.1rem', color: 'var(--primary-color)', flexShrink: 0 }}>✓</span>}
                  </button>
                );
              })}
              {filteredProctors.length === 0 && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '0.5rem' }}>No proctors found.</p>
              )}
            </div>
          </div>

          <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
            <button
              onClick={handleAssign}
              disabled={saving || !selProctor}
              style={{
                width: '100%', padding: '0.85rem 1.5rem',
                background: selProctor ? '#000' : '#ccc', color: '#fff',
                border: 'none', borderRadius: 10,
                fontWeight: 700, fontSize: '0.95rem',
                cursor: selProctor ? 'pointer' : 'not-allowed',
                transition: 'background 0.15s',
              }}
            >
              {saving ? 'Assigning…' : `Assign to Semester ${activeSem}`}
            </button>
            {msg && (
              <p style={{ marginTop: '0.6rem', fontSize: '0.85rem', fontWeight: 600, textAlign: 'center', color: msg.startsWith('✓') ? '#16a34a' : '#dc2626' }}>{msg}</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

const InfoBlock = ({ label, value, sub }) => (
  <div>
    <div className="label-text" style={{ marginBottom: '0.2rem', color: 'var(--text-muted)' }}>{label}</div>
    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{value}</div>
    {sub && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{sub}</div>}
  </div>
);

/* ─── Main Dashboard ────────────────────────────────────────────────────── */
const SuperAdminDashboard = () => {
  const { user, logout, refreshUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats]         = useState(null);
  const [students, setStudents]   = useState([]);
  const [proctors, setProctors]   = useState([]);

  // Students tab state
  const [search, setSearch]             = useState('');
  const [semFilter, setSemFilter]       = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Assign tab (bulk) state
  const [bulkSem, setBulkSem]           = useState('');
  const [bulkProctor, setBulkProctor]   = useState('');
  const [bulkSelected, setBulkSelected] = useState([]);
  const [bulkMsg, setBulkMsg]           = useState('');
  const [bulkLoading, setBulkLoading]   = useState(false);
  const [bulkFilter, setBulkFilter]     = useState(''); // semester quick-filter for the student list

  const cfg = useCallback(() => ({
    headers: { Authorization: `Bearer ${user?.token}` },
  }), [user]);

  useEffect(() => { if (!user) navigate('/login'); }, [user, navigate]);

  const fetchAll = useCallback(async () => {
    if (!user?.token) return;
    try {
      refreshUser();
      const [s, p, st] = await Promise.all([
        axios.get(`${API}/admin/stats`,    cfg()),
        axios.get(`${API}/admin/proctors`, cfg()),
        axios.get(`${API}/admin/students`, cfg()),
      ]);
      setStats(s.data);
      setProctors(p.data);
      setStudents(st.data);
    } catch (err) { console.error(err); }
  }, [user, cfg, refreshUser]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* ── filtered students ───────────────────────────────────────────── */
  const filtered = students.filter(s => {
    const matchSearch = !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.usn || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.email || '').toLowerCase().includes(search.toLowerCase());
    const matchSem = !semFilter || s.currentSemester === parseInt(semFilter, 10);
    return matchSearch && matchSem;
  });

  /* ── bulk assign ─────────────────────────────────────────────────── */
  const handleBulkAssign = async () => {
    if (!bulkSem || !bulkProctor || !bulkSelected.length) {
      setBulkMsg('Select semester, proctor, and at least one student.');
      return;
    }
    setBulkLoading(true);
    try {
      await axios.post(`${API}/admin/assign/bulk`, {
        studentIds: bulkSelected,
        semester: parseInt(bulkSem, 10),
        proctorId: bulkProctor,
      }, cfg());
      setBulkMsg(`✓ Assigned ${bulkSelected.length} students to proctor for Semester ${bulkSem}`);
      setBulkSelected([]);
      fetchAll();
      setTimeout(() => setBulkMsg(''), 4000);
    } catch {
      setBulkMsg('Bulk assignment failed.');
    } finally {
      setBulkLoading(false);
    }
  };

  /* ── render ──────────────────────────────────────────────────────── */
  return (
    <div className="dashboard-layout">
      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-left">
          <img src="/logo.png" alt="DSI Logo" className="dash-logo" />
          <div className="dash-title-group">
            <span className="badge" style={{ background: 'var(--blue)', color: '#fff', borderColor: 'transparent' }}>Super Admin</span>
            <h2>Admin Control Panel</h2>
          </div>
        </div>
        <div className="dash-header-right">
          <div className="label-text">
            Signed in as: <strong style={{ color: 'var(--text)' }}>{user?.name}</strong>
          </div>
          <button onClick={() => { logout(); navigate('/login'); }} className="btn-secondary" style={{ width: 'auto' }}>Log Out</button>
        </div>
      </header>

      {/* Tabs */}
      <div className="tabs-container" style={{ marginBottom: '2rem' }}>
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'students', label: `Students (${students.length})` },
          { id: 'assign',   label: 'Assign Proctors' },
          { id: 'proctors', label: `Proctors (${proctors.length})` },
        ].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Overview ─────────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <>
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '2.5rem' }}>
            <StatCard label="Total Students" value={stats?.totalStudents ?? '…'} />
            <StatCard label="Total Proctors" value={stats?.totalProctors ?? '…'} color="var(--primary-color)" />
            <StatCard label="Assigned" value={stats?.assignedStudents ?? '…'} color="#16a34a" />
            <StatCard label="Unassigned" value={stats?.unassignedStudents ?? '…'} color="#dc2626" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            {/* Recent students */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1rem' }}>Recent Students</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {students.slice(0, 6).map(s => (
                  <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{s.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.usn} · Sem {s.currentSemester}</div>
                    </div>
                    <Badge color={s.proctorAssignments?.some(a => a.semester === s.currentSemester) ? '#f0fdf4' : '#fef2f2'}>
                      {s.proctorAssignments?.some(a => a.semester === s.currentSemester) ? 'Assigned' : 'Unassigned'}
                    </Badge>
                  </div>
                ))}
              </div>
              <button onClick={() => setActiveTab('students')} className="btn-secondary" style={{ width: '100%', marginTop: '1.25rem' }}>
                View All Students →
              </button>
            </div>

            {/* Proctors load */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1rem' }}>Proctor Load</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {proctors.map(p => (
                  <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{p.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.email}</div>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '1.3rem', color: 'var(--primary-color)' }}>{p.studentCount}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── Students ─────────────────────────────────────────────────── */}
      {activeTab === 'students' && (
        <div className="surface-box">
          {/* Filters */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <input
              type="search"
              placeholder="Search by name, USN or email…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ flex: 2, padding: '0.7rem 1rem', border: '1px solid var(--border-color)', borderRadius: 8, fontFamily: 'inherit', fontSize: '0.9rem', minWidth: 200 }}
            />
            <select value={semFilter} onChange={e => setSemFilter(e.target.value)}
              style={{ flex: 1, padding: '0.7rem 1rem', border: '1px solid var(--border-color)', borderRadius: 8, fontFamily: 'inherit', fontSize: '0.9rem', minWidth: 140 }}>
              <option value="">All Semesters</option>
              {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                  {['Photo', 'Name', 'USN', 'Sem', 'Current Proctor', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '0.6rem 0.75rem', fontFamily: "'Space Mono', monospace", fontSize: '0.65rem', letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => {
                  const curAsgn = s.proctorAssignments?.find(a => a.semester === s.currentSemester);
                  const proctorName = curAsgn?.proctorId?.name || '—';
                  return (
                    <tr key={s._id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-alt)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '0.75rem' }}>
                        {s.imageBase64 ? (
                          <img src={s.imageBase64} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)' }} />
                        ) : (
                          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', border: '1px solid var(--border-color)' }}>👤</div>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem', fontWeight: 600 }}>{s.name}</td>
                      <td style={{ padding: '0.75rem', fontFamily: "'Space Mono', monospace", fontSize: '0.8rem' }}>{s.usn}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'center' }}>{s.currentSemester}</td>
                      <td style={{ padding: '0.75rem', color: curAsgn ? '#000' : 'var(--text-muted)' }}>{proctorName}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <Badge color={curAsgn ? '#f0fdf4' : '#fef2f2'}>
                          {curAsgn ? 'Assigned' : 'Unassigned'}
                        </Badge>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <button onClick={() => setSelectedStudent(s)}
                          style={{ padding: '0.35rem 0.85rem', background: '#000', color: '#fff', border: 'none', borderRadius: 6, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No students found.</div>
            )}
          </div>
        </div>
      )}

      {/* ── Assign Proctors (Bulk) ─────────────────────────────────── */}
      {activeTab === 'assign' && (
        <div className="surface-box">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Bulk Assign Proctors</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
            Select students, pick a semester and proctor, then assign all at once.
          </p>

          {/* Controls */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: '1rem', alignItems: 'flex-end', marginBottom: '2rem', background: 'var(--surface-alt)', padding: '1.25rem', borderRadius: 10, border: '1px solid var(--border-color)' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, display: 'block', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Semester</label>
              <select value={bulkSem} onChange={e => setBulkSem(e.target.value)}
                style={{ width: '100%', padding: '0.7rem', border: '1px solid var(--border-color)', borderRadius: 8, fontFamily: 'inherit', fontSize: '0.9rem' }}>
                <option value="">— Select —</option>
                {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, display: 'block', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Assign to Proctor</label>
              <select value={bulkProctor} onChange={e => setBulkProctor(e.target.value)}
                style={{ width: '100%', padding: '0.7rem', border: '1px solid var(--border-color)', borderRadius: 8, fontFamily: 'inherit', fontSize: '0.9rem' }}>
                <option value="">— Select proctor —</option>
                {proctors.map(p => <option key={p._id} value={p._id}>{p.name} ({p.studentCount} students)</option>)}
              </select>
            </div>
            <button onClick={handleBulkAssign} disabled={bulkLoading || !bulkSelected.length}
              style={{ padding: '0.7rem 1.5rem', background: bulkSelected.length ? '#000' : '#ccc', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: bulkSelected.length ? 'pointer' : 'not-allowed', fontSize: '0.9rem' }}>
              {bulkLoading ? '…' : `Assign (${bulkSelected.length})`}
            </button>
          </div>

          {bulkMsg && (
            <div style={{ padding: '0.875rem', borderRadius: 8, marginBottom: '1.5rem', fontSize: '0.9rem', fontWeight: 600, background: bulkMsg.startsWith('✓') ? '#f0fdf4' : '#fef2f2', color: bulkMsg.startsWith('✓') ? '#16a34a' : '#dc2626', border: `1px solid ${bulkMsg.startsWith('✓') ? '#bbf7d0' : '#fecaca'}` }}>
              {bulkMsg}
            </div>
          )}

          {/* Student list with semester quick-filter */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
              Students — {bulkSelected.length} selected of {students.filter(s => !bulkFilter || s.currentSemester === parseInt(bulkFilter, 10)).length} shown
            </span>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button onClick={() => setBulkFilter('')} style={{ padding: '0.3rem 0.7rem', borderRadius: 6, border: '1px solid var(--border-color)', background: !bulkFilter ? '#000' : 'var(--surface)', color: !bulkFilter ? '#fff' : 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>All</button>
              {SEMESTERS.filter(s => students.some(st => st.currentSemester === s)).map(s => (
                <button key={s} onClick={() => setBulkFilter(String(s))} style={{ padding: '0.3rem 0.7rem', borderRadius: 6, border: '1px solid var(--border-color)', background: bulkFilter === String(s) ? 'var(--primary-color)' : 'var(--surface)', color: bulkFilter === String(s) ? '#fff' : 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>Sem {s}</button>
              ))}
              <span style={{ width: 1, height: 20, background: 'var(--border-color)', margin: '0 0.15rem' }} />
              <button onClick={() => {
                const visible = students.filter(s => !bulkFilter || s.currentSemester === parseInt(bulkFilter, 10));
                setBulkSelected(prev => [...new Set([...prev, ...visible.map(s => s._id)])]);
              }} className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.7rem' }}>Select Shown</button>
              <button onClick={() => setBulkSelected([])} className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.7rem' }}>Clear</button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.6rem', maxHeight: '50vh', overflowY: 'auto', paddingRight: '0.25rem' }}>
            {students
              .filter(s => !bulkFilter || s.currentSemester === parseInt(bulkFilter, 10))
              .map(s => {
                const checked = bulkSelected.includes(s._id);
                const curAsgn = s.proctorAssignments?.find(a => a.semester === s.currentSemester);
                return (
                  <label key={s._id} htmlFor={`bulk-${s._id}`} style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.65rem 0.875rem', borderRadius: 8, cursor: 'pointer',
                    border: `1px solid ${checked ? 'var(--primary-color)' : 'var(--border-color)'}`,
                    background: checked ? '#f0f9ff' : '#fff',
                    transition: 'all 0.15s ease',
                  }}>
                    <input
                      id={`bulk-${s._id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => setBulkSelected(prev => checked ? prev.filter(id => id !== s._id) : [...prev, s._id])}
                      style={{ width: 16, height: 16, accentColor: 'var(--primary-color)', flexShrink: 0 }}
                    />
                    {s.imageBase64 ? (
                      <img src={s.imageBase64} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                    ) : (
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', flexShrink: 0 }}>👤</div>
                    )}
                    <div style={{ overflow: 'hidden', flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{s.name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {s.usn} · Sem {s.currentSemester}
                        {curAsgn && <span style={{ color: '#15803d', fontWeight: 600 }}> • {curAsgn.proctorId?.name || 'Assigned'}</span>}
                      </div>
                    </div>
                  </label>
                );
              })}
          </div>
        </div>
      )}

      {/* ── Proctors ─────────────────────────────────────────────────── */}
      {activeTab === 'proctors' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {proctors.map(p => (
            <div key={p._id} className="surface-box" style={{ padding: '1.5rem 2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>{p.name}</h3>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <Badge>{p.email}</Badge>
                    <Badge>ID: {p._id.slice(-8)}</Badge>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="label-text">Total Students</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--primary-color)', lineHeight: 1 }}>{p.studentCount}</div>
                </div>
              </div>

              {/* Students assigned to this proctor */}
              {p.studentCount > 0 && (
                <div style={{ marginTop: '1.25rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
                  <p className="label-text" style={{ marginBottom: '0.75rem' }}>Semester Breakdown</p>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {SEMESTERS.map(s => {
                      const count = students.filter(st => st.proctorAssignments?.some(a => (a.proctorId?._id || a.proctorId)?.toString() === p._id.toString() && a.semester === s)).length;
                      if (!count) return null;
                      return (
                        <div key={s} style={{ padding: '0.35rem 0.75rem', background: 'var(--surface-alt)', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, border: '1px solid var(--border-color)' }}>
                          Sem {s}: <strong>{count}</strong>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                {students
                  .filter(st => st.proctorAssignments?.some(a => (a.proctorId?._id || a.proctorId)?.toString() === p._id.toString()))
                  .slice(0, 8)
                  .map(st => (
                    st.imageBase64 ? (
                      <img key={st._id} src={st.imageBase64} title={st.name} alt={st.name}
                        style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff', cursor: 'pointer', boxShadow: 'var(--shadow-sm)' }}
                        onClick={() => setSelectedStudent(st)} />
                    ) : (
                      <div key={st._id} title={st.name}
                        onClick={() => setSelectedStudent(st)}
                        style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', border: '2px solid #fff', cursor: 'pointer', boxShadow: 'var(--shadow-sm)' }}>
                        {st.name.charAt(0)}
                      </div>
                    )
                  ))}
                {students.filter(st => st.proctorAssignments?.some(a => (a.proctorId?._id || a.proctorId)?.toString() === p._id.toString())).length > 8 && (
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#000', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 800, border: '2px solid #fff' }}>
                    +{students.filter(st => st.proctorAssignments?.some(a => (a.proctorId?._id || a.proctorId)?.toString() === p._id.toString())).length - 8}
                  </div>
                )}
              </div>
            </div>
          ))}

          {proctors.length === 0 && (
            <div className="surface-box" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
              No proctors registered yet.
            </div>
          )}
        </div>
      )}

      {/* ── Student Detail Modal ───────────────────────────────────── */}
      {selectedStudent && (
        <StudentModal
          student={selectedStudent}
          proctors={proctors}
          token={user?.token}
          onClose={() => setSelectedStudent(null)}
          onAssign={() => {
            fetchAll();
            // refresh the selected student from new data
            axiosRefreshStudent(selectedStudent._id);
          }}
        />
      )}
    </div>
  );

  async function axiosRefreshStudent(id) {
    try {
      const { data } = await axios.get(`${API}/admin/students`, cfg());
      setStudents(data);
      const updated = data.find(s => s._id === id);
      if (updated) setSelectedStudent(updated);
    } catch {}
  }
};

export default SuperAdminDashboard;
