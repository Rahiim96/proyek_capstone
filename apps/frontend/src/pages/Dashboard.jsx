import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { laporanAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);
const formatTime   = (d) => d ? new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await laporanAPI.dashboard();
        setStats(res.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const penjualan  = stats?.penjualan  || {};
  const inventory  = stats?.inventory  || {};
  const recentTx   = stats?.recentTransaksi || [];
  const weekly     = stats?.weeklySales || [];

  const maxWeekly = weekly.reduce((m, d) => Math.max(m, Number(d.total)), 1);
  const dayNames  = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  return (
    <div className="bg-background text-on-surface flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col ml-64 min-h-screen">

        {/* Header */}
        <header className="fixed top-0 right-0 left-0 ml-64 z-40 bg-[#fef7fe]/80 dark:bg-slate-900/80 backdrop-blur-md flex items-center justify-between px-8 py-4 shadow-[0_12px_32px_rgba(112,73,179,0.06)]">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">search</span>
              <input className="w-full bg-[#f8f1fa] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-body font-medium placeholder:font-normal" placeholder="Cari barang atau transaksi..." type="text" />
            </div>
          </div>
          <div className="flex items-center gap-6 border-l border-outline-variant/20 pl-6 border-dashed">
            <button className="relative text-slate-600 hover:text-primary active:scale-95 transition-all">
              <span className="material-symbols-outlined text-2xl">notifications</span>
              {(inventory.stokMenipis > 0 || inventory.stokHabis > 0) && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-error rounded-full border-2 border-surface"></span>
              )}
            </button>
            <button className="w-10 h-10 flex items-center justify-center rounded-full text-slate-600 hover:bg-[#f3ebf5] transition-colors duration-200 active:scale-95">
              <span className="material-symbols-outlined">settings</span>
            </button>
            <div className="h-8 w-[1px] bg-outline-variant opacity-20"></div>
            <div className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity">
              <div className="text-right">
                <p className="text-sm font-bold text-on-surface">{user?.nama || 'Admin'}</p>
                <p className="text-[10px] text-on-surface-variant font-medium capitalize">{user?.role?.replace('_', ' ')}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-sm border-2 border-primary-container">
                {user?.nama?.charAt(0) || 'A'}
              </div>
            </div>
          </div>
        </header>

        <main className="pt-24 px-12 pb-12 flex-1 relative">
          <div className="max-w-7xl mx-auto">
            <header className="mb-10">
              <p className="text-on-surface-variant font-label text-sm mb-1 uppercase tracking-widest font-semibold">Ringkasan Performa</p>
              <h2 className="text-4xl font-headline font-extrabold text-on-surface tracking-tight">Dashboard Utama</h2>
            </header>

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center h-64">
                <div className="flex flex-col items-center gap-4">
                  <span className="material-symbols-outlined text-5xl text-primary animate-spin">progress_activity</span>
                  <p className="text-on-surface-variant font-medium">Memuat data dashboard...</p>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-error/10 border border-error/20 text-error mb-6">
                <span className="material-symbols-outlined">error</span>
                <p className="text-sm font-medium">{error} — Pastikan backend sudah berjalan.</p>
              </div>
            )}

            {!loading && stats && (
              <>
                {/* Stat Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                  <div className="bg-surface-container-lowest p-8 rounded-xl flex flex-col justify-between h-48 group hover:bg-surface-container-low transition-all duration-300">
                    <div className="flex justify-between items-start">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-2xl">payments</span>
                      </div>
                      <div className={`px-3 py-1 rounded-full flex items-center gap-1 ${Number(penjualan.persentasePerubahan) >= 0 ? 'bg-secondary-container' : 'bg-error/10'}`}>
                        <span className={`material-symbols-outlined text-sm font-bold ${Number(penjualan.persentasePerubahan) >= 0 ? 'text-on-secondary-container' : 'text-error'}`}>
                          {Number(penjualan.persentasePerubahan) >= 0 ? 'trending_up' : 'trending_down'}
                        </span>
                        <span className={`text-[11px] font-bold ${Number(penjualan.persentasePerubahan) >= 0 ? 'text-on-secondary-container' : 'text-error'}`}>
                          {Number(penjualan.persentasePerubahan) >= 0 ? '+' : ''}{penjualan.persentasePerubahan}%
                        </span>
                      </div>
                    </div>
                    <div>
                      <p className="text-on-surface-variant text-xs font-label uppercase tracking-wider mb-1">Total Sales (All Time)</p>
                      <h3 className="text-3xl font-headline font-bold text-on-surface">{formatRupiah(penjualan.totalAllTime)}</h3>
                    </div>
                  </div>

                  <div className="bg-surface-container-lowest p-8 rounded-xl flex flex-col justify-between h-48 group hover:bg-surface-container-low transition-all duration-300">
                    <div className="flex justify-between items-start">
                      <div className="w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center text-secondary">
                        <span className="material-symbols-outlined text-2xl">inventory</span>
                      </div>
                      <div className="bg-surface-container-high px-3 py-1 rounded-full flex items-center gap-1">
                        <span className="text-[11px] font-bold text-on-surface-variant tracking-tighter">Stable</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-on-surface-variant text-xs font-label uppercase tracking-wider mb-1">Active Inventory</p>
                      <h3 className="text-3xl font-headline font-bold text-on-surface">{inventory.totalSku?.toLocaleString('id-ID')} SKU</h3>
                    </div>
                  </div>

                  <div className="bg-surface-container-lowest p-8 rounded-xl flex flex-col justify-between h-48 group hover:bg-surface-container-low transition-all duration-300">
                    <div className="flex justify-between items-start">
                      <div className="w-12 h-12 bg-tertiary/10 rounded-full flex items-center justify-center text-tertiary">
                        <span className="material-symbols-outlined text-2xl">warning</span>
                      </div>
                      {(inventory.stokMenipis + inventory.stokHabis) > 0 && (
                        <div className="bg-error-container/20 px-3 py-1 rounded-full flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm font-bold text-error">priority_high</span>
                          <span className="text-[11px] font-bold text-error tracking-tighter">Action Required</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-on-surface-variant text-xs font-label uppercase tracking-wider mb-1">Stock Alerts</p>
                      <h3 className="text-3xl font-headline font-bold text-on-surface">
                        {(inventory.stokMenipis + inventory.stokHabis)} Items Low
                      </h3>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                    {/* Weekly Chart */}
                    <div className="bg-surface-container-lowest p-8 rounded-xl">
                      <div className="flex items-center justify-between mb-8">
                        <div>
                          <h4 className="text-xl font-headline font-bold text-on-surface">Weekly Sales</h4>
                          <p className="text-xs text-on-surface-variant">Laporan penjualan 7 hari terakhir</p>
                        </div>
                      </div>
                      <div className="flex items-end justify-between h-64 gap-4 px-2">
                        {weekly.length > 0 ? weekly.map((d, i) => {
                          const pct = maxWeekly > 0 ? (Number(d.total) / maxWeekly) * 100 : 0;
                          const dayIdx = new Date(d.tanggal).getDay();
                          return (
                            <div key={i} className="flex flex-col items-center gap-3 flex-1 group">
                              <div
                                className="w-full bg-primary rounded-t-lg transition-all duration-500 hover:bg-primary-dim relative"
                                style={{ height: `${Math.max(pct, 5)}%` }}
                              >
                                <div className="absolute -top-8 left-1/2 -translate-x-1/2 text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                  {formatRupiah(d.total)}
                                </div>
                              </div>
                              <span className="text-[10px] font-bold text-on-surface-variant">{dayNames[dayIdx]}</span>
                            </div>
                          );
                        }) : (
                          // Placeholder bars jika belum ada data
                          ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day, i) => (
                            <div key={i} className="flex flex-col items-center gap-3 flex-1">
                              <div className="w-full bg-primary/20 rounded-t-lg" style={{ height: `${20 + Math.random() * 60}%` }}></div>
                              <span className="text-[10px] font-bold text-on-surface-variant">{day}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Inventory Insight Banner */}
                    <div className="relative overflow-hidden bg-primary rounded-xl h-48 flex items-center px-12 text-on-primary">
                      <div className="relative z-10 max-w-sm">
                        <h4 className="text-2xl font-headline font-bold mb-2">Inventory Insights</h4>
                        <p className="text-sm opacity-80 leading-relaxed mb-4">
                          {inventory.stokMenipis > 0
                            ? `${inventory.stokMenipis} produk stok menipis & ${inventory.stokHabis} produk habis. Segera lakukan restock!`
                            : 'Semua stok dalam kondisi aman. Total asset: ' + formatRupiah(inventory.assetValue)}
                        </p>
                        <button 
                          onClick={() => navigate('/data-barang')}
                          className="bg-surface-container-lowest text-primary px-6 py-2 rounded-full text-xs font-bold hover:scale-105 transition-transform"
                        >
                          Lihat Data Barang
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Recent Transactions */}
                  <div className="bg-surface-container-lowest rounded-xl flex flex-col h-full overflow-hidden">
                    <div className="p-8 border-b border-outline-variant/10">
                      <div className="flex justify-between items-center mb-1">
                        <h4 className="text-xl font-headline font-bold text-on-surface">Recent Transactions</h4>
                      </div>
                      <p className="text-xs text-on-surface-variant">Aktivitas penjualan terbaru</p>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-2">
                      {recentTx.length === 0 ? (
                        <p className="text-center text-on-surface-variant text-sm py-8">Belum ada transaksi</p>
                      ) : recentTx.map((tx) => (
                        <div key={tx.id} className="flex items-center gap-4 p-4 hover:bg-surface-container-low rounded-xl transition-colors">
                          <div className="w-10 h-10 bg-secondary-container rounded-full flex items-center justify-center text-on-secondary-container">
                            <span className="material-symbols-outlined text-xl">shopping_bag</span>
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold text-on-surface truncate">{tx.pelangganNama}</p>
                            <p className="text-[10px] text-on-surface-variant">{tx.nomorTransaksi} • {formatTime(tx.createdAt)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-headline font-bold text-on-surface">{formatRupiah(tx.total)}</p>
                            <p className={`text-[10px] font-bold capitalize ${tx.status === 'sukses' ? 'text-secondary' : tx.status === 'pending' ? 'text-tertiary' : 'text-error'}`}>{tx.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="p-6 bg-surface-container">
                      <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/10">
                        <p className="text-[10px] text-on-surface-variant font-bold uppercase mb-2">Total Penjualan Hari Ini</p>
                        <div className="flex items-center justify-between">
                          <h5 className="text-lg font-headline font-bold text-primary">{formatRupiah(penjualan.hariIni)}</h5>
                          <span className="text-[10px] px-2 py-0.5 bg-secondary-container text-on-secondary-container rounded-full">
                            {penjualan.jumlahTransaksiHariIni} Transaksi
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
