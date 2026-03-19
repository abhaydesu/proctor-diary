import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [proctorId, setProctorId] = useState('');
  const [proctors, setProctors] = useState([]);
  const [error, setError] = useState('');
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProctors = async () => {
      try {
        const { data } = await axios.get('http://localhost:5001/api/users/proctors');
        setProctors(data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchProctors();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(name, email, password, role, role === 'student' ? proctorId : null);
      navigate('/');
    } catch (err) {
      setError('Registration failed. Please check your inputs or try a different email address.');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-content">
        <div style={{ marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Create Account</h2>
          <p className="mono" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Register for system access.</p>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '0.875rem', borderRadius: '6px', border: '1px solid #fecaca', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input id="reg-name" name="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Legal Name" autoComplete="name" />
          </div>
          <div className="form-group">
            <label htmlFor="reg-email">Email Address</label>
            <input id="reg-email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Official Institutional Email" autoComplete="email" />
          </div>
          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <input id="reg-password" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Create strong password" autoComplete="new-password" />
          </div>
          <div className="form-group">
            <label htmlFor="reg-role">Designation</label>
            <select id="reg-role" name="role" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="student">Student</option>
              <option value="proctor">Proctor</option>
            </select>
          </div>
          {role === 'student' && (
            <div className="form-group">
              <label htmlFor="reg-proctor">Assigned Proctor (Optional)</label>
              <select id="reg-proctor" name="proctorId" value={proctorId} onChange={(e) => setProctorId(e.target.value)}>
                <option value="">-- Unassigned --</option>
                {proctors.map(p => (
                  <option key={p._id} value={p._id}>{p.name} ({p.email})</option>
                ))}
              </select>
            </div>
          )}
          <button type="submit" className="btn-primary">Complete Registration</button>
        </form>
        
        <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already registered? <Link to="/login" className="black-link">Sign In</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
