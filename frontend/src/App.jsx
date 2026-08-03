import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Welcome from './pages/Welcome';
import Login from './pages/Login';
import Register from './pages/Register';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminDashboard from './pages/AdminDashboard';

// Role-based protected route — allows ?preview=true to bypass auth
const ProtectedRoute = ({ children, requiredRole }) => {
  const token = sessionStorage.getItem('token');

  // Check if this is a preview (guest) visit — allow through
  const params = new URLSearchParams(window.location.search);
  const isPreview = params.get('preview') === 'true';
  if (isPreview) return children;

  // Not logged in → send to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Role check
  if (requiredRole) {
    try {
      const user = JSON.parse(sessionStorage.getItem('user') || '{}');
      if (user.role !== requiredRole) {
        if (user.role === 'admin') return <Navigate to="/admin-dashboard" replace />;
        if (user.role === 'doctor') return <Navigate to="/doctor-dashboard" replace />;
        return <Navigate to="/dashboard" replace />;
      }
    } catch (e) {
      return <Navigate to="/login" replace />;
    }
  }

  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Role-protected routes (preview=true bypasses auth) */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute requiredRole="patient">
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor-dashboard"
          element={
            <ProtectedRoute requiredRole="doctor">
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
