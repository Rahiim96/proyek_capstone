import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import { barangAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

const KATEGORI_LIST = ['Beras', 'Minyak', 'Gula', 'Tepung', 'Telur', 'Bumbu', 'Mie', 'Kebersihan', 'Minuman', 'Susu', 'Kopi', 'Teh', 'Makanan Kaleng', 'Sayuran', 'Lainnya'];

const emptyForm = { sku: '', namaProduk: '', kategori: 'Beras', satuan: 'pcs', hargaBeli: '', hargaJual: '', stok: '', stokMinimum: 10, deskripsi: '' };

const DataBarang = () => {
  const { user } = useAuth();
  const [data,       setData]       = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [search,     setSearch]     = useState('');
  const [kategori,   setKategori]   = useState('');
  const [page,       setPage]       = useState(1);

  // Modal state
  const [showModal,   setShowModal]   = useState(false);
  const [editItem,    setEditItem]    = useState(null);
  const [form,        setForm]        = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [formError,   setFormError]   = useState('');

  // Confirm delete
  const [deleteId,    setDeleteId]    = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await barangAPI.getAll({ search, kategori, page, limit: 10 });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, kategori, page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Debounce search
  useEffect(() => { setPage(1); }, [search, kategori]);

  const openAdd = () => { setEditItem(null); setForm(emptyForm); setFormError(''); setShowModal(true); };
  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      sku: item.sku, namaProduk: item.namaProduk, kategori: item.kategori,
      satuan: item.satuan, hargaBeli: item.hargaBeli, hargaJual: item.hargaJual,
      stok: item.stok, stokMinimum: item.stokMinimum, deskripsi: item.deskripsi || '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
    try {
      if (editItem) {
        await barangAPI.update(editItem.id, form);
      } else {
        await barangAPI.create(form);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await barangAPI.delete(id);
      setDeleteId(null);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const stokMenipis  = data.filter(b => b.stok <= b.stokMinimum && b.stok > 0).length;
  const totalAsset   = data.reduce((s, b) => s + Number(b.hargaJual) * Number(b.stok), 0);

  return (
    <div className="bg-background text-on-surface font-body selection:bg-primary-container selection:text-on-primary-container flex min-h-screen">
      <Sidebar />
      <div className="ml-64 flex-1 flex flex-col min-h-screen">

        {/* Header */}
        <header className="fixed top-0 right-0 left-0 ml-64 z-40 bg-[#fef7fe]/80 backdrop-blur-md flex items-center justify-between px-8 py-4 shadow-[0_12px_32px_rgba(112,73,179,0.06)]">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">search</span>
              <input
                className="w-full bg-[#f8f1fa] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-body font-medium placeholder:font-normal"
                placeholder="Cari item inventory..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-6 border-l border-outline-variant/20 pl-6 border-dashed">
            <div className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity">
              <div className="text-right">
                <p className="text-sm font-bold text-on-surface">{user?.nama || 'Admin'}</p>
                <p className="text-[10px] text-on-surface-variant font-medium capitalize">{user?.role?.replace('_',' ')}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-sm">
                {user?.nama?.charAt(0) || 'A'}
              </div>
            </div>
          </div>
        </header>

        <main className="pt-28 px-12 pb-12">
          {/* Page Title + Add Button */}
          <div className="flex justify-between items-end mb-10">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest font-body">Inventory Overview</span>
              <h1 className="text-5xl font-extrabold font-headline text-on-surface tracking-tight">Data Barang</h1>
            </div>
            <button onClick={openAdd} className="flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-br from-primary to-primary-dim text-on-primary font-bold shadow-xl shadow-primary/10 hover:scale-[1.02] active:scale-95 transition-all">
              <span className="material-symbols-outlined">add</span>
              Tambah Barang
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
            {[
              { icon: 'inventory',   color: 'primary',   label: 'Total SKU',       value: pagination.total.toLocaleString('id-ID') },
              { icon: 'trending_up', color: 'secondary', label: 'Aktif Jual',      value: data.filter(b => b.stok > 0).length },
              { icon: 'warning',     color: 'tertiary',  label: 'Stok Menipis',    value: stokMenipis, badge: stokMenipis > 0 ? 'URGENT' : null },
              { icon: 'attach_money',color: 'secondary', label: 'Asset Value',     value: formatRupiah(totalAsset) },
            ].map((s, i) => (
              <div key={i} className="p-6 rounded-2xl bg-surface-container-lowest flex flex-col gap-4 border border-outline-variant/5">
                <div className={`w-12 h-12 rounded-xl bg-${s.color}/10 flex items-center justify-center text-${s.color}`}>
                  <span className="material-symbols-outlined">{s.icon}</span>
                </div>
                <div>
                  <p className="text-xs font-medium text-on-surface-variant mb-1">{s.label}</p>
                  <div className="flex items-center gap-2">
                    <h3 className="text-2xl font-bold font-headline">{s.value}</h3>
                    {s.badge && <span className="text-[10px] bg-error/10 text-error px-2 py-0.5 rounded-full font-bold">{s.badge}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-error/10 border border-error/20 text-error mb-6">
              <span className="material-symbols-outlined">error</span>
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {/* Table */}
          <div className="bg-surface-container-lowest rounded-3xl overflow-hidden shadow-sm shadow-primary/5">
            <div className="px-8 py-6 flex items-center justify-between bg-surface-container-low/30 border-b border-outline-variant/10">
              <div className="flex items-center gap-4">
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container text-on-surface text-sm font-medium hover:bg-surface-container-highest transition-colors border-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Semua Kategori</option>
                  {KATEGORI_LIST.map(k => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              <div className="text-sm text-on-surface-variant font-medium">
                Showing <span className="text-on-surface font-bold">{data.length}</span> of <span className="text-on-surface font-bold">{pagination.total}</span> items
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-48">
                <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-separate border-spacing-0">
                  <thead>
                    <tr className="bg-surface-container-low/10">
                      {['ID Barang','Nama Produk','Kategori','Harga Beli','Harga Jual','Stok','Aksi'].map(h => (
                        <th key={h} className="px-8 py-5 text-xs font-bold text-on-surface-variant uppercase tracking-widest border-b border-outline-variant/10 last:text-right">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/5">
                    {data.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-16 text-on-surface-variant">
                          <span className="material-symbols-outlined text-5xl mb-3 block opacity-30">inventory_2</span>
                          <p>Tidak ada barang ditemukan</p>
                        </td>
                      </tr>
                    ) : data.map((item) => {
                      const stokPct = Math.min((item.stok / Math.max(item.stokMinimum * 3, 1)) * 100, 100);
                      const stokColor = item.stok === 0 ? 'error' : item.stok <= item.stokMinimum ? 'tertiary' : 'secondary';
                      return (
                        <tr key={item.id} className="group hover:bg-surface-container-low transition-colors duration-300">
                          <td className="px-8 py-6">
                            <span className="text-xs font-mono font-bold text-primary px-2 py-1 bg-primary/5 rounded">#{item.sku}</span>
                          </td>
                          <td className="px-8 py-6">
                            <div>
                              <p className="font-semibold text-on-surface">{item.namaProduk}</p>
                              <p className="text-xs text-on-surface-variant">{item.satuan}</p>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold uppercase tracking-tight">{item.kategori}</span>
                          </td>
                          <td className="px-8 py-6 font-medium text-sm">{formatRupiah(item.hargaBeli)}</td>
                          <td className="px-8 py-6 font-bold text-sm text-secondary">{formatRupiah(item.hargaJual)}</td>
                          <td className="px-8 py-6">
                            <div className="flex flex-col items-center gap-1">
                              <span className={`text-sm font-bold text-${stokColor}`}>{item.stok}</span>
                              <div className="w-16 h-1 bg-surface-variant rounded-full overflow-hidden">
                                <div className={`h-full bg-${stokColor}`} style={{ width: `${stokPct}%` }}></div>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex justify-end gap-1">
                              <button onClick={() => openEdit(item)} className="p-2 rounded-full hover:bg-primary/10 text-on-surface-variant hover:text-primary transition-colors">
                                <span className="material-symbols-outlined text-xl">edit</span>
                              </button>
                              <button onClick={() => setDeleteId(item.id)} className="p-2 rounded-full hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors">
                                <span className="material-symbols-outlined text-xl">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            <div className="px-8 py-6 bg-surface-container-low/30 border-t border-outline-variant/10 flex items-center justify-between">
              <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-on-surface-variant font-medium hover:bg-surface-container-highest transition-all disabled:opacity-30">
                <span className="material-symbols-outlined">chevron_left</span> Previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => i + 1).map(p => (
                  <button key={p} onClick={() => setPage(p)}
                    className={`w-10 h-10 rounded-xl font-bold ${page === p ? 'bg-primary text-on-primary' : 'hover:bg-surface-container-highest'}`}>{p}</button>
                ))}
              </div>
              <button onClick={() => setPage(p => Math.min(pagination.totalPages, p+1))} disabled={page === pagination.totalPages}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-primary font-bold hover:bg-primary/5 transition-all disabled:opacity-30">
                Next <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* ─── Modal Tambah/Edit ─── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-8 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold font-headline">{editItem ? 'Edit Barang' : 'Tambah Barang Baru'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-full hover:bg-surface-container transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {formError && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-error/10 text-error mb-6 text-sm">
                <span className="material-symbols-outlined shrink-0">error</span>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
              {[
                { label: 'SKU',          field: 'sku',        placeholder: 'SKU-00001', col: 1 },
                { label: 'Nama Produk',  field: 'namaProduk', placeholder: 'Beras Premium...', col: 1 },
                { label: 'Satuan',       field: 'satuan',     placeholder: 'kg, pcs, liter...', col: 1 },
                { label: 'Harga Beli',   field: 'hargaBeli',  placeholder: '50000', type: 'number', col: 1 },
                { label: 'Harga Jual',   field: 'hargaJual',  placeholder: '60000', type: 'number', col: 1 },
                { label: 'Stok Awal',    field: 'stok',       placeholder: '0', type: 'number', col: 1 },
                { label: 'Stok Minimum', field: 'stokMinimum',placeholder: '10', type: 'number', col: 1 },
              ].map(({ label, field, placeholder, type = 'text', col }) => (
                <div key={field} className={`col-span-${col} space-y-1`}>
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">{label}</label>
                  <input
                    type={type}
                    placeholder={placeholder}
                    value={form[field]}
                    onChange={(e) => setForm(f => ({ ...f, [field]: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary/30 text-sm"
                    required
                  />
                </div>
              ))}

              {/* Kategori select */}
              <div className="col-span-1 space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Kategori</label>
                <select value={form.kategori} onChange={(e) => setForm(f => ({ ...f, kategori: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary/30 text-sm">
                  {KATEGORI_LIST.map(k => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>

              {/* Deskripsi */}
              <div className="col-span-2 space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Deskripsi (Opsional)</label>
                <textarea value={form.deskripsi} onChange={(e) => setForm(f => ({ ...f, deskripsi: e.target.value }))}
                  rows={2} placeholder="Deskripsi singkat produk..."
                  className="w-full px-4 py-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary/30 text-sm resize-none"/>
              </div>

              <div className="col-span-2 flex gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-full border border-outline-variant/30 text-on-surface-variant font-bold hover:bg-surface-container transition-all">
                  Batal
                </button>
                <button type="submit" disabled={formLoading}
                  className="flex-1 py-3 rounded-full bg-primary text-on-primary font-bold hover:bg-primary-dim transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                  {formLoading && <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>}
                  {editItem ? 'Simpan Perubahan' : 'Tambah Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Confirm Delete Modal ─── */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-8 w-full max-w-sm shadow-2xl text-center">
            <div className="w-16 h-16 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-error text-3xl">delete_forever</span>
            </div>
            <h3 className="text-xl font-bold font-headline mb-2">Hapus Barang?</h3>
            <p className="text-sm text-on-surface-variant mb-8">Barang akan dinonaktifkan dan tidak muncul di daftar. Tindakan ini dapat dipulihkan oleh admin.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-3 rounded-full border border-outline-variant/30 font-bold hover:bg-surface-container transition-all">Batal</button>
              <button onClick={() => handleDelete(deleteId)} className="flex-1 py-3 rounded-full bg-error text-on-error font-bold hover:opacity-90 transition-all">Hapus</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataBarang;
