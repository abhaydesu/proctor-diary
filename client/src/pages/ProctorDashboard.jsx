import React, { useEffect, useState, useContext, useCallback, useRef } from 'react';
import axios from 'axios';
import ReportPrintView from '../components/ReportPrintView';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5001/api';
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

const ProctorDashboard = () => {
  const { user, logout, refreshUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('diary');

  // Students state
  const [allStudents, setAllStudents]       = useState([]);
  const [semFilter, setSemFilter]           = useState('all');
  const [selectedStudentDetail, setSelectedStudentDetail] = useState(null);
  const [studentAcademics, setStudentAcademics]           = useState(null);
  const [academicsLoading, setAcademicsLoading]           = useState(false);

  // Diary state
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [topic, setTopic]         = useState('');
  const [notes, setNotes]         = useState('');
  const [diaryMessage, setDiaryMessage] = useState('');

  // Form Builder state
  const [formTitle, setFormTitle]   = useState('');
  const [formDesc, setFormDesc]     = useState('');
  const [questions, setQuestions]   = useState(['']);
  const [formMessage, setFormMessage] = useState('');

  // Templates
  const BUILTIN_TEMPLATES = [
    {
      id: 'monthly-progress',
      name: 'Monthly Progress Review',
      description: 'Standard monthly check-in to assess academic progress and challenges.',
      questions: [
        'How would you rate your overall performance this month? (1–10)',
        'Which subjects are you finding most challenging and why?',
        'Have you completed all assignments and lab submissions on time?',
        'What support do you need from your proctor?',
        'Any personal concerns you wish to share?',
      ],
    },
    {
      id: 'attendance-performance',
      name: 'Attendance & Performance Check',
      description: 'Quick review of attendance, internal marks and any backlogs.',
      questions: [
        'What is your current attendance percentage?',
        'How many internals have you appeared for, and what were your marks?',
        'Do you have any active backlogs or re-exam registrations?',
        'Are there any attendance shortage warnings you have received?',
        'Remarks / additional comments',
      ],
    },
  ];
  const [customTemplates, setCustomTemplates] = useState([]);
  const [saveTplName, setSaveTplName] = useState('');
  const [showSaveTpl, setShowSaveTpl] = useState(false);

  // Meeting state
  const [meetSemesters, setMeetSemesters] = useState([]);
  const [meetDate, setMeetDate] = useState('');
  const [meetTime, setMeetTime] = useState('');
  const [meetRoom, setMeetRoom] = useState('');
  const [meetMessage, setMeetMessage] = useState('');

  // Forms / Responses state
  const [proctorForms, setProctorForms]   = useState([]);
  const [selectedForm, setSelectedForm]   = useState(null);
  const [formResponses, setFormResponses] = useState([]);

  // Report Builder state
  const [reportData, setReportData] = useState({});
  const [reportPhotoName, setReportPhotoName] = useState('');
  const [isPrintView, setIsPrintView] = useState(false);
  
  useEffect(() => { if (!user) navigate('/login'); }, [user, navigate]);

  const cfg = useCallback(() => ({
    headers: { Authorization: `Bearer ${user?.token}` },
  }), [user]);

  // Load custom templates from localStorage on mount
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('proctorFormTemplates') || '[]');
      setCustomTemplates(saved);
    } catch { /* ignore */ }
  }, []);

  const applyTemplate = (tpl) => {
    setFormTitle(tpl.name);
    setFormDesc(tpl.description);
    setQuestions([...tpl.questions]);
  };

  const saveAsTemplate = () => {
    if (!formTitle.trim() || !questions.some(q => q.trim())) return;
    const name = saveTplName.trim() || formTitle.trim();
    const newTpl = { id: Date.now().toString(), name, description: formDesc, questions: questions.filter(q => q.trim()) };
    const updated = [...customTemplates, newTpl];
    setCustomTemplates(updated);
    localStorage.setItem('proctorFormTemplates', JSON.stringify(updated));
    setSaveTplName('');
    setShowSaveTpl(false);
  };

  const deleteCustomTemplate = (id) => {
    const updated = customTemplates.filter(t => t.id !== id);
    setCustomTemplates(updated);
    localStorage.setItem('proctorFormTemplates', JSON.stringify(updated));
  };

  const fetchData = useCallback(async () => {
    if (!user?.token) return;
    try {
      refreshUser();
      const [{ data: studentData }, { data: formData }] = await Promise.all([
        axios.get(`${API}/users/students`, cfg()),
        axios.get(`${API}/forms`, cfg()),
      ]);
      setAllStudents(studentData);
      setProctorForms(formData);
    } catch (err) { console.error(err); }
  }, [user, cfg, refreshUser]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Compute displayed students based on semester filter
  const displayedStudents = semFilter === 'all'
    ? allStudents
    : allStudents.filter(s =>
        s.proctorAssignments?.some(
          a => a.semester === parseInt(semFilter, 10)
        )
      );

  // Group all students by semester for the overview panel
  const bySemester = SEMESTERS.reduce((acc, s) => {
    acc[s] = allStudents.filter(st => st.proctorAssignments?.some(a => a.semester === s));
    return acc;
  }, {});

  /* ── handlers ─────────────────────────────────────────────────── */
  const toggleStudent = (id) =>
    setSelectedStudentIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleAddDiary = async (e) => {
    e.preventDefault();
    if (!selectedStudentIds.length) { setDiaryMessage('Select at least one student.'); return; }
    try {
      await axios.post(`${API}/diary`, { studentIds: selectedStudentIds, topic, notes }, cfg());
      setDiaryMessage('Entries recorded successfully.');
      setTopic(''); setNotes(''); setSelectedStudentIds([]);
      setTimeout(() => setDiaryMessage(''), 3000);
    } catch { setDiaryMessage('Failed to record entries.'); }
  };

  const handleCreateForm = async (e) => {
    e.preventDefault();
    try {
      const { data } = await axios.post(`${API}/forms`, {
        title: formTitle, description: formDesc,
        questions: questions.filter(q => q.trim()),
      }, cfg());
      setFormMessage('Form created!');
      setFormTitle(''); setFormDesc(''); setQuestions(['']);
      setProctorForms(prev => [...prev, data]);
      setTimeout(() => setFormMessage(''), 3000);
    } catch { setFormMessage('Failed to create form.'); }
  };

  const handleScheduleMeeting = async (e) => {
    e.preventDefault();
    if (!meetSemesters.length || !meetDate || !meetTime || !meetRoom) {
      setMeetMessage('Please fill all fields and select at least one semester.');
      return;
    }
    try {
      const { data } = await axios.post(`${API}/forms`, {
        title: `Meeting Scheduled for ${meetDate}`,
        description: `Room: ${meetRoom}\nTime: ${meetTime}\nPlease fill out this meeting agenda and feedback.`,
        questions: ['Meeting Agenda', 'Feedback', 'Remarks'],
        targetSemesters: meetSemesters,
        isMeeting: true,
        meetingDetails: { date: meetDate, time: meetTime, room: meetRoom }
      }, cfg());
      setMeetMessage('Meeting scheduled and forms assigned to students!');
      setMeetSemesters([]); setMeetDate(''); setMeetTime(''); setMeetRoom('');
      setProctorForms(prev => [data, ...prev]);
      setTimeout(() => setMeetMessage(''), 4000);
    } catch { setMeetMessage('Failed to schedule meeting.'); }
  };

  const fetchResponses = async (formId) => {
    try {
      const { data } = await axios.get(`${API}/forms/${formId}/responses`, cfg());
      setFormResponses(data);
      setSelectedForm(proctorForms.find(f => f._id === formId));
      setActiveTab('responses');
    } catch (err) { console.error(err); }
  };

  /* ── Report Builder Handlers ───────────────────────────────────── */
  const handleOpenReportBuilder = async (form) => {
    try {
      // Fetch fresh form data to ensure we have the latest responses for absent lists
      const resResponses = await axios.get(`${API}/forms/${form._id}/responses`, cfg());
      const formResponses = resResponses.data;
      
      const existingReport = form.reportData || {};
      
      // Determine default agenda
      const defaultAgenda = existingReport.agenda?.length ? existingReport.agenda : [
        { item: 'Updating Previous Semester Result in the Mentor Diary', comments: 'Yes' },
        { item: 'Course Registration', comments: 'Yes' },
        { item: `Attendance status as on ${form.meetingDetails?.date || ''}`, comments: 'Nil' },
        { item: 'Ongoing theory and lab sessions', comments: 'Update with Exam details' },
        { item: 'Academic activities', comments: 'Nil' },
        { item: 'Online certified course (NPTEL)/Training courses if any', comments: 'Nil' },
        { item: 'Mini Project/Final year Internship/Technical seminar/MOOCS/project status', comments: '---' },
        { item: 'Other Issues', comments: 'Nil' },
      ];

      // Auto-populate absentees if not present (students who didn't fill the form? Or just empty manual table)
      // Since it's easier to manual fill, we default to empty if not there, or keep existing.
      const defaultAbsentees = existingReport.absentees?.length ? existingReport.absentees : [];

      setReportData({
        academicYear: existingReport.academicYear || '2024-2025',
        semesterType: existingReport.semesterType || 'ODD',
        meetingNumber: existingReport.meetingNumber || '',
        mentorName: existingReport.mentorName || user?.name || '',
        date: existingReport.date || form.meetingDetails?.date || '',
        description: existingReport.description || `The Mentor meeting for students was conducted on ${form.meetingDetails?.date || ''}.`,
        agenda: defaultAgenda,
        absentees: defaultAbsentees,
        remarks: existingReport.remarks || 'Nil',
        photoBase64: existingReport.photoBase64 || '',
      });
      setSelectedForm(form);
      setActiveTab('report-builder');
    } catch (err) { console.error(err); }
  };

  const handleReportPhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setReportData(prev => ({ ...prev, photoBase64: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveReport = async () => {
    try {
      await axios.put(`${API}/forms/${selectedForm._id}/report`, reportData, cfg());
      alert('Report saved successfully!');
      
      // Update local form state
      setProctorForms(prev => prev.map(f => f._id === selectedForm._id ? { ...f, reportData } : f));
      setActiveTab('view-meetings');
    } catch (err) {
      alert('Failed to save report.');
    }
  };

  const handleViewPrintReport = (form) => {
    setSelectedForm(form);
    setIsPrintView(true);
  };

  const fetchStudentAcademics = async (student) => {
    setSelectedStudentDetail(student);
    setStudentAcademics(null);
    setAcademicsLoading(true);
    try {
      const { data } = await axios.get(`${API}/users/${student._id}/academic`, cfg());
      setStudentAcademics(data);
    } catch (err) {
      console.error(err);
      setStudentAcademics({ error: 'Could not load academic details.' });
    } finally {
      setAcademicsLoading(false);
    }
  };

  /* ── Student list panel (shared between tabs) ─────────────────── */
  const StudentListPanel = ({ selectable = false, compact = false, onSelectStudent }) => (
    <div>
      {/* Semester filter bar */}
      <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <button
          onClick={() => setSemFilter('all')}
          style={{ padding: '0.35rem 0.85rem', borderRadius: 6, border: '1px solid var(--border-color)', background: semFilter === 'all' ? '#000' : 'var(--surface)', color: semFilter === 'all' ? '#fff' : 'var(--text-muted)', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
        >
          All ({allStudents.length})
        </button>
        {SEMESTERS.filter(s => bySemester[s]?.length > 0).map(s => (
          <button key={s}
            onClick={() => setSemFilter(String(s))}
            style={{ padding: '0.35rem 0.85rem', borderRadius: 6, border: '1px solid var(--border-color)', background: semFilter === String(s) ? 'var(--primary-color)' : 'var(--surface)', color: semFilter === String(s) ? '#fff' : 'var(--text-muted)', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
          >
            Sem {s} ({bySemester[s].length})
          </button>
        ))}
      </div>

      <div style={{ maxHeight: compact ? 220 : 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {displayedStudents.length === 0 && (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>No students for this filter.</p>
        )}
        {displayedStudents.map(s => (
          <div key={s._id}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0.75rem', borderRadius: 8, border: `1px solid ${selectable && selectedStudentIds.includes(s._id) ? 'var(--primary-color)' : 'var(--border-color)'}`, background: selectable && selectedStudentIds.includes(s._id) ? '#f0f9ff' : 'var(--surface)', cursor: (selectable || onSelectStudent) ? 'pointer' : 'default', transition: 'all 0.15s' }}
            onClick={() => {
              if (selectable) toggleStudent(s._id);
              else if (onSelectStudent) onSelectStudent(s);
            }}
          >
            {selectable && (
              <input type="checkbox" checked={selectedStudentIds.includes(s._id)} onChange={() => toggleStudent(s._id)} style={{ width: 16, height: 16, accentColor: 'var(--primary-color)', flexShrink: 0 }} onClick={e => e.stopPropagation()} />
            )}
            {s.imageBase64 ? (
              <img src={s.imageBase64} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
            ) : (
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', flexShrink: 0, border: '1px solid var(--border-color)' }}>
                {s.name?.charAt(0)}
              </div>
            )}
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.usn} · Sem {s.currentSemester}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  /* ── render ───────────────────────────────────────────────────── */
  if (isPrintView && selectedForm) {
    return <ReportPrintView form={selectedForm} onBack={() => setIsPrintView(false)} />;
  }

  return (
    <div className="dashboard-layout">
      <header className="dash-header">
        <div className="dash-header-left">
          <img src="/logo.png" alt="DSI Logo" className="dash-logo" />
          <div className="dash-title-group">
            <span className="badge">Proctor Clearance</span>
            <h2>Faculty Dashboard</h2>
          </div>
        </div>
        <div className="dash-header-right">
          <div className="label-text">
            {user?.name}<br />
            <span style={{ fontFamily: "'Space Mono', monospace" }}>{user?._id}</span>
          </div>
          <button onClick={() => { logout(); navigate('/login'); }} className="btn-secondary" style={{ width: 'auto' }}>Log Out Session</button>
        </div>
      </header>

      {/* Tabs */}
      <div className="tabs-container">
        <button onClick={() => setActiveTab('students')}   className={`tab-btn ${activeTab === 'students'   ? 'active' : ''}`}>My Students</button>
        <button onClick={() => setActiveTab('meeting')}    className={`tab-btn ${activeTab === 'meeting'    ? 'active' : ''}`}>Schedule Meeting</button>
        <button onClick={() => setActiveTab('diary')}      className={`tab-btn ${activeTab === 'diary'      ? 'active' : ''}`}>Diary Entries</button>
        <button onClick={() => setActiveTab('forms')}      className={`tab-btn ${activeTab === 'forms'      ? 'active' : ''}`}>Form Builder</button>
        <button onClick={() => setActiveTab('view-forms')} className={`tab-btn ${activeTab === 'view-forms' ? 'active' : ''}`}>My Forms</button>
        <button onClick={() => setActiveTab('view-meetings')} className={`tab-btn ${activeTab === 'view-meetings' ? 'active' : ''}`}>Past Meetings</button>
      </div>

      {/* ── Schedule Meeting tab ──────────────────────────────────── */}
      {activeTab === 'meeting' && (
        <div className="surface-box">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Schedule Meeting</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
            Schedule a meeting for specific semesters. This will automatically send a meeting log form to the relevant students to capture the agenda and feedback.
          </p>

          {meetMessage && <div className="badge" style={{ display: 'block', marginBottom: '1.5rem', background: meetMessage.includes('Failed') || meetMessage.includes('Please') ? '#fef2f2' : '#f0fdf4', color: meetMessage.includes('Failed') || meetMessage.includes('Please') ? '#dc2626' : '#16a34a' }}>{meetMessage}</div>}

          <form onSubmit={handleScheduleMeeting} style={{ display: 'grid', gap: '2rem' }}>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 1fr) 2fr', gap: '2.5rem' }}>
              <div>
                <p className="label-text" style={{ marginBottom: '1rem' }}>Select Semesters to Assign</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {SEMESTERS.map(s => {
                    const count = bySemester[s]?.length || 0;
                    if (count === 0) return null;
                    return (
                      <label key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--surface-alt)', border: `1px solid ${meetSemesters.includes(s) ? 'var(--primary-color)' : 'var(--border-color)'}`, padding: '0.6rem 0.85rem', borderRadius: 6, cursor: 'pointer', transition: 'all 0.15s' }}>
                        <input 
                          type="checkbox" 
                          checked={meetSemesters.includes(s)}
                          onChange={(e) => {
                            if (e.target.checked) setMeetSemesters(prev => [...prev, s]);
                            else setMeetSemesters(prev => prev.filter(x => x !== s));
                          }}
                          style={{ accentColor: 'var(--primary-color)' }}
                        />
                        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Sem {s} <span style={{ color: 'var(--text-muted)' }}>({count})</span></span>
                      </label>
                    );
                  })}
                </div>
                {allStudents.length === 0 && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No assigned students in any semester.</p>}
              </div>

              <div style={{ display: 'grid', gap: '1.25rem', alignContent: 'start' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Meeting Date</label>
                    <input type="date" value={meetDate} onChange={e => setMeetDate(e.target.value)} required />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Meeting Time</label>
                    <input type="time" value={meetTime} onChange={e => setMeetTime(e.target.value)} required />
                  </div>
                </div>
                
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Room Number / Link</label>
                  <input type="text" value={meetRoom} onChange={e => setMeetRoom(e.target.value)} placeholder="e.g. EC-401 or GMeet Link" required />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
              <button type="submit" className="btn-primary" style={{ minWidth: 200 }}>Initiate Meeting</button>
            </div>
            
          </form>
        </div>
      )}

      {/* ── My Students tab ─────────────────────────────────────── */}
      {activeTab === 'students' && !selectedStudentDetail && (
        <div className="surface-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.25rem', margin: 0 }}>Assigned Students</h3>
            <span style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {allStudents.length} total — click a student to view academics
            </span>
          </div>
          <StudentListPanel selectable={false} compact={false} onSelectStudent={fetchStudentAcademics} />
        </div>
      )}

      {/* ── Student Academic Detail Panel ────────────────────────── */}
      {activeTab === 'students' && selectedStudentDetail && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <button onClick={() => { setSelectedStudentDetail(null); setStudentAcademics(null); }}
            className="btn-secondary" style={{ width: 'auto', alignSelf: 'flex-start' }}>← Back to Students
          </button>

          {/* Student identity */}
          <div className="surface-box" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', border: '2px solid var(--border-color)', flexShrink: 0 }}>
              {selectedStudentDetail.name?.charAt(0)}
            </div>
            <div>
              <h3 style={{ fontSize: '1.3rem', margin: 0 }}>{selectedStudentDetail.name}</h3>
              <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                {selectedStudentDetail.usn} · Semester {selectedStudentDetail.currentSemester}
              </div>
            </div>
          </div>

          {academicsLoading ? (
            <div className="surface-box" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>Loading academic details…</div>
          ) : studentAcademics?.error ? (
            <div className="surface-box" style={{ color: '#dc2626' }}>{studentAcademics.error}</div>
          ) : studentAcademics ? (
            <>
              {/* Previous education */}
              <div className="surface-box">
                <p className="label-text" style={{ marginBottom: '1.25rem' }}>Previous Education</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  <div>
                    <p style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>10th Standard</p>
                    {studentAcademics.academicDetails?.tenth?.percentage != null ? (
                      <div style={{ display: 'grid', gap: '0.4rem' }}>
                        <AcaRow label="Percentage" value={`${studentAcademics.academicDetails.tenth.percentage}%`} />
                        <AcaRow label="Board"      value={studentAcademics.academicDetails.tenth.board} />
                        <AcaRow label="Year"       value={studentAcademics.academicDetails.tenth.year} />
                        <AcaRow label="School"     value={studentAcademics.academicDetails.tenth.school} />
                      </div>
                    ) : <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Not filled</span>}
                  </div>
                  <div>
                    <p style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>12th / PUC</p>
                    {studentAcademics.academicDetails?.twelfth?.percentage != null ? (
                      <div style={{ display: 'grid', gap: '0.4rem' }}>
                        <AcaRow label="Percentage" value={`${studentAcademics.academicDetails.twelfth.percentage}%`} />
                        <AcaRow label="Board"      value={studentAcademics.academicDetails.twelfth.board} />
                        <AcaRow label="Year"       value={studentAcademics.academicDetails.twelfth.year} />
                        <AcaRow label="School"     value={studentAcademics.academicDetails.twelfth.school} />
                      </div>
                    ) : <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Not filled</span>}
                  </div>
                </div>
              </div>

              {/* Entrance Exam */}
              {studentAcademics.academicDetails?.entranceExam?.examType && (
                <div className="surface-box">
                  <p className="label-text" style={{ marginBottom: '1.25rem' }}>Entrance Exam</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem' }}>
                    <AcaRow label="Exam"  value={studentAcademics.academicDetails.entranceExam.examType} />
                    <AcaRow label="Score" value={studentAcademics.academicDetails.entranceExam.score} />
                    <AcaRow label="Rank"  value={studentAcademics.academicDetails.entranceExam.rank} />
                    <AcaRow label="Year"  value={studentAcademics.academicDetails.entranceExam.year} />
                  </div>
                </div>
              )}

              {/* Semester CGPA */}
              <div className="surface-box">
                <p className="label-text" style={{ marginBottom: '1.25rem' }}>Semester CGPA Progress</p>
                {studentAcademics.academicDetails?.semesterCGPA?.length ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
                    {studentAcademics.academicDetails.semesterCGPA
                      .sort((a, b) => a.semester - b.semester)
                      .map(row => (
                        <div key={row.semester} style={{ background: 'var(--surface-alt)', borderRadius: 10, padding: '0.875rem 1rem', border: '1px solid var(--border-color)' }}>
                          <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>SEM {row.semester}</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{row.cgpa}</div>
                          {row.backlogs > 0 && (
                            <div style={{ fontSize: '0.75rem', color: '#dc2626', fontWeight: 600, marginTop: '0.2rem' }}>{row.backlogs} backlog{row.backlogs > 1 ? 's' : ''}</div>
                          )}
                          {/* CGPA progress bar */}
                          <div style={{ marginTop: '0.5rem', height: 4, background: 'var(--border-color)', borderRadius: 2, overflow: 'hidden' }}>
                            <div style={{ width: `${(row.cgpa / 10) * 100}%`, height: '100%', background: row.cgpa >= 8 ? '#16a34a' : row.cgpa >= 6 ? '#ca8a04' : '#dc2626', borderRadius: 2, transition: 'width 0.5s' }} />
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No semester CGPA data entered yet.</p>
                )}
              </div>
            {/* Certificates */}
            <div className="surface-box">
              <p className="label-text" style={{ marginBottom: '1.25rem' }}>Certifications & Achievements</p>
              {studentAcademics.academicDetails?.certificates?.length ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
                  {studentAcademics.academicDetails.certificates.map(cert => (
                    <div key={cert._id} style={{ background: 'var(--surface-alt)', borderRadius: 10, padding: '0.875rem 1rem', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '1rem', wordBreak: 'break-word' }}>{cert.title}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(cert.uploadedAt).toLocaleDateString()}
                      </div>
                      <a href={cert.fileBase64} download={`${cert.title}.pdf`} className="btn-secondary" style={{ marginTop: 'auto', textDecoration: 'none', textAlign: 'center', padding: '0.4rem', fontSize: '0.85rem' }}>
                        Download File
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No certificates uploaded.</p>
              )}
            </div>
            </>
          ) : null}
        </div>
      )}

      {/* ── Diary tab ───────────────────────────────────────────── */}
      {activeTab === 'diary' && (
        <div className="surface-box">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '2rem' }}>Append Official Log</h3>
          {diaryMessage && <div className="badge" style={{ display: 'block', marginBottom: '1rem' }}>{diaryMessage}</div>}

          <form onSubmit={handleAddDiary} style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 1fr) 2fr', gap: '2.5rem' }}>
            <div>
              <div className="form-group">
                <label>Select Students ({selectedStudentIds.length})</label>
                <StudentListPanel selectable compact />
              </div>
              <div className="form-group">
                <label htmlFor="log-topic">Log Topic</label>
                <input id="log-topic" type="text" value={topic} onChange={e => setTopic(e.target.value)} required placeholder="e.g. Monthly Review" />
              </div>
              <button type="submit" className="btn-primary">Submit for {selectedStudentIds.length || 0} Students</button>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="log-notes">Comprehensive Notes</label>
              <textarea id="log-notes" value={notes} onChange={e => setNotes(e.target.value)} required style={{ height: 'calc(100% - 35px)', resize: 'vertical' }} placeholder="Detail the official observation or record here…" />
            </div>
          </form>
        </div>
      )}

      {/* ── Form Builder tab ────────────────────────────────────── */}
      {activeTab === 'forms' && (
        <div className="surface-box">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>Build New Form</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.75rem' }}>Pick a template to get started quickly, or build from scratch.</p>

          {/* Templates row */}
          <div style={{ marginBottom: '2rem' }}>
            <p className="label-text" style={{ marginBottom: '0.85rem' }}>Templates</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem' }}>
              {[...BUILTIN_TEMPLATES, ...customTemplates].map(tpl => (
                <div key={tpl.id} style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: '1rem 1.1rem', background: 'var(--surface-alt)', display: 'flex', flexDirection: 'column', gap: '0.5rem', position: 'relative' }}>
                  {/* Delete button for custom templates */}
                  {customTemplates.some(c => c.id === tpl.id) && (
                    <button
                      type="button"
                      onClick={() => deleteCustomTemplate(tpl.id)}
                      style={{ position: 'absolute', top: 8, right: 8, border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem', lineHeight: 1, padding: '0.15rem 0.35rem', borderRadius: 4 }}
                      title="Delete template"
                    >✕</button>
                  )}
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: customTemplates.some(c => c.id === tpl.id) ? '#7c3aed' : 'var(--primary-color)', letterSpacing: '0.06em' }}>
                    {customTemplates.some(c => c.id === tpl.id) ? 'Custom' : 'Built-in'}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', lineHeight: 1.25 }}>{tpl.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5, flex: 1 }}>{tpl.questions.length} questions</div>
                  <button
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="btn-secondary"
                    style={{ marginTop: '0.35rem', padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                  >Use Template</button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.75rem' }}>
          {formMessage && <div className="badge" style={{ display: 'block', marginBottom: '1rem' }}>{formMessage}</div>}
          <form onSubmit={handleCreateForm}>
            <div className="form-group">
              <label htmlFor="form-title">Form Title</label>
              <input id="form-title" type="text" value={formTitle} onChange={e => setFormTitle(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="form-desc">Description</label>
              <input id="form-desc" type="text" value={formDesc} onChange={e => setFormDesc(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Questions</label>
              {questions.map((q, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input aria-label={`Question ${i + 1}`} type="text" value={q} onChange={e => { const qs = [...questions]; qs[i] = e.target.value; setQuestions(qs); }} placeholder={`Question ${i + 1}`} required />
                  {questions.length > 1 && (
                    <button type="button" onClick={() => setQuestions(prev => prev.filter((_, idx) => idx !== i))} style={{ border: '1px solid var(--border-color)', background: 'var(--surface-alt)', borderRadius: 6, padding: '0 0.6rem', cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0, fontSize: '1rem' }}>✕</button>
                  )}
                </div>
              ))}
              <button type="button" onClick={() => setQuestions([...questions, ''])} className="btn-secondary" style={{ width: 'auto', marginTop: '0.5rem' }}>+ Add Question</button>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '1rem' }}>
              <button type="submit" className="btn-primary">Generate Form</button>
              <button
                type="button"
                onClick={() => setShowSaveTpl(p => !p)}
                className="btn-secondary"
                style={{ fontSize: '0.85rem' }}
              >💾 Save as Template</button>
            </div>

            {showSaveTpl && (
              <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center', background: 'var(--surface-alt)', padding: '0.875rem 1rem', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                <input
                  type="text" value={saveTplName}
                  onChange={e => setSaveTplName(e.target.value)}
                  placeholder={formTitle || 'Template name…'}
                  style={{ flex: 1, padding: '0.45rem 0.75rem', border: '1px solid var(--border-color)', borderRadius: 6, fontFamily: 'inherit', fontSize: '0.875rem' }}
                />
                <button type="button" onClick={saveAsTemplate} className="btn-primary" style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}>Save</button>
                <button type="button" onClick={() => setShowSaveTpl(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1.1rem' }}>✕</button>
              </div>
            )}
          </form>
          </div>
        </div>
      )}

      {/* ── My Forms tab ────────────────────────────────────────── */}
      {activeTab === 'view-forms' && (
        <div className="diary-grid">
          {proctorForms.filter(f => !f.isMeeting).length === 0 ? (
            <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>No standard forms created yet.</div>
          ) : proctorForms.filter(f => !f.isMeeting).map(f => (
            <div key={f._id} className="diary-card">
              <div className="diary-date">{f.questions.length} Questions</div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{f.title}</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', flex: 1 }}>{f.description}</p>
              <button onClick={() => fetchResponses(f._id)} className="btn-primary" style={{ marginTop: '1.5rem' }}>Review Responses</button>
            </div>
          ))}
        </div>
      )}

      {/* ── Past Meetings tab ───────────────────────────────────── */}
      {activeTab === 'view-meetings' && (
        <div className="diary-grid">
          {proctorForms.filter(f => f.isMeeting).length === 0 ? (
            <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>No meetings scheduled yet.</div>
          ) : proctorForms.filter(f => f.isMeeting).map(f => (
            <div key={f._id} className="diary-card">
              <span className="badge" style={{ alignSelf: 'flex-start', marginBottom: '0.5rem' }}>Meeting Log</span>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{f.title}</h3>
              {f.meetingDetails && (
                <div style={{ display: 'grid', gap: '0.2rem', marginBottom: '0.5rem', fontFamily: "'Space Mono', monospace", fontSize: '0.8rem', color: 'var(--text-main)' }}>
                  <div>📅 {f.meetingDetails.date}</div>
                  <div>⏰ {f.meetingDetails.time}</div>
                  <div>📍 {f.meetingDetails.room}</div>
                </div>
              )}
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem', flex: 1 }}>{f.description}</p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto' }}>
                <button onClick={() => fetchResponses(f._id)} className="btn-secondary" style={{ flex: 1 }}>Review Remarks</button>
                <button onClick={() => handleOpenReportBuilder(f)} className="btn-primary" style={{ flex: 1 }}>
                  {f.reportData?.academicYear ? 'Edit Report' : 'Draft Report'}
                </button>
                {f.reportData?.academicYear && (
                  <button onClick={() => handleViewPrintReport(f)} className="btn-primary" style={{ width: '100%' }}>Print Report</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Responses tab ───────────────────────────────────────── */}
      {activeTab === 'responses' && selectedForm && (
        <div className="surface-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <div>
              <button onClick={() => setActiveTab(selectedForm.isMeeting ? 'view-meetings' : 'view-forms')} className="btn-secondary" style={{ width: 'auto', marginBottom: '1rem' }}>← Back to List</button>
              <h3 style={{ fontSize: '1.5rem' }}>{selectedForm.title}</h3>
            </div>
            <div className="badge">{formResponses.length} Submissions</div>
          </div>

          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {formResponses.length === 0 ? (
              <p>No responses submitted yet.</p>
            ) : formResponses.map(r => (
              <div key={r._id} className="diary-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                  <strong style={{ fontSize: '1.1rem' }}>{r.student?.name}</strong>
                  <span className="diary-date">{new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(r.createdAt))}</span>
                </div>
                {r.answers.map((a, i) => (
                  <div key={i} style={{ marginBottom: '1.25rem' }}>
                    <div className="label-text" style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Q: {a.question}</div>
                    <div style={{ fontSize: '1rem', fontWeight: 500 }}>{a.answer}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Report Builder tab ─────────────────────────────────────── */}
      {activeTab === 'report-builder' && selectedForm && (
        <div className="surface-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <div>
              <button onClick={() => setActiveTab('view-meetings')} className="btn-secondary" style={{ width: 'auto', marginBottom: '1rem' }}>← Back to Meetings</button>
              <h3 style={{ fontSize: '1.5rem' }}>Mentor Meeting Report Builder</h3>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '2.5rem' }}>
            {/* Basic Info */}
            <div>
              <h4 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>1. Basic Setup</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label>Academic Year</label><input type="text" value={reportData.academicYear} onChange={e => setReportData({ ...reportData, academicYear: e.target.value })} placeholder="e.g. 2024-2025" /></div>
                <div className="form-group"><label>Semester Type</label><input type="text" value={reportData.semesterType} onChange={e => setReportData({ ...reportData, semesterType: e.target.value })} placeholder="e.g. ODD" /></div>
                <div className="form-group"><label>Meeting Number</label><input type="text" value={reportData.meetingNumber} onChange={e => setReportData({ ...reportData, meetingNumber: e.target.value })} placeholder="e.g. III" /></div>
                <div className="form-group"><label>Date (DD/MM/YYYY)</label><input type="text" value={reportData.date} onChange={e => setReportData({ ...reportData, date: e.target.value })} /></div>
              </div>
              <div className="form-group">
                <label>Meeting Description</label>
                <textarea value={reportData.description} onChange={e => setReportData({ ...reportData, description: e.target.value })} rows={2}></textarea>
              </div>
            </div>

            {/* Agenda Table */}
            <div>
              <h4 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>2. Agenda & Comments</h4>
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                {reportData.agenda.map((row, i) => (
                  <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="text" value={row.item} onChange={e => { const a = [...reportData.agenda]; a[i].item = e.target.value; setReportData({ ...reportData, agenda: a }); }} style={{ flex: 2 }} />
                    <input type="text" value={row.comments} onChange={e => { const a = [...reportData.agenda]; a[i].comments = e.target.value; setReportData({ ...reportData, agenda: a }); }} style={{ flex: 1 }} placeholder="Comments" />
                    <button onClick={() => setReportData({ ...reportData, agenda: reportData.agenda.filter((_, idx) => idx !== i) })} className="btn-secondary" style={{ width: 'auto', padding: '0 0.5rem' }}>✕</button>
                  </div>
                ))}
                <button onClick={() => setReportData({ ...reportData, agenda: [...reportData.agenda, { item: '', comments: '' }] })} className="btn-secondary" style={{ width: 'auto', marginTop: '0.5rem', alignSelf: 'flex-start' }}>+ Add Row</button>
              </div>
            </div>

            {/* Absentees Table */}
            <div>
              <h4 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>3. Absentees List</h4>
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                {reportData.absentees.map((row, i) => (
                  <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="text" value={row.usn} onChange={e => { const a = [...reportData.absentees]; a[i].usn = e.target.value; setReportData({ ...reportData, absentees: a }); }} placeholder="USN" style={{ width: 120 }} />
                    <input type="text" value={row.name} onChange={e => { const a = [...reportData.absentees]; a[i].name = e.target.value; setReportData({ ...reportData, absentees: a }); }} placeholder="Name" style={{ flex: 1 }} />
                    <input type="text" value={row.remarks} onChange={e => { const a = [...reportData.absentees]; a[i].remarks = e.target.value; setReportData({ ...reportData, absentees: a }); }} placeholder="Remarks" style={{ flex: 1 }} />
                    <input type="text" value={row.action} onChange={e => { const a = [...reportData.absentees]; a[i].action = e.target.value; setReportData({ ...reportData, absentees: a }); }} placeholder="Action Taken" style={{ flex: 1 }} />
                    <button onClick={() => setReportData({ ...reportData, absentees: reportData.absentees.filter((_, idx) => idx !== i) })} className="btn-secondary" style={{ width: 'auto', padding: '0 0.5rem' }}>✕</button>
                  </div>
                ))}
                <button onClick={() => setReportData({ ...reportData, absentees: [...reportData.absentees, { usn: '', name: '', remarks: '', action: '' }] })} className="btn-secondary" style={{ width: 'auto', marginTop: '0.5rem', alignSelf: 'flex-start' }}>+ Add Absentee Row</button>
              </div>
            </div>

            {/* Final Info */}
            <div>
              <h4 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>4. Final Details</h4>
              <div className="form-group">
                <label>Overall Remarks (if any)</label>
                <input type="text" value={reportData.remarks} onChange={e => setReportData({ ...reportData, remarks: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Reference Photo</label>
                {reportData.photoBase64 && (
                  <img src={reportData.photoBase64} alt="Preview" style={{ height: 120, objectFit: 'contain', display: 'block', marginBottom: '0.5rem', border: '1px solid var(--border-color)', borderRadius: 8 }} />
                )}
                <input type="file" accept="image/*" onChange={handleReportPhotoUpload} style={{ display: 'block', width: '100%', padding: '0.5rem' }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
              <button onClick={handleSaveReport} className="btn-primary" style={{ width: 150 }}>Save Report</button>
              <button onClick={() => { handleSaveReport(); handleViewPrintReport(selectedForm); }} className="btn-secondary" style={{ width: 'auto' }}>Save and Preview</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const AcaRow = ({ label, value }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
    <span style={{ fontFamily: "'Space Mono', monospace", fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
    <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{value ?? '—'}</span>
  </div>
);

export default ProctorDashboard;
