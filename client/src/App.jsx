import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import ProctorDashboard from './pages/ProctorDashboard';
import StudentDashboard from './pages/StudentDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';

const roleRoutes = {
  student: '/student-dashboard',
  proctor: '/proctor-dashboard',
  super_admin: '/super-admin-dashboard',
};

const Home = () => {
  const { user } = React.useContext(AuthContext);
  return <Navigate to={user ? (roleRoutes[user.role] || '/login') : '/login'} />;
};

const AppRoutes = () => {
  const { user } = React.useContext(AuthContext);
  const dest = user ? (roleRoutes[user.role] || '/login') : '/login';

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login"    element={!user ? <Login />    : <Navigate to={dest} />} />
      <Route path="/register" element={!user ? <Register /> : <Navigate to={dest} />} />

      <Route
        path="/proctor-dashboard"
        element={user && user.role === 'proctor' ? <ProctorDashboard /> : <Navigate to="/login" />}
      />
      <Route
        path="/student-dashboard"
        element={user && user.role === 'student' ? <StudentDashboard /> : <Navigate to="/login" />}
      />
      <Route
        path="/super-admin-dashboard"
        element={user && user.role === 'super_admin' ? <SuperAdminDashboard /> : <Navigate to="/login" />}
      />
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
