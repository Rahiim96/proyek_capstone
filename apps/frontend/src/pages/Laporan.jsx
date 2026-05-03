import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import { laporanAPI, transaksiAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

const Laporan = () => {
  const { user } = useAuth();
  const [stats,         setStats]         = useState(null);
  const [transaksiList, setTransaksiList] = useState([]);
  const [produkTerlaris,setProdukTerlaris]= useState([]);
  const [pagination,    setPagination]    = useState({ page:1, totalPages:1, total:0 });
  const [loading,       setLoading]       = useState(true);
  const [filterStatus,  setFilterStatus]  = useState('');
  const [page,          setPage]          = useState(1);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [lap, tx, produk] = await Promise.all([
        laporanAPI.penjualan({ page, limit: 10, ...(filterStatus && { status: filterStatus }) }),
        transaksiAPI.getAll({ page, limit: 10, ...(filterStatus && { status: filterStatus }) }),
        laporanAPI.produkTerlaris({ limit: 5 }),
      ]);
      setStats(lap.stats);
      setTransaksiList(tx.data);
      setPagination(tx.pagination);
      setProdukTerlaris(produk.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, filterStatus]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const maxSold = produkTerlaris.reduce((m, p) => Math.max(m, Number(p.total_terjual)), 1);

  const [exporting, setExporting] = useState(false);

  const handleExportPDF = async () => {
    try {
      setExporting(true);
      // Fetch data dengan limit besar agar semua transaksi masuk ke laporan
      const tx = await transaksiAPI.getAll({ limit: 1000, ...(filterStatus && { status: filterStatus }) });
      const allTransaksi = tx.data || [];

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();

      // Header
      doc.setFontSize(20);
      doc.text('Laporan Penjualan Pusat Sembako', pageWidth / 2, 22, { align: 'center' });
      
      doc.setFontSize(10);
      doc.setTextColor(100);
      const dateStr = `Dicetak pada: ${new Date().toLocaleString('id-ID')}`;
      doc.text(dateStr, pageWidth / 2, 30, { align: 'center' });

      let finalY = 40;

      if (stats) {
        doc.setFontSize(14);
        doc.setTextColor(0);
        doc.text('Ringkasan Statistik', 14, finalY);
        
        doc.setFontSize(10);
        doc.text(`Total Pendapatan: ${formatRupiah(stats.totalPendapatan)}`, 14, finalY + 8);
        doc.text(`Jumlah Transaksi: ${stats.jumlahTransaksi}`, 14, finalY + 14);
        doc.text(`Rata-rata Transaksi: ${formatRupiah(stats.rataRataKeranjang)}`, 14, finalY + 20);
        finalY += 30;
      }

      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text('Log Transaksi', 14, finalY);

      const tableData = allTransaksi.map(txItem => [
        txItem.nomorTransaksi,
        new Date(txItem.createdAt).toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }),
        txItem.pelangganNama || '-',
        txItem.kasirNama || '-',
        formatRupiah(txItem.total),
        txItem.status?.toUpperCase() || '-',
        txItem.metodePembayaran || '-'
      ]);

      autoTable(doc, {
        startY: finalY + 5,
        head: [['ID Transaksi', 'Waktu', 'Pelanggan', 'Kasir', 'Total', 'Status', 'Metode']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [112, 73, 179] },
        styles: { fontSize: 8 },
      });

      doc.save(`Laporan_Penjualan_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch (err) {
      console.error('Gagal mengekspor PDF:', err);
      alert('Gagal mengekspor laporan ke PDF. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="bg-background text-on-surface selection:bg-primary-container/30 min-h-screen">
      <Sidebar />

      {/* Header */}
      <header className="fixed top-0 right-0 left-0 ml-64 z-40 bg-[#fef7fe]/80 backdrop-blur-md flex items-center justify-between px-8 py-4 shadow-[0_12px_32px_rgba(112,73,179,0.06)]">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative w-full max-w-md">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">search</span>
            <input className="w-full bg-[#f8f1fa] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-body" placeholder="Cari laporan..." type="text" />
          </div>
        </div>
        <div className="flex items-center gap-3 pl-6 border-l border-outline-variant/20 border-dashed">
          <div className="text-right">
            <p className="text-sm font-bold text-on-surface">{user?.nama}</p>
            <p className="text-[10px] text-on-surface-variant font-medium capitalize">{user?.role?.replace('_',' ')}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-sm">
            {user?.nama?.charAt(0)}
          </div>
        </div>
      </header>

      <main className="ml-64 pt-24 px-12 pb-12 flex-1">
        <header className="mb-10 flex items-end justify-between">
          <div className="space-y-1">
            <span className="text-sm font-semibold tracking-widest text-on-surface-variant uppercase opacity-70">Analytics Dashboard</span>
            <h2 className="text-4xl font-extrabold font-headline text-on-surface tracking-tight">Laporan Penjualan</h2>
          </div>
          <div className="flex gap-3">
            <button onClick={handleExportPDF} disabled={exporting || loading} className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-dim text-on-primary font-label text-sm font-bold shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed">
              {exporting ? <span className="material-symbols-outlined text-lg animate-spin">progress_activity</span> : <span className="material-symbols-outlined text-lg">download</span>}
              {exporting ? 'Mengekspor...' : 'Unduh Laporan'}
            </button>
          </div>
        </header>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center h-48">
            <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
          </div>
        )}

        {!loading && (
          <>
            {/* Stats Cards */}
            <section className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
              <div className="md:col-span-2 p-8 rounded-3xl bg-surface-container-lowest flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors"></div>
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <span className="p-2 rounded-xl bg-primary-container/20 text-primary"><span className="material-symbols-outlined">payments</span></span>
                    <span className="text-sm font-bold text-on-surface-variant">Total Pendapatan</span>
                  </div>
                  <h3 className="text-5xl font-black font-headline text-on-surface mb-2">{formatRupiah(stats?.totalPendapatan)}</h3>
                </div>
              </div>
              <div className="p-8 rounded-3xl bg-surface-container-lowest flex flex-col justify-between border border-primary/5">
                <div className="flex items-center gap-2 mb-4">
                  <span className="p-2 rounded-xl bg-secondary-container/30 text-secondary"><span className="material-symbols-outlined">receipt</span></span>
                  <span className="text-sm font-bold text-on-surface-variant">Transaksi</span>
                </div>
                <h3 className="text-4xl font-bold font-headline text-on-surface mb-1">{stats?.jumlahTransaksi?.toLocaleString('id-ID')}</h3>
                <p className="text-xs text-on-surface-variant">Total semua transaksi</p>
              </div>
              <div className="p-8 rounded-3xl bg-surface-container-lowest flex flex-col justify-between border border-primary/5">
                <div className="flex items-center gap-2 mb-4">
                  <span className="p-2 rounded-xl bg-tertiary-container/30 text-tertiary"><span className="material-symbols-outlined">shopping_basket</span></span>
                  <span className="text-sm font-bold text-on-surface-variant">Rata-rata Transaksi</span>
                </div>
                <h3 className="text-4xl font-bold font-headline text-on-surface mb-1">{formatRupiah(stats?.rataRataKeranjang)}</h3>
                <p className="text-xs text-on-surface-variant">Per transaksi</p>
              </div>
            </section>

            {/* Charts + Produk Terlaris */}
            <section className="grid grid-cols-1 lg:grid-cols-5 gap-8 mb-10">
              {/* Category Chart — Produk Terlaris */}
              <div className="lg:col-span-3 p-10 rounded-[2.5rem] bg-surface-container text-on-surface relative overflow-hidden">
                <div className="relative z-10 h-full flex flex-col">
                  <div className="mb-8">
                    <h3 className="text-2xl font-bold font-headline">Produk Terlaris</h3>
                    <p className="text-sm text-on-surface-variant mt-1">Berdasarkan jumlah terjual dari semua transaksi sukses.</p>
                  </div>
                  <div className="flex-1 flex items-end gap-4 h-48">
                    {produkTerlaris.map((p, i) => {
                      const pct = maxSold > 0 ? (Number(p.total_terjual) / maxSold) * 100 : 5;
                      const colors = ['primary','secondary','tertiary','primary','secondary'];
                      return (
                        <div key={i} className={`flex-1 bg-${colors[i]}/20 rounded-t-2xl relative group`} style={{ height: `${Math.max(pct, 5)}%` }}>
                          <div className={`absolute bottom-0 left-0 w-full bg-${colors[i]} rounded-t-2xl`} style={{ height: '100%' }}></div>
                          <div className="absolute -top-10 left-1/2 -translate-x-1/2 text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-center">
                            {p.nama_produk?.split(' ').slice(0,2).join(' ')}<br/>{p.total_terjual} pcs
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex gap-4 mt-4">
                    {produkTerlaris.map((p, i) => (
                      <div key={i} className="flex-1 text-center">
                        <p className="text-[9px] font-bold text-on-surface-variant leading-tight">{p.nama_produk?.split(' ').slice(0,2).join(' ')}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Top 5 List */}
              <div className="lg:col-span-2 p-8 rounded-[2.5rem] bg-surface-container-lowest border border-primary/5 flex flex-col">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-bold font-headline">Top Produk</h3>
                </div>
                <div className="flex-1 space-y-6">
                  {produkTerlaris.map((p, i) => (
                    <div key={i} className="flex items-center justify-between group">
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                          {i + 1}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-on-surface">{p.nama_produk}</h4>
                          <p className="text-[10px] text-on-surface-variant">{p.kategori}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-on-surface">{Number(p.total_terjual)} Pcs</p>
                        <p className="text-[10px] text-secondary font-bold">{formatRupiah(p.total_pendapatan)}</p>
                      </div>
                    </div>
                  ))}
                  {produkTerlaris.length === 0 && (
                    <p className="text-center text-on-surface-variant text-sm py-8">Belum ada data</p>
                  )}
                </div>
              </div>
            </section>

            {/* Log Transaksi */}
            <section className="bg-surface-container-lowest rounded-[2.5rem] p-10 shadow-sm shadow-primary/5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                  <h3 className="text-2xl font-bold font-headline">Log Transaksi</h3>
                  <p className="text-sm text-on-surface-variant mt-1">Daftar lengkap aktivitas penjualan.</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex rounded-full bg-surface-container-low p-1">
                    {[{val:'', label:'Semua'},{val:'sukses',label:'Sukses'},{val:'pending',label:'Pending'},{val:'batal',label:'Batal'}].map(f => (
                      <button key={f.val} onClick={() => { setFilterStatus(f.val); setPage(1); }}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${filterStatus === f.val ? 'bg-white shadow-sm text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-separate border-spacing-y-4">
                  <thead>
                    <tr className="text-on-surface-variant text-[11px] font-bold uppercase tracking-widest">
                      <th className="pb-2 px-4">ID Transaksi</th>
                      <th className="pb-2">Waktu</th>
                      <th className="pb-2">Pelanggan</th>
                      <th className="pb-2">Kasir</th>
                      <th className="pb-2 text-right">Total</th>
                      <th className="pb-2 text-center">Status</th>
                      <th className="pb-2 text-center">Metode</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {transaksiList.length === 0 ? (
                      <tr><td colSpan={7} className="text-center py-12 text-on-surface-variant">Belum ada transaksi</td></tr>
                    ) : transaksiList.map((tx) => (
                      <tr key={tx.id} className="group hover:bg-surface-container-low transition-colors rounded-3xl">
                        <td className="py-5 px-4 font-bold rounded-l-2xl">{tx.nomorTransaksi}</td>
                        <td className="text-on-surface-variant">{new Date(tx.createdAt).toLocaleString('id-ID', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">
                              {tx.pelangganNama?.charAt(0)}
                            </div>
                            <span>{tx.pelangganNama}</span>
                          </div>
                        </td>
                        <td className="text-on-surface-variant">{tx.kasirNama || '-'}</td>
                        <td className="text-right font-bold">{formatRupiah(tx.total)}</td>
                        <td className="text-center">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                            tx.status === 'sukses' ? 'bg-secondary-container text-on-secondary-container' :
                            tx.status === 'pending' ? 'bg-tertiary-container text-on-tertiary-container' :
                            'bg-error/10 text-error'
                          }`}>{tx.status?.toUpperCase()}</span>
                        </td>
                        <td className="text-center capitalize rounded-r-2xl text-on-surface-variant">{tx.metodePembayaran}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-8 flex items-center justify-between">
                <p className="text-xs text-on-surface-variant">Menampilkan {transaksiList.length} dari {pagination.total} transaksi</p>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}
                    className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline/10 text-on-surface-variant hover:bg-surface-container transition-all disabled:opacity-40">
                    <span className="material-symbols-outlined text-lg">chevron_left</span>
                  </button>
                  {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => i+1).map(p => (
                    <button key={p} onClick={() => setPage(p)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${page===p ? 'bg-primary text-on-primary' : 'border border-outline/10 text-on-surface-variant hover:bg-surface-container'}`}>{p}</button>
                  ))}
                  <button onClick={() => setPage(p => Math.min(pagination.totalPages,p+1))} disabled={page===pagination.totalPages}
                    className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline/10 text-on-surface-variant hover:bg-surface-container transition-all disabled:opacity-40">
                    <span className="material-symbols-outlined text-lg">chevron_right</span>
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default Laporan;
