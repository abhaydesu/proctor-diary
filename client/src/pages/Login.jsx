import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError('Invalid credentials. Please verify your email and password, then try again.');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-content">
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <img src="/logo.png" alt="DSI Logo" className="auth-logo" />
          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.2rem' }}>Proctor Diary</h2>
          <p className="label-text" style={{ color: 'var(--text-muted)' }}>Dayananda Sagar Institutions</p>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '0.875rem', borderRadius: '6px', border: '1px solid #fecaca', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input 
              id="login-email"
              name="email"
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              placeholder="e.g. jdoe@institution.edu" 
              autoComplete="email"
            />
          </div>
          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input 
              id="login-password"
              name="password"
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              placeholder="Enter your security passcode" 
              autoComplete="current-password"
            />
          </div>
          <button type="submit" className="btn-primary">Sign In</button>
        </form>
        
        <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Do not have an account? <Link to="/register" className="black-link">Register</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
