import React, { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5001/api';
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

const StudentDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [profile, setProfile]           = useState(null);
  const [entries, setEntries]           = useState([]);
  const [forms, setForms]               = useState([]);
  const [myResponses, setMyResponses]   = useState([]);
  const [activeTab, setActiveTab]       = useState('profile');
  const [selectedForm, setSelectedForm] = useState(null);
  const [answers, setAnswers]           = useState([]);
  const [message, setMessage]           = useState('');
  const [selectedCompletedForm, setSelectedCompletedForm] = useState(null);

  // ── Academics state ────────────────────────────────────────────────
  const [acaSaved, setAcaSaved]         = useState(false);
  const [acaError, setAcaError]         = useState('');
  const [acaSaving, setAcaSaving]       = useState(false);
  const [tenth, setTenth]               = useState({ percentage: '', board: '', year: '', school: '' });
  const [twelfth, setTwelfth]           = useState({ percentage: '', board: '', year: '', school: '' });
  const [entrance, setEntrance]         = useState({ examType: '', score: '', rank: '', year: '' });
  const [semCGPA, setSemCGPA]           = useState(
    [1,2,3,4,5,6,7,8].map(s => ({ semester: s, cgpa: '', backlogs: '' }))
  );
  
  // Certificates state
  const [certTitle, setCertTitle]       = useState('');
  const [certFile, setCertFile]         = useState(null);
  const [certUploading, setCertUploading] = useState(false);

  useEffect(() => { if (!user) navigate('/login'); }, [user, navigate]);

  const getConfig = () => ({ headers: { Authorization: `Bearer ${user?.token}` } });

  // cfg alias for diary/forms fetches
  const cfg = getConfig();

  const fetchProfile = async () => {
    try {
      const { data } = await axios.get(`${API}/users/profile`, getConfig());
      setProfile(data);
      // Pre-fill academics from fetched profile
      const ad = data.academicDetails;
      if (ad) {
        if (ad.tenth)    setTenth(prev => ({ ...prev, ...ad.tenth,    percentage: ad.tenth.percentage    ?? '', year: ad.tenth.year    ?? '' }));
        if (ad.twelfth)  setTwelfth(prev => ({ ...prev, ...ad.twelfth, percentage: ad.twelfth.percentage  ?? '', year: ad.twelfth.year  ?? '' }));
        if (ad.entranceExam) setEntrance(prev => ({ ...prev, ...ad.entranceExam, score: ad.entranceExam.score ?? '', rank: ad.entranceExam.rank ?? '', year: ad.entranceExam.year ?? '' }));
        if (ad.semesterCGPA?.length) {
          setSemCGPA([1,2,3,4,5,6,7,8].map(s => {
            const found = ad.semesterCGPA.find(x => x.semester === s);
            return found ? { semester: s, cgpa: found.cgpa ?? '', backlogs: found.backlogs ?? '' } : { semester: s, cgpa: '', backlogs: '' };
          }));
        }
      }
    } catch (err) {
      console.error('Profile fetch error:', err);
      setProfile(user);
    }
  };

  const fetchData = async () => {
    try {
      const [{ data: diaryData }, { data: formData }, { data: responseData }] = await Promise.all([
        axios.get(`${API}/diary/${user._id}`, cfg),
        axios.get(`${API}/forms`, cfg),
        axios.get(`${API}/forms/my-responses`, cfg),
      ]);
      setEntries(diaryData);
      setForms(formData);
      setMyResponses(responseData);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (user?.token) {
      fetchProfile();
      fetchData();
    }
  }, [user?.token]);

  const handleStartFill = (form) => {
    setSelectedForm(form);
    setAnswers(form.questions.map(q => ({ question: q, answer: '' })));
    setActiveTab('fill');
  };

  const handleSubmitResponse = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/forms/${selectedForm._id}/responses`, { answers }, cfg);
      setMessage('Response submitted!');
      fetchData();
      setTimeout(() => { setMessage(''); setActiveTab('forms'); }, 2000);
    } catch { setMessage('Failed to submit.'); }
  };

  const handleSaveAcademics = async (e) => {
    e.preventDefault();
    setAcaSaving(true); setAcaSaved(false); setAcaError('');
    try {
      const payload = {
        tenth:   { ...tenth,   percentage: tenth.percentage   !== '' ? Number(tenth.percentage)   : null, year: tenth.year   !== '' ? Number(tenth.year)   : null },
        twelfth: { ...twelfth, percentage: twelfth.percentage !== '' ? Number(twelfth.percentage) : null, year: twelfth.year !== '' ? Number(twelfth.year) : null },
        entranceExam: { ...entrance, score: entrance.score !== '' ? Number(entrance.score) : null, rank: entrance.rank !== '' ? Number(entrance.rank) : null, year: entrance.year !== '' ? Number(entrance.year) : null },
        semesterCGPA: semCGPA
          .filter(r => r.cgpa !== '' && r.cgpa !== null)
          .map(r => ({ semester: r.semester, cgpa: Number(r.cgpa), backlogs: r.backlogs !== '' ? Number(r.backlogs) : 0 })),
      };
      await axios.put(`${API}/users/academic`, payload, getConfig());
      setAcaSaved(true);
      setTimeout(() => setAcaSaved(false), 3000);
    } catch (err) {
      setAcaError('Failed to save academic details.');
    } finally {
      setAcaSaving(false);
    }
  };

  const handleCertUpload = async (e) => {
    e.preventDefault();
    if (!certTitle || !certFile) return alert('Both Title and File are required');

    setCertUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const payload = { title: certTitle, fileBase64: reader.result };
        await axios.post(`${API}/users/certificates`, payload, getConfig());
        await fetchProfile(); // refresh profile to get new certificates
        setCertTitle('');
        setCertFile(null);
        alert('Certificate uploaded successfully!');
      } catch (err) {
        alert('Failed to upload. Check if file is too large (max 10MB).');
      } finally {
        setCertUploading(false);
      }
    };
    reader.readAsDataURL(certFile);
  };

  const handleCertDelete = async (certId) => {
    if (!window.confirm('Delete this certificate?')) return;
    try {
      await axios.delete(`${API}/users/certificates/${certId}`, getConfig());
      await fetchProfile();
    } catch (err) {
      alert('Failed to delete certificate');
    }
  };

  let pendingForms = [];

  /* ── proctor card ───────────────────────────────────────────────── */
  const ProctorCard = ({ assignment }) => {
    const isCurrent = assignment.semester === (profile?.currentSemester ?? user?.currentSemester);
    // proctorId can be a populated object { _id, name, email } or a plain string
    const proctorName  = assignment.proctorId?.name  || '—';
    const proctorEmail = assignment.proctorId?.email || '';
    return (
      <div style={{
        padding: '1rem 1.25rem', borderRadius: 10,
        border: `1px solid ${isCurrent ? '#bae6fd' : 'var(--border-color)'}`,
        background: isCurrent ? '#f0f9ff' : 'var(--surface-alt)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div>
          <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
            Semester {assignment.semester} {isCurrent ? '• Current' : ''}
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
            {proctorName}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {proctorEmail}
          </div>
        </div>
        {isCurrent && (
          <span style={{ background: '#0ea5e9', color: '#fff', padding: '0.2rem 0.65rem', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Active
          </span>
        )}
      </div>
    );
  };

  /* ── render ─────────────────────────────────────────────────────── */
  return (
    <div className="dashboard-layout">
      <header className="dash-header">
        <div className="dash-header-left">
          <img src="/logo.png" alt="DSI Logo" className="dash-logo" />
          <div className="dash-title-group">
            <span className="badge">Student</span>
            <h2>Student Portal</h2>
          </div>
        </div>
        <div className="dash-header-right">
          <div className="label-text">
            {user?.name}<br />
            <span style={{ fontFamily: "'Space Mono', monospace" }}>{user?.usn}</span>
          </div>
          <button onClick={() => { logout(); navigate('/login'); }} className="btn-secondary" style={{ width: 'auto' }}>Log Out</button>
        </div>
      </header>

      <div className="tabs-container">
        <button onClick={() => { setActiveTab('profile'); }}   className={`tab-btn ${activeTab === 'profile'   ? 'active' : ''}`}>My Profile</button>
        <button onClick={() => { setActiveTab('academics'); }} className={`tab-btn ${activeTab === 'academics' ? 'active' : ''}`}>Academics</button>
        <button onClick={() => { setActiveTab('diary'); }}     className={`tab-btn ${activeTab === 'diary'     ? 'active' : ''}`}>My Diary</button>
        <button onClick={() => { setActiveTab('meetings'); }}  className={`tab-btn ${activeTab === 'meetings'  ? 'active' : ''}`}>Meetings</button>
        <button onClick={() => { setActiveTab('forms'); }}     className={`tab-btn ${activeTab === 'forms'     ? 'active' : ''}`}>Pending Forms</button>
        <button onClick={() => { setActiveTab('completed'); setSelectedCompletedForm(null); }} className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`}>Completed</button>
      </div>

      {/* ── Academics tab ────────────────────────────────────────── */}
      {activeTab === 'academics' && (
        <>
        <form onSubmit={handleSaveAcademics}>
          <div style={{ display: 'grid', gap: '1.5rem' }}>

            {/* 10th */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1.25rem' }}>10th Standard</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Percentage / CGPA</label>
                  <input type="number" step="0.01" min="0" max="100" value={tenth.percentage}
                    onChange={e => setTenth(p => ({ ...p, percentage: e.target.value }))}
                    placeholder="e.g. 87.4" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Board</label>
                  <input type="text" value={tenth.board}
                    onChange={e => setTenth(p => ({ ...p, board: e.target.value }))}
                    placeholder="e.g. CBSE / State Board" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Year of Passing</label>
                  <input type="number" min="2000" max="2030" value={tenth.year}
                    onChange={e => setTenth(p => ({ ...p, year: e.target.value }))}
                    placeholder="e.g. 2021" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>School Name</label>
                  <input type="text" value={tenth.school}
                    onChange={e => setTenth(p => ({ ...p, school: e.target.value }))}
                    placeholder="e.g. St. Joseph's High School" />
                </div>
              </div>
            </div>

            {/* 12th */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1.25rem' }}>12th Standard / PUC</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Percentage / CGPA</label>
                  <input type="number" step="0.01" min="0" max="100" value={twelfth.percentage}
                    onChange={e => setTwelfth(p => ({ ...p, percentage: e.target.value }))}
                    placeholder="e.g. 91.2" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Board</label>
                  <input type="text" value={twelfth.board}
                    onChange={e => setTwelfth(p => ({ ...p, board: e.target.value }))}
                    placeholder="e.g. CBSE / PUC Karnataka" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Year of Passing</label>
                  <input type="number" min="2000" max="2030" value={twelfth.year}
                    onChange={e => setTwelfth(p => ({ ...p, year: e.target.value }))}
                    placeholder="e.g. 2023" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>School / College Name</label>
                  <input type="text" value={twelfth.school}
                    onChange={e => setTwelfth(p => ({ ...p, school: e.target.value }))}
                    placeholder="e.g. Delhi Public School" />
                </div>
              </div>
            </div>

            {/* Entrance Exam */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1.25rem' }}>Entrance Exam (COMEDK / KCET / JEE)</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Exam Type</label>
                  <select value={entrance.examType}
                    onChange={e => setEntrance(p => ({ ...p, examType: e.target.value }))}>
                    <option value="">-- Select --</option>
                    <option value="COMEDK">COMEDK</option>
                    <option value="KCET">KCET</option>
                    <option value="JEE Main">JEE Main</option>
                    <option value="JEE Advanced">JEE Advanced</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Score / Marks</label>
                  <input type="number" step="0.01" value={entrance.score}
                    onChange={e => setEntrance(p => ({ ...p, score: e.target.value }))}
                    placeholder="e.g. 145" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Rank</label>
                  <input type="number" value={entrance.rank}
                    onChange={e => setEntrance(p => ({ ...p, rank: e.target.value }))}
                    placeholder="e.g. 3421" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Year</label>
                  <input type="number" min="2000" max="2030" value={entrance.year}
                    onChange={e => setEntrance(p => ({ ...p, year: e.target.value }))}
                    placeholder="e.g. 2023" />
                </div>
              </div>
            </div>

            {/* Semester CGPA */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1.25rem' }}>Semester-wise CGPA</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
                {semCGPA.map((row, i) => (
                  <div key={row.semester} style={{ background: 'var(--surface-alt)', borderRadius: 10, padding: '1rem 0.75rem', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.75rem', fontWeight: 700, minWidth: 46, color: 'var(--text-muted)' }}>
                      SEM {row.semester}
                    </div>
                    <div style={{ flex: 1 }}>
                      <input
                        type="number" step="0.01" min="0" max="10"
                        value={row.cgpa}
                        onChange={e => setSemCGPA(prev => prev.map((r, idx) => idx === i ? { ...r, cgpa: e.target.value } : r))}
                        placeholder="CGPA"
                        style={{ width: '100%', padding: '0.45rem 0.4rem', border: '1px solid var(--border-color)', borderRadius: 6, fontFamily: 'inherit', fontSize: '0.9rem' }}
                      />
                    </div>
                    <div style={{ width: 60 }}>
                      <input
                        type="number" min="0"
                        value={row.backlogs}
                        onChange={e => setSemCGPA(prev => prev.map((r, idx) => idx === i ? { ...r, backlogs: e.target.value } : r))}
                        placeholder="KTs"
                        title="Number of backlogs/KTs"
                        style={{ width: '100%', padding: '0.45rem 0.5rem', border: '1px solid var(--border-color)', borderRadius: 6, fontFamily: 'inherit', fontSize: '0.9rem' }}
                      />
                    </div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', width: 28, textAlign: 'center', lineHeight: 1.2 }}>CGPA</div>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
                Leave CGPA blank for semesters not yet completed. KTs = number of backlogs.
              </p>
            </div>

            {/* Save */}
            {acaError && (
              <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.875rem', borderRadius: 8, border: '1px solid #fecaca', fontSize: '0.875rem' }}>
                {acaError}
              </div>
            )}
            {acaSaved && (
              <div style={{ background: '#f0fdf4', color: '#16a34a', padding: '0.875rem', borderRadius: 8, border: '1px solid #bbf7d0', fontSize: '0.875rem', fontWeight: 600 }}>
                ✓ Academic details saved successfully.
              </div>
            )}
            <button type="submit" className="btn-primary" disabled={acaSaving} style={{ maxWidth: 280 }}>
              {acaSaving ? 'Saving…' : 'Save Academic Details'}
            </button>

          </div>
        </form>

        {/* Certificates Section */}
        <div className="surface-box" style={{ marginTop: '2rem' }}>
          <p className="label-text" style={{ marginBottom: '1.25rem' }}>Certifications & Achievements</p>
          
          <form onSubmit={handleCertUpload} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '2rem', padding: '1rem', background: 'var(--surface-alt)', borderRadius: 8, border: '1px solid var(--border-color)' }}>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <input type="text" placeholder="Certificate Title" value={certTitle} onChange={e => setCertTitle(e.target.value)} required />
            </div>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <input type="file" accept="image/*,application/pdf" onChange={e => setCertFile(e.target.files[0])} required style={{ border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.45rem', width: '100%' }} />
            </div>
            <button type="submit" className="btn-primary" disabled={certUploading} style={{ width: 'auto' }}>
              {certUploading ? 'Uploading...' : 'Upload'}
            </button>
          </form>

          {profile?.academicDetails?.certificates?.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
              {profile.academicDetails.certificates.map(cert => (
                <div key={cert._id} className="diary-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <strong style={{ fontSize: '1.1rem' }}>{cert.title}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Uploaded on: {new Date(cert.uploadedAt).toLocaleDateString('en-US')}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', paddingTop: '1rem' }}>
                    <a href={cert.fileBase64} download={`${cert.title}.pdf`} className="btn-primary" style={{ flex: 1, textAlign: 'center', textDecoration: 'none', padding: '0.5rem' }}>Download</a>
                    <button onClick={() => handleCertDelete(cert._id)} className="btn-secondary" style={{ width: 'auto' }}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>No certificates uploaded yet.</p>
          )}
        </div>
        </>
      )}

      {/* ── Profile tab ─────────────────────────────────────────── */}
      {activeTab === 'profile' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', alignItems: 'flex-start' }}>
          {/* Left: identity card */}
          <div className="surface-box" style={{ textAlign: 'center' }}>
            {(profile?.imageBase64 || user?.imageBase64) ? (
              <img src={profile?.imageBase64 || user?.imageBase64} alt="" style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '4px solid var(--border-color)', marginBottom: '1rem' }} />
            ) : (
              <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem', margin: '0 auto 1rem', border: '2px solid var(--border-color)' }}>👤</div>
            )}
            <h3 style={{ fontSize: '1.4rem', marginBottom: '0.25rem' }}>{profile?.name || user?.name}</h3>
            <p style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.85rem', color: 'var(--text-muted)' }}>{profile?.usn || user?.usn}</p>
            <div style={{ marginTop: '1rem', display: 'inline-block', background: 'var(--surface-alt)', border: '1px solid var(--border-color)', borderRadius: 6, padding: '0.35rem 0.75rem', fontFamily: "'Space Mono', monospace", fontSize: '0.78rem', fontWeight: 700 }}>
              Semester {profile?.currentSemester || user?.currentSemester}
            </div>
          </div>

          {/* Right: details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Personal */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1rem' }}>Personal Information</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <InfoRow label="Email"         value={(profile || user)?.email} />
                <InfoRow label="DOB"           value={(profile || user)?.dob ? new Date((profile || user).dob).toLocaleDateString('en-IN') : '—'} />
                <InfoRow label="Student Phone" value={(profile || user)?.contacts?.student?.phone || '—'} />
                <InfoRow label="Parent Phone"  value={(profile || user)?.contacts?.parent?.phone  || '—'} />
              </div>
            </div>

            {/* Family */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1rem' }}>Family Details</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <InfoRow label="Mother" value={(profile || user)?.parents?.mother?.name || '—'} sub={(profile || user)?.parents?.mother?.occupation} />
                <InfoRow label="Father" value={(profile || user)?.parents?.father?.name || '—'} sub={(profile || user)?.parents?.father?.occupation} />
                <InfoRow label="Permanent Address" value={(profile || user)?.address?.permanent || '—'} />
                <InfoRow label="Local Address"     value={(profile || user)?.address?.local || '—'} />
              </div>
            </div>

            {/* Proctors per semester — always use fresh `profile` data */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1rem' }}>Proctor Assignments by Semester</p>
              {!profile ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading…</p>
              ) : profile.proctorAssignments?.length ? (
                <div style={{ display: 'grid', gap: '0.6rem' }}>
                  {SEMESTERS.map(s => {
                    const asgn = profile.proctorAssignments.find(a => a.semester === s);
                    if (!asgn) return (
                      <div key={s} style={{ padding: '0.75rem 1.25rem', borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>SEM {s}</span>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Not assigned</span>
                      </div>
                    );
                    return <ProctorCard key={s} assignment={asgn} />;
                  })}
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No proctor assigned yet. Please contact your department.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Diary tab ───────────────────────────────────────────── */}
      {activeTab === 'diary' && (
        <>
          <div style={{ marginBottom: '1.5rem', fontSize: '1.1rem', fontWeight: 800 }}>
            Logged Entries ({entries.length})
          </div>
          <div className="diary-grid">
            {entries.length === 0 ? (
              <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>
                No records in the archive.
              </div>
            ) : entries.map(entry => (
              <div key={entry._id} className="diary-card">
                <div className="diary-date">{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(entry.date))}</div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>{entry.topic}</h3>
                <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--text-muted)', flex: 1, paddingBottom: '1rem' }}>{entry.notes}</p>
                <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-color)', marginTop: 'auto', fontSize: '0.8rem', fontWeight: 600 }}>
                  Logged by: {entry.proctor?.name || 'Faculty'}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Meetings tab ────────────────────────────────────────── */}
      {activeTab === 'meetings' && (
        <div className="diary-grid">
          {forms.filter(f => f.isMeeting).length === 0 ? (
            <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>No upcoming meetings.</div>
          ) : forms.filter(f => f.isMeeting).map(f => (
            <div key={f._id} className="diary-card">
              <span className="badge">Scheduled Meeting</span>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', marginTop: '0.5rem' }}>{f.title}</h3>
              {f.meetingDetails && (
                <div style={{ display: 'grid', gap: '0.2rem', marginBottom: '0.5rem', fontFamily: "'Space Mono', monospace", fontSize: '0.8rem', color: 'var(--text-main)' }}>
                  <div>📅 {f.meetingDetails.date}</div>
                  <div>⏰ {f.meetingDetails.time}</div>
                  <div>📍 {f.meetingDetails.room}</div>
                </div>
              )}
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem', flex: 1 }}>{f.description}</p>
              <button onClick={() => handleStartFill(f)} className="btn-primary" style={{ marginTop: 'auto' }}>Submit Remarks</button>
            </div>
          ))}
        </div>
      )}

      {/* ── Forms tab ───────────────────────────────────────────── */}
      {activeTab === 'forms' && (
        <div className="diary-grid">
          {forms.filter(f => !f.isMeeting).length === 0 ? (
            <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>No pending forms available.</div>
          ) : forms.filter(f => !f.isMeeting).map(f => (
            <div key={f._id} className="diary-card">
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{f.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem', flex: 1 }}>{f.description}</p>
              <button onClick={() => handleStartFill(f)} className="btn-primary" style={{ marginTop: 'auto' }}>Open Form</button>
            </div>
          ))}
        </div>
      )}

      {/* ── Completed tab ───────────────────────────────────────── */}
      {activeTab === 'completed' && !selectedCompletedForm && (
        <div className="diary-grid">
          {myResponses.length === 0 ? (
            <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>No completed forms.</div>
          ) : myResponses.map(r => (
            <div key={r._id} className="diary-card">
              <div className="diary-date">Submitted: {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(r.createdAt))}</div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', flex: 1 }}>{r.form?.title || 'Unknown Form'}</h3>
              <button onClick={() => setSelectedCompletedForm(r)} className="btn-secondary" style={{ marginTop: 'auto', width: '100%' }}>View Details</button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'completed' && selectedCompletedForm && (
        <div className="surface-box">
          <button onClick={() => setSelectedCompletedForm(null)} className="btn-secondary" style={{ width: 'auto', marginBottom: '1.5rem' }}>← Back</button>
          <div className="diary-date" style={{ marginBottom: '0.5rem', marginTop: '1rem' }}>Submitted: {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(selectedCompletedForm.createdAt))}</div>
          <h3 style={{ fontSize: '1.75rem', marginBottom: '2.5rem' }}>{selectedCompletedForm.form?.title}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {selectedCompletedForm.answers.map((a, i) => (
              <div key={i} style={{ paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                <div className="label-text" style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Q: {a.question}</div>
                <div style={{ fontSize: '1.05rem', color: 'var(--text-main)', lineHeight: '1.6' }}>{a.answer}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Fill form tab ───────────────────────────────────────── */}
      {activeTab === 'fill' && selectedForm && (
        <div className="surface-box">
          <button onClick={() => setActiveTab('forms')} className="btn-secondary" style={{ width: 'auto', marginBottom: '1rem' }}>← Cancel</button>
          <h3 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{selectedForm.title}</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem' }}>{selectedForm.description}</p>
          {message && <div className="badge" style={{ display: 'block', marginBottom: '1.5rem' }}>{message}</div>}
          <form onSubmit={handleSubmitResponse}>
            {selectedForm.questions.map((q, i) => (
              <div key={i} className="form-group">
                <label htmlFor={`answer-${i}`} style={{ fontSize: '1rem', textTransform: 'none' }}>{q}</label>
                <textarea
                  id={`answer-${i}`}
                  value={answers[i].answer}
                  onChange={e => {
                    const a = [...answers];
                    a[i].answer = e.target.value;
                    setAnswers(a);
                  }}
                  required placeholder="Your response…" style={{ minHeight: 100 }}
                />
              </div>
            ))}
            <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }}>Submit Response</button>
          </form>
        </div>
      )}
    </div>
  );
};

const InfoRow = ({ label, value, sub }) => (
  <div>
    <div className="label-text" style={{ marginBottom: '0.2rem', color: 'var(--text-muted)' }}>{label}</div>
    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{value}</div>
    {sub && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{sub}</div>}
  </div>
);

export default StudentDashboard;
