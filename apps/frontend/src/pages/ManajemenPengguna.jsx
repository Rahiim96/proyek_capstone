import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import { penggunaAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const emptyForm = { nama: '', email: '', password: '', role: 'kasir', status: 'aktif', posisi: '' };

const ManajemenPengguna = () => {
  const { user: currentUser } = useAuth();
  
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [filterRole, setFilterRole] = useState('');
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  
  // Suspend
  const [deleteId, setDeleteId] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await penggunaAPI.getAll({ role: filterRole, page: 1, limit: 100 });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterRole]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalAktif = data.filter(u => u.status === 'aktif').length;
  const totalKasir = data.filter(u => u.role === 'kasir').length;
  const totalAdmin = data.filter(u => ['admin', 'super_admin'].includes(u.role)).length;

  const roleColor = {
    kasir: 'bg-primary/10 text-primary',
    admin: 'bg-secondary/10 text-secondary',
    super_admin: 'bg-tertiary/10 text-tertiary'
  };
  
  const roleIcon = {
    kasir: 'point_of_sale',
    admin: 'admin_panel_settings',
    super_admin: 'shield_person'
  };
  
  const roleLabel = {
    kasir: 'Kasir',
    admin: 'Admin',
    super_admin: 'Super Admin'
  };

  const openAdd = () => { setEditItem(null); setForm(emptyForm); setFormError(''); setShowModal(true); };
  
  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      nama: item.nama,
      email: item.email,
      password: '', // Leave blank for edit
      role: item.role,
      status: item.status,
      posisi: item.posisi || ''
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
    try {
      if (!editItem && !form.password) {
        throw new Error('Password wajib diisi untuk pengguna baru');
      }

      if (editItem) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await penggunaAPI.update(editItem.id, payload);
      } else {
        await penggunaAPI.create(form);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleSuspend = async (id) => {
    try {
      await penggunaAPI.delete(id);
      setDeleteId(null);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };
  
  const handleRestore = async (id) => {
    try {
      await penggunaAPI.restore(id);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <div className="bg-background text-on-surface font-body selection:bg-primary-container selection:text-on-primary-container min-h-screen flex">
      <Sidebar />
      <div className="ml-64 flex-1 flex flex-col min-h-screen">

        {/* Header */}
        <header className="fixed top-0 right-0 left-0 ml-64 z-40 bg-[#fef7fe]/80 backdrop-blur-md flex items-center justify-between px-8 py-4 shadow-[0_12px_32px_rgba(112,73,179,0.06)]">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">search</span>
              <input className="w-full bg-[#f8f1fa] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 transition-all" placeholder="Cari pengguna..." type="text" />
            </div>
          </div>
          <div className="flex items-center gap-3 pl-6 border-l border-outline-variant/20 border-dashed">
            <div className="text-right">
              <p className="text-sm font-bold text-on-surface">{currentUser?.nama}</p>
              <p className="text-[10px] text-on-surface-variant font-medium capitalize">{currentUser?.role?.replace('_', ' ')}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-sm">
              {currentUser?.nama?.charAt(0)}
            </div>
          </div>
        </header>

        <main className="pt-28 px-8 pb-12 flex-1 max-w-7xl w-full mx-auto">
          {/* Page Title */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-bold font-headline text-on-surface-variant uppercase tracking-widest mb-1 flex items-center gap-2">
                <span className="w-8 h-[2px] bg-primary/30 inline-block"></span> Sistem Keamanan
              </p>
              <h2 className="text-4xl font-extrabold font-headline text-on-surface tracking-tight">Manajemen Pengguna</h2>
            </div>
            <button onClick={openAdd}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-bold text-sm shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:shadow-md transition-all">
              <span className="material-symbols-outlined">person_add</span> Tambah Pengguna Baru
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[
              { icon: 'groups', color: 'bg-primary-container text-on-primary-container', label: 'Total User Aktif', value: totalAktif },
              { icon: 'point_of_sale', color: 'bg-secondary-container text-on-secondary-container', label: 'User Kasir', value: totalKasir },
              { icon: 'admin_panel_settings', color: 'bg-tertiary-container text-on-tertiary-container', label: 'User Admin', value: totalAdmin },
            ].map((s, i) => (
              <div key={i} className="bg-surface-container-lowest p-6 rounded-[2rem] border border-outline-variant/10 shadow-sm flex items-center gap-5">
                <div className={`w-14 h-14 rounded-2xl ${s.color} flex items-center justify-center`}>
                  <span className="material-symbols-outlined text-3xl">{s.icon}</span>
                </div>
                <div>
                  <p className="text-xs font-medium text-on-surface-variant mb-1 uppercase tracking-wider">{s.label}</p>
                  <h3 className="text-3xl font-black font-headline text-on-surface">{s.value}</h3>
                </div>
              </div>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-error/10 text-error mb-6">
              <span className="material-symbols-outlined">error</span>
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {/* Table */}
          <div className="bg-surface-container-lowest rounded-[2.5rem] p-8 shadow-sm border border-outline-variant/10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <div className="flex gap-2 p-1 bg-surface-container-low rounded-full">
                {[{ val: '', label: 'Semua Peran' }, { val: 'admin', label: 'Admin' }, { val: 'kasir', label: 'Kasir' }, { val: 'super_admin', label: 'Super Admin' }].map(f => (
                  <button key={f.val} onClick={() => setFilterRole(f.val)}
                    className={`px-4 py-2 rounded-full text-sm font-bold transition-colors ${filterRole === f.val ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-16"><span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-surface-container">
                      {['Informasi Pengguna', 'Peran Sistem', 'Posisi', 'Status', 'Tindakan'].map(h => (
                        <th key={h} className="pb-4 px-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest last:text-right">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container">
                    {data.length === 0 ? (
                      <tr><td colSpan={5} className="text-center py-16 text-on-surface-variant">Tidak ada pengguna ditemukan</td></tr>
                    ) : data.map((u) => (
                      <tr key={u.id} className={`group hover:bg-primary/5 transition-colors ${u.status === 'suspend' ? 'opacity-60' : ''}`}>
                        <td className="py-5 px-4">
                          <div className="flex items-center gap-4">
                            <div className="relative">
                              <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-lg font-headline">
                                {u.nama?.slice(0, 2).toUpperCase()}
                              </div>
                              <div className={`absolute -bottom-1 -right-1 w-4 h-4 border-2 border-white rounded-full ${u.status === 'aktif' ? 'bg-[#10b981]' : 'bg-error'}`}></div>
                            </div>
                            <div>
                              <p className={`font-bold text-base text-on-surface ${u.status === 'suspend' ? 'line-through' : ''}`}>{u.nama}</p>
                              <p className="text-xs text-on-surface-variant font-medium">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-5 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${roleColor[u.role]} border-transparent`}>
                            <span className="material-symbols-outlined text-[14px]">{roleIcon[u.role]}</span>
                            {roleLabel[u.role]}
                          </span>
                        </td>
                        <td className="py-5 px-4 text-sm text-on-surface-variant">{u.posisi || '-'}</td>
                        <td className="py-5 px-4">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${u.status === 'aktif' ? 'bg-[#10b981]/10 text-[#059669]' : 'bg-error/10 text-error'}`}>
                            {u.status === 'aktif' ? 'Aktif' : 'Suspend'}
                          </span>
                        </td>
                        <td className="py-5 px-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => openEdit(u)} className="p-2 text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded-full transition-all">
                              <span className="material-symbols-outlined text-xl">edit</span>
                            </button>
                            {u.status === 'suspend' ? (
                              <button onClick={() => handleRestore(u.id)} className="p-2 text-on-surface-variant hover:text-secondary hover:bg-secondary/10 rounded-full transition-all" title="Pulihkan">
                                <span className="material-symbols-outlined text-xl">settings_backup_restore</span>
                              </button>
                            ) : (
                              <button onClick={() => setDeleteId(u.id)} disabled={u.id === currentUser?.id}
                                className="p-2 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-full transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                                <span className="material-symbols-outlined text-xl">delete</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between border-t border-surface-container pt-6">
              <p className="text-sm text-on-surface-variant font-medium">
                Menampilkan <span className="font-bold text-on-surface">{data.length}</span> dari <span className="font-bold text-on-surface">{pagination.total}</span> pengguna
              </p>
            </div>
          </div>
        </main>
      </div>

      {/* ─── Modal Tambah/Edit ─── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-8 w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold font-headline">{editItem ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-full hover:bg-surface-container transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {formError && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-error/10 text-error mb-6 text-sm">
                <span className="material-symbols-outlined shrink-0">error</span> {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {[
                { label: 'Nama Lengkap', field: 'nama', placeholder: 'Bapak Surya', type: 'text' },
                { label: 'Email', field: 'email', placeholder: 'email@pusatsembako.com', type: 'email' },
                { label: 'Password', field: 'password', placeholder: editItem ? '(kosongkan jika tidak diubah)' : 'Min. 6 karakter', type: 'password' },
                { label: 'Posisi', field: 'posisi', placeholder: 'Kasir Pagi, Admin Gudang...', type: 'text' },
              ].map(({ label, field, placeholder, type }) => (
                <div key={field} className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">{label}</label>
                  <input type={type} placeholder={placeholder} value={form[field]}
                    onChange={(e) => setForm(f => ({ ...f, [field]: e.target.value }))}
                    required={field !== 'posisi' && !(field === 'password' && editItem)}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary/30 text-sm" />
                </div>
              ))}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Role</label>
                  <select value={form.role} onChange={(e) => setForm(f => ({ ...f, role: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary/30 text-sm">
                    <option value="kasir">Kasir</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Status</label>
                  <select value={form.status} onChange={(e) => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary/30 text-sm">
                    <option value="aktif">Aktif</option>
                    <option value="suspend">Suspend</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-full border border-outline-variant/30 font-bold hover:bg-surface-container transition-all">Batal</button>
                <button type="submit" disabled={formLoading}
                  className="flex-1 py-3 rounded-full bg-primary text-on-primary font-bold hover:bg-primary-dim transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                  {formLoading && <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>}
                  {editItem ? 'Simpan Perubahan' : 'Tambah Pengguna'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Confirm Suspend Modal ─── */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-8 w-full max-w-sm shadow-2xl text-center">
            <div className="w-16 h-16 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-error text-3xl">person_off</span>
            </div>
            <h3 className="text-xl font-bold font-headline mb-2">Suspend Pengguna?</h3>
            <p className="text-sm text-on-surface-variant mb-8">Pengguna tidak akan bisa login. Anda dapat memulihkannya kapan saja.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-3 rounded-full border border-outline-variant/30 font-bold hover:bg-surface-container transition-all">Batal</button>
              <button onClick={() => handleSuspend(deleteId)} className="flex-1 py-3 rounded-full bg-error text-on-error font-bold hover:opacity-90 transition-all">Suspend</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManajemenPengguna;
