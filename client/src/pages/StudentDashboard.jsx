import React, { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const StudentDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [entries, setEntries] = useState([]);
  const [forms, setForms] = useState([]);
  const [myResponses, setMyResponses] = useState([]);
  const [activeTab, setActiveTab] = useState('diary'); // 'diary', 'forms', 'completed', 'fill'
  const [selectedForm, setSelectedForm] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [message, setMessage] = useState('');
  const [selectedCompletedForm, setSelectedCompletedForm] = useState(null);
  
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  const fetchData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data: diaryData } = await axios.get(`http://localhost:5001/api/diary/${user._id}`, config);
      setEntries(diaryData);
      
      const { data: formData } = await axios.get('http://localhost:5001/api/forms', config);
      setForms(formData);

      const { data: responseData } = await axios.get('http://localhost:5001/api/forms/my-responses', config);
      setMyResponses(responseData);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user?.token) fetchData();
  }, [user]);

  const handleStartFill = (form) => {
    setSelectedForm(form);
    setAnswers(form.questions.map(q => ({ question: q, answer: '' })));
    setActiveTab('fill');
  };

  const handleSubmitResponse = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post(`http://localhost:5001/api/forms/${selectedForm._id}/responses`, { answers }, config);
      setMessage('Response submitted successfully!');
      fetchData(); // Refresh data
      setTimeout(() => {
        setMessage('');
        setActiveTab('forms');
      }, 2000);
    } catch (err) {
      setMessage('Failed to submit response.');
    }
  };

  return (
    <div className="dashboard-layout">
      <header className="dash-header">
        <div>
          <span className="badge" style={{ backgroundColor: '#f1f5f9', color: '#475569' }}>Student Clearance</span>
          <h2 style={{ lineHeight: '1.2', margin: 0 }}>Official Record Archive</h2>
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
        <button onClick={() => { setActiveTab('diary'); setSelectedCompletedForm(null); }} className={`tab-btn ${activeTab === 'diary' ? 'active' : ''}`}>My Diary</button>
        <button onClick={() => { setActiveTab('forms'); setSelectedCompletedForm(null); }} className={`tab-btn ${activeTab === 'forms' ? 'active' : ''}`}>Pending Forms</button>
        <button onClick={() => { setActiveTab('completed'); setSelectedCompletedForm(null); }} className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`}>Completed Forms</button>
      </div>

      {activeTab === 'diary' && (
        <>
          <div style={{ marginBottom: '1.5rem', fontSize: '1.1rem', fontWeight: '800' }}>
            Logged Entries ({entries.length})
          </div>
          <div className="diary-grid">
            {entries.length === 0 ? (
              <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>
                <p>No records found in the official archive.</p>
              </div>
            ) : (
              entries.map(entry => (
                <div key={entry._id} className="diary-card">
                  <div className="diary-date">{new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(entry.date))}</div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>{entry.topic}</h3>
                  <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--text-muted)', flex: 1, paddingBottom: '1rem' }}>
                    {entry.notes}
                  </p>
                  <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-color)', marginTop: 'auto', fontSize: '0.8rem', color: 'var(--text-main)', fontWeight: '600' }}>
                    Logged by: {entry.proctor?.name || 'Assigned Faculty'}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {activeTab === 'forms' && (
        <div className="diary-grid">
          {forms.length === 0 ? <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>No forms available at this time.</div> : forms.map(f => (
            <div key={f._id} className="diary-card">
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{f.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>{f.description}</p>
              <button onClick={() => handleStartFill(f)} className="btn-primary" style={{ marginTop: 'auto' }}>Open Form</button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'completed' && !selectedCompletedForm && (
        <div className="diary-grid">
          {myResponses.length === 0 ? <div className="surface-box" style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>No completed forms found.</div> : myResponses.map(r => (
            <div key={r._id} className="diary-card">
              <div className="diary-date">Submitted: {new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(r.createdAt))}</div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', flex: 1 }}>{r.form?.title || 'Unknown Form'}</h3>
              <button 
                onClick={() => setSelectedCompletedForm(r)} 
                className="btn-secondary" 
                style={{ marginTop: 'auto', width: '100%' }}
              >
                View Details
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'completed' && selectedCompletedForm && (
        <div className="surface-box">
          <button onClick={() => setSelectedCompletedForm(null)} className="btn-secondary" style={{ width: 'auto', marginBottom: '1.5rem' }}>← Back to Archive</button>
          <div className="diary-date" style={{ marginBottom: '0.5rem', marginTop: '1rem' }}>Submitted: {new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(selectedCompletedForm.createdAt))}</div>
          <h3 style={{ fontSize: '1.75rem', marginBottom: '2.5rem' }}>{selectedCompletedForm.form?.title || 'Unknown Form'}</h3>
          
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

      {activeTab === 'fill' && selectedForm && (
        <div className="surface-box">
          <button onClick={() => setActiveTab('forms')} className="btn-secondary" style={{ width: 'auto', marginBottom: '1rem' }}>← Cancel</button>
          <h3 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{selectedForm.title}</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem' }}>{selectedForm.description}</p>
          
          {message && <div className="badge" style={{ display: 'block', marginBottom: '1.5rem' }}>{message}</div>}

          <form onSubmit={handleSubmitResponse}>
            {selectedForm.questions.map((q, i) => (
              <div key={i} className="form-group">
                <label htmlFor={`answer-${i}`} style={{ fontSize: '1rem', color: 'var(--text-main)', textTransform: 'none' }}>{q}</label>
                <textarea 
                  id={`answer-${i}`}
                  name={`answer-${i}`}
                  value={answers[i].answer} 
                  onChange={(e) => {
                    const newAnswers = [...answers];
                    newAnswers[i].answer = e.target.value;
                    setAnswers(newAnswers);
                  }}
                  required
                  placeholder="Your response here..."
                  style={{ minHeight: '100px' }}
                />
              </div>
            ))}
            <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }}>Submit Formal Response</button>
          </form>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
