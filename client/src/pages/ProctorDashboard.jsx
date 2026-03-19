import React, { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const ProctorDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [students, setStudents] = useState([]);
  const [activeTab, setActiveTab] = useState('diary'); // 'diary', 'forms', 'responses', 'view-forms'
  
  // Diary State
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [diaryMessage, setDiaryMessage] = useState('');

  // Form Builder State
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [questions, setQuestions] = useState(['']);
  const [formMessage, setFormMessage] = useState('');

  // Responses State
  const [proctorForms, setProctorForms] = useState([]);
  const [selectedForm, setSelectedForm] = useState(null);
  const [formResponses, setFormResponses] = useState([]);

  const navigate = useNavigate();

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  const fetchData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data: studentData } = await axios.get('http://localhost:5001/api/users/students', config);
      setStudents(studentData);
      
      const { data: formData } = await axios.get('http://localhost:5001/api/forms', config);
      setProctorForms(formData);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user?.token) fetchData();
  }, [user]);

  const handleAddDiary = async (e) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0) {
      setDiaryMessage('Please select at least one student.');
      return;
    }
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post('http://localhost:5001/api/diary', { 
        studentIds: selectedStudentIds, 
        topic, 
        notes 
      }, config);
      setDiaryMessage('Entries successfully recorded.');
      setTopic(''); setNotes('');
      setSelectedStudentIds([]);
      setTimeout(() => setDiaryMessage(''), 3000);
    } catch (err) {
      setDiaryMessage('Failed to record entries.');
    }
  };

  const toggleStudentSelection = (id) => {
    setSelectedStudentIds(prev => 
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  const handleCreateForm = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.post('http://localhost:5001/api/forms', { 
        title: formTitle, 
        description: formDesc, 
        questions: questions.filter(q => q.trim() !== '') 
      }, config);
      setFormMessage('Form created successfully!');
      setFormTitle(''); setFormDesc(''); setQuestions(['']);
      setProctorForms([...proctorForms, data]);
      setTimeout(() => setFormMessage(''), 3000);
    } catch (err) {
      setFormMessage('Failed to create form.');
    }
  };

  const fetchResponses = async (formId) => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.get(`http://localhost:5001/api/forms/${formId}/responses`, config);
      setFormResponses(data);
      const form = proctorForms.find(f => f._id === formId);
      setSelectedForm(form);
      setActiveTab('responses');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="dashboard-layout">
      <header className="dash-header">
        <div>
          <span className="badge">Proctor Clearance</span>
          <h2 style={{ lineHeight: '1.2', margin: 0 }}>Faculty Dashboard</h2>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="label-text" style={{ marginBottom: '1rem' }}>
            User: <strong style={{color: 'var(--text-main)'}}>{user?.name}</strong><br/>
            Ref ID: <strong style={{color: 'var(--text-main)'}}>{user?._id}</strong>
          </div>
          <button onClick={() => { logout(); navigate('/login'); }} className="btn-secondary">Log Out Session</button>
        </div>
      </header>

      <div className="tabs-container">
        <button onClick={() => setActiveTab('diary')} className={`tab-btn ${activeTab === 'diary' ? 'active' : ''}`}>Diary Entries</button>
        <button onClick={() => setActiveTab('forms')} className={`tab-btn ${activeTab === 'forms' ? 'active' : ''}`}>Form Builder</button>
        <button onClick={() => setActiveTab('view-forms')} className={`tab-btn ${activeTab === 'view-forms' ? 'active' : ''}`}>My Forms</button>
      </div>

      {activeTab === 'diary' && (
        <div className="surface-box">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '2rem' }}>Append Official Log</h3>
          {diaryMessage && <div className="badge" style={{ display: 'block', marginBottom: '1rem' }}>{diaryMessage}</div>}
          <form onSubmit={handleAddDiary} style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 1fr) 2fr', gap: '2.5rem' }}>
            <div>
              <div className="form-group">
                <label>Select Students ({selectedStudentIds.length})</label>
                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1rem', background: 'var(--surface-alt)' }}>
                  {students.map(s => (
                    <div key={s._id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                      <input 
                        type="checkbox" 
                        checked={selectedStudentIds.includes(s._id)} 
                        onChange={() => toggleStudentSelection(s._id)}
                        id={`student-${s._id}`}
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <label htmlFor={`student-${s._id}`} style={{ margin: 0, textTransform: 'none', color: 'var(--text-main)', fontSize: '0.9rem', flex: 1, cursor: 'pointer' }}>
                        {s.name}
                      </label>
                    </div>
                  ))}
                  {students.length === 0 && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No assigned students.</p>}
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="log-topic">Log Topic</label>
                <input id="log-topic" name="topic" type="text" value={topic} onChange={(e) => setTopic(e.target.value)} required placeholder="e.g. Monthly Review" />
              </div>
              <button type="submit" className="btn-primary">Submit for {selectedStudentIds.length} Students</button>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="log-notes">Comprehensive Notes</label>
              <textarea id="log-notes" name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} required style={{ height: 'calc(100% - 35px)', resize: 'vertical' }} placeholder="Detail the official observation or record here..." />
            </div>
          </form>
        </div>
      )}

      {activeTab === 'forms' && (
        <div className="surface-box">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '2rem' }}>Build New Form</h3>
          {formMessage && <div className="badge" style={{ display: 'block', marginBottom: '1rem' }}>{formMessage}</div>}
          <form onSubmit={handleCreateForm}>
            <div className="form-group">
              <label htmlFor="form-title">Form Title</label>
              <input id="form-title" name="title" type="text" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="form-desc">Description</label>
              <input id="form-desc" name="description" type="text" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Questions</label>
              {questions.map((q, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input aria-label={`Question ${i+1}`} name={`question-${i}`} autoComplete="off" type="text" value={q} onChange={(e) => {
                    const newQs = [...questions];
                    newQs[i] = e.target.value;
                    setQuestions(newQs);
                  }} placeholder={`Question ${i+1}`} required />
                </div>
              ))}
              <button type="button" onClick={() => setQuestions([...questions, ''])} className="btn-secondary" style={{ width: 'auto', marginTop: '0.5rem' }}>+ Add Question</button>
            </div>
            <button type="submit" className="btn-primary">Generate Form</button>
          </form>
        </div>
      )}

      {activeTab === 'view-forms' && (
        <div className="diary-grid">
          {proctorForms.length === 0 ? <p>No forms created yet.</p> : proctorForms.map(f => (
            <div key={f._id} className="diary-card">
              <div className="diary-date">{f.questions.length} Questions</div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{f.title}</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', flex: 1 }}>{f.description}</p>
              <button onClick={() => fetchResponses(f._id)} className="btn-primary" style={{ marginTop: '1.5rem' }}>Review Responses</button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'responses' && selectedForm && (
        <div className="surface-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <div>
              <button onClick={() => setActiveTab('view-forms')} className="btn-secondary" style={{ width: 'auto', marginBottom: '1rem' }}>← Forms List</button>
              <h3 style={{ fontSize: '1.5rem' }}>{selectedForm.title}</h3>
            </div>
            <div className="badge">{formResponses.length} Submissions</div>
          </div>
          
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {formResponses.length === 0 ? <p>No responses submitted yet.</p> : formResponses.map(r => (
              <div key={r._id} className="diary-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                  <strong style={{ fontSize: '1.1rem' }}>{r.student?.name}</strong>
                  <span className="diary-date">{new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(r.createdAt))}</span>
                </div>
                {r.answers.map((a, i) => (
                  <div key={i} style={{ marginBottom: '1.25rem' }}>
                    <div className="label-text" style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Q: {a.question}</div>
                    <div style={{ fontSize: '1rem', fontWeight: '500' }}>{a.answer}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProctorDashboard;
