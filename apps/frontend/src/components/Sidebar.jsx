import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const currentPath = location.pathname;

  const isActive = (path) => currentPath === path;
  const isAdmin = ['super_admin', 'admin'].includes(user?.role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar-container bg-[#f8f1fa] dark:bg-slate-950">
      <div className="sidebar-header">
        <div className="sidebar-logo shadow-sm text-on-primary">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
        </div>
        <div>
          <h1 className="sidebar-title dark:text-[#a286d5]">Pusat Sembako</h1>
          <p className="sidebar-subtitle text-on-surface-variant">Management System</p>
        </div>
      </div>

      <nav className="sidebar-nav hide-scrollbar">
        <Link to="/dashboard" className={`sidebar-link dark:text-slate-400 dark:hover:bg-slate-800 ${isActive('/dashboard') ? 'active dark:bg-slate-800 dark:text-white' : ''}`}>
          <span className="material-symbols-outlined">dashboard</span>
          Dashboard
        </Link>
        <Link to="/data-barang" className={`sidebar-link dark:text-slate-400 dark:hover:bg-slate-800 ${isActive('/data-barang') ? 'active dark:bg-slate-800 dark:text-white' : ''}`}>
          <span className="material-symbols-outlined" style={isActive('/data-barang') ? { fontVariationSettings: "'FILL' 1" } : {}}>inventory_2</span>
          Data Barang
        </Link>
        <Link to="/transaksi" className={`sidebar-link dark:text-slate-400 dark:hover:bg-slate-800 ${isActive('/transaksi') ? 'active dark:bg-slate-800 dark:text-white' : ''}`}>
          <span className="material-symbols-outlined" style={isActive('/transaksi') ? { fontVariationSettings: "'FILL' 1" } : {}}>receipt_long</span>
          Transaksi
        </Link>

        {isAdmin && (
          <>
            <Link to="/laporan" className={`sidebar-link dark:text-slate-400 dark:hover:bg-slate-800 ${isActive('/laporan') ? 'active dark:bg-slate-800 dark:text-white' : ''}`}>
              <span className="material-symbols-outlined" style={isActive('/laporan') ? { fontVariationSettings: "'FILL' 1" } : {}}>assessment</span>
              Laporan
            </Link>

            <div className="sidebar-section-title">
              <p className="text-on-surface-variant">Admin Tools</p>
            </div>

            <Link to="/pengguna" className={`sidebar-link dark:text-slate-400 dark:hover:bg-slate-800 ${isActive('/pengguna') ? 'active dark:bg-slate-800 dark:text-white' : ''}`}>
              <span className="material-symbols-outlined" style={isActive('/pengguna') ? { fontVariationSettings: "'FILL' 1" } : {}}>manage_accounts</span>
              Manajemen Pengguna
            </Link>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <button onClick={handleLogout} className="sidebar-logout w-full text-left bg-error/10 text-error hover:bg-error hover:text-on-error flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer">
          <span className="material-symbols-outlined">logout</span>
          <span className="font-bold text-sm">Keluar</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
