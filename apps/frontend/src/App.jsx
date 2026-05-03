import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DataBarang from './pages/DataBarang';
import Transaksi from './pages/Transaksi';
import Laporan from './pages/Laporan';
import ManajemenPengguna from './pages/ManajemenPengguna';

// Protected route: redirect ke login jika belum login
// Tambahan RBAC (Role-Based Access Control)
function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Jika route ini punya batasan role, cek apakah user diizinkan
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// Public route: redirect ke dashboard jika sudah login
function PublicRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      
      {/* Semua role bisa akses */}
      <Route path="/dashboard"   element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/data-barang" element={<ProtectedRoute><DataBarang /></ProtectedRoute>} />
      <Route path="/transaksi"   element={<ProtectedRoute><Transaksi /></ProtectedRoute>} />
      
      {/* Hanya super_admin & admin yang bisa akses */}
      <Route path="/laporan"     element={<ProtectedRoute allowedRoles={['super_admin', 'admin']}><Laporan /></ProtectedRoute>} />
      <Route path="/pengguna"    element={<ProtectedRoute allowedRoles={['super_admin', 'admin']}><ManajemenPengguna /></ProtectedRoute>} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
