import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import ProctorDashboard from './pages/ProctorDashboard';
import StudentDashboard from './pages/StudentDashboard';

const Home = () => {
  const { user } = React.useContext(AuthContext);
  return <Navigate to={user ? `/${user.role}-dashboard` : '/login'} />;
};

const AppRoutes = () => {
  const { user } = React.useContext(AuthContext);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={!user ? <Login /> : <Navigate to={`/${user.role}-dashboard`} />} />
      <Route path="/register" element={!user ? <Register /> : <Navigate to={`/${user.role}-dashboard`} />} />
      
      {/* Protected Routes placeholder */}
      <Route path="/proctor-dashboard" element={user && user.role === 'proctor' ? <ProctorDashboard /> : <Navigate to="/login" />} />
      <Route path="/student-dashboard" element={user && user.role === 'student' ? <StudentDashboard /> : <Navigate to="/login" />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
