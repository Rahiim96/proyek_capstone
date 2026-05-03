import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import { barangAPI, transaksiAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

const Transaksi = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching,    setSearching]    = useState(false);
  const [keranjang,    setKeranjang]    = useState([]);
  const [pelanggan,    setPelanggan]    = useState('Pelanggan Umum');
  const [metode,       setMetode]       = useState('tunai');
  const [diskon,       setDiskon]       = useState(0);
  const [processing,   setProcessing]   = useState(false);
  const [successMsg,   setSuccessMsg]   = useState('');
  const [error,        setError]        = useState('');
  const [lastTransaksi, setLastTransaksi] = useState(null);
  const [nominalBayar, setNominalBayar] = useState('');

  // Search barang
  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const res = await barangAPI.getAll({ search: searchQuery, limit: 5 });
        setSearchResults(res.data);
      } catch (_) {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const addToKeranjang = (item) => {
    if (item.stok === 0) return;
    setKeranjang(prev => {
      const existing = prev.find(k => k.id === item.id);
      if (existing) {
        if (existing.jumlah >= item.stok) return prev;
        return prev.map(k => k.id === item.id ? { ...k, jumlah: k.jumlah + 1 } : k);
      }
      return [...prev, { ...item, jumlah: 1 }];
    });
    setSearchQuery('');
    setSearchResults([]);
  };

  const updateJumlah = (id, delta) => {
    setKeranjang(prev => prev.map(k => {
      if (k.id !== id) return k;
      const newJumlah = k.jumlah + delta;
      if (newJumlah <= 0) return null;
      if (newJumlah > k.stok) return k;
      return { ...k, jumlah: newJumlah };
    }).filter(Boolean));
  };

  const removeItem = (id) => setKeranjang(prev => prev.filter(k => k.id !== id));
  const clearKeranjang = () => {
    setKeranjang([]);
    setNominalBayar('');
  };

  const subtotal = keranjang.reduce((s, k) => s + Number(k.hargaJual) * k.jumlah, 0);
  const pajak    = Math.round(subtotal * 0.11);
  const total    = subtotal + pajak - Number(diskon);

  const kembalian = Number(nominalBayar) - total;

  const handleSelesai = async () => {
    if (keranjang.length === 0) { setError('Keranjang kosong.'); return; }
    if (metode === 'tunai' && (nominalBayar === '' || kembalian < 0)) {
      setError('Nominal pembayaran tunai tidak mencukupi.');
      return;
    }
    setProcessing(true);
    setError('');
    try {
      await transaksiAPI.create({
        pelangganNama: pelanggan || 'Pelanggan Umum',
        metodePembayaran: metode,
        diskon: Number(diskon),
        items: keranjang.map(k => ({
          barangId:    k.id,
          jumlah:      k.jumlah,
          hargaSatuan: Number(k.hargaJual),
        })),
      });
      
      setLastTransaksi({
        waktu: new Date(),
        pelanggan: pelanggan || 'Pelanggan Umum',
        metode: metode,
        diskon: diskon,
        subtotal: subtotal,
        pajak: pajak,
        total: total,
        nominalBayar: metode === 'tunai' ? Number(nominalBayar) : total,
        kembalian: metode === 'tunai' ? kembalian : 0,
        items: [...keranjang]
      });

      setSuccessMsg('✅ Transaksi berhasil! Struk sudah tersimpan.');
      setKeranjang([]);
      setPelanggan('Pelanggan Umum');
      setDiskon(0);
      setNominalBayar('');
      
      setTimeout(() => window.print(), 500);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-background text-on-surface">
      <Sidebar />
      <main className="ml-64 min-h-screen">

        {/* Header */}
        <header className="fixed top-0 right-0 left-0 ml-64 z-40 bg-[#fef7fe]/80 backdrop-blur-md flex items-center justify-between px-8 py-4 shadow-[0_12px_32px_rgba(112,73,179,0.06)]">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">search</span>
              <input className="w-full bg-[#f8f1fa] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 transition-all" placeholder="Cari menu atau fitur..." type="text" />
            </div>
          </div>
          <div className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity pl-6 border-l border-outline-variant/20 border-dashed">
            <div className="text-right">
              <p className="text-sm font-bold text-on-surface">{user?.nama}</p>
              <p className="text-[10px] text-on-surface-variant font-medium capitalize">{user?.role?.replace('_',' ')}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-sm">
              {user?.nama?.charAt(0)}
            </div>
          </div>
        </header>

        <div className="pt-28 px-12 pb-12 grid grid-cols-12 gap-8">
          {/* Left Column */}
          <div className="col-span-12 lg:col-span-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <p className="label-md text-on-surface-variant font-medium mb-1">Operasional Toko</p>
                <h2 className="text-4xl font-extrabold font-headline tracking-tight text-on-surface">Transaksi Penjualan</h2>
              </div>
              {/* Scan / Search Barang */}
              <div className="w-full md:w-96 relative">
                <div className="bg-surface-container-low p-1 rounded-2xl flex items-center border border-primary/10">
                  <div className="bg-white rounded-xl flex-1 flex items-center px-4 py-2 shadow-sm">
                    <span className="material-symbols-outlined text-primary mr-3">barcode_scanner</span>
                    <input
                      className="border-none bg-transparent w-full focus:ring-0 text-sm font-body"
                      placeholder="Scan barcode atau masukkan nama..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  {searching && <span className="material-symbols-outlined animate-spin text-primary mx-2 text-lg">progress_activity</span>}
                </div>
                {/* Dropdown hasil pencarian */}
                {searchResults.length > 0 && (
                  <div className="absolute top-full mt-2 left-0 right-0 bg-surface-container-lowest rounded-2xl shadow-xl z-20 overflow-hidden border border-outline-variant/10">
                    {searchResults.map(item => (
                      <button key={item.id} onClick={() => addToKeranjang(item)}
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-primary/5 transition-colors text-left border-b border-outline-variant/5 last:border-0">
                        <div>
                          <p className="font-semibold text-sm">{item.namaProduk}</p>
                          <p className="text-xs text-on-surface-variant">{item.satuan} • Stok: {item.stok}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-sm text-primary">{formatRupiah(item.hargaJual)}</p>
                          {item.stok === 0 && <p className="text-[10px] text-error font-bold">Habis</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Notifikasi */}
            {successMsg && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-secondary-container/50 text-on-secondary-container border border-secondary/20">
                <span className="material-symbols-outlined">check_circle</span>
                <p className="font-semibold">{successMsg}</p>
              </div>
            )}
            {error && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-error/10 text-error border border-error/20">
                <span className="material-symbols-outlined">error</span>
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}

            {/* Keranjang */}
            <div className="bg-surface-container-low rounded-[2rem] p-8">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-bold font-headline flex items-center gap-2">
                  Keranjang Belanja
                  <span className="bg-secondary-container text-on-secondary-container text-xs px-3 py-1 rounded-full">{keranjang.length} Item</span>
                </h3>
                {keranjang.length > 0 && (
                  <button onClick={clearKeranjang} className="text-sm font-semibold text-error hover:underline flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">delete_sweep</span> Kosongkan
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {keranjang.length === 0 ? (
                  <div className="text-center py-12 text-on-surface-variant">
                    <span className="material-symbols-outlined text-5xl opacity-30 mb-3 block">shopping_cart</span>
                    <p className="font-medium">Keranjang kosong. Cari barang di atas.</p>
                  </div>
                ) : keranjang.map((item) => (
                  <div key={item.id} className="bg-surface-container-lowest p-5 rounded-2xl flex items-center gap-6 group hover:bg-surface-bright transition-colors">
                    <div className="w-14 h-14 bg-surface-container rounded-xl flex items-center justify-center text-primary shrink-0">
                      <span className="material-symbols-outlined text-2xl">inventory_2</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-on-surface-variant font-medium uppercase tracking-wider mb-0.5">{item.kategori}</p>
                      <h4 className="font-bold text-base">{item.namaProduk}</h4>
                      <p className="text-primary font-bold text-sm">{formatRupiah(item.hargaJual)} <span className="text-xs text-on-surface-variant font-normal">/ {item.satuan}</span></p>
                    </div>
                    <div className="flex items-center bg-surface-container rounded-full p-1">
                      <button onClick={() => updateJumlah(item.id, -1)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white transition-all active:scale-90">
                        <span className="material-symbols-outlined text-lg">remove</span>
                      </button>
                      <span className="px-4 font-bold text-sm">{item.jumlah}</span>
                      <button onClick={() => updateJumlah(item.id, 1)} className="w-8 h-8 rounded-full flex items-center justify-center bg-primary text-on-primary shadow-lg shadow-primary/20 active:scale-90 transition-all">
                        <span className="material-symbols-outlined text-lg">add</span>
                      </button>
                    </div>
                    <div className="w-32 text-right">
                      <p className="font-black text-lg">{formatRupiah(Number(item.hargaJual) * item.jumlah)}</p>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="text-on-surface-variant hover:text-error transition-colors p-1">
                      <span className="material-symbols-outlined text-xl">close</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column — Ringkasan Pembayaran */}
          <div className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-primary/5 sticky top-28 border border-surface-container">
              <h3 className="text-2xl font-black font-headline mb-8">Ringkasan Pembayaran</h3>

              {/* Nama Pelanggan */}
              <div className="mb-6">
                <label className="text-xs font-bold text-on-surface-variant uppercase mb-1 block">Nama Pelanggan</label>
                <input value={pelanggan} onChange={(e) => setPelanggan(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary/20 text-sm"
                  placeholder="Pelanggan Umum" />
              </div>

              <div className="space-y-6 mb-10">
                <div className="flex justify-between items-center">
                  <span className="text-on-surface-variant font-medium">Subtotal</span>
                  <span className="font-bold text-lg">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-on-surface-variant font-medium">Pajak (PPN 11%)</span>
                  <span className="font-bold text-lg text-tertiary">{formatRupiah(pajak)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-on-surface-variant font-medium">Diskon</span>
                  <div className="flex items-center gap-2">
                    <span className="text-on-surface-variant font-medium">Rp</span>
                    <input type="number" value={diskon} onChange={(e) => setDiskon(e.target.value)} min="0"
                      className="w-24 text-right px-2 py-1 rounded-lg bg-surface-container border-none focus:ring-2 focus:ring-secondary/20 text-sm font-bold text-secondary" />
                  </div>
                </div>
                <div className="pt-6 border-t border-outline-variant/20">
                  <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest mb-1">Total Bayar</p>
                  <span className="text-4xl font-black font-headline text-primary">{formatRupiah(total)}</span>
                </div>
              </div>

              <div className="space-y-4">
                {/* Metode Pembayaran */}
                <div className="p-4 bg-surface-container rounded-2xl">
                  <label className="text-xs font-bold text-on-surface-variant uppercase mb-2 block">Metode Pembayaran</label>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {[
                      { val: 'tunai',    icon: 'payments',   label: 'Tunai' },
                      { val: 'qris',     icon: 'qr_code_2',  label: 'QRIS' },
                      { val: 'transfer', icon: 'account_balance', label: 'Transfer' },
                    ].map(m => (
                      <button key={m.val} onClick={() => { setMetode(m.val); setError(''); }}
                        className={`flex items-center justify-center gap-1 p-3 rounded-xl text-sm font-bold transition-all ${metode === m.val ? 'bg-white border-2 border-primary text-primary shadow-sm' : 'bg-surface-variant text-on-surface-variant hover:bg-surface-container'}`}>
                        <span className="material-symbols-outlined text-sm">{m.icon}</span> {m.label}
                      </button>
                    ))}
                  </div>

                  {metode === 'tunai' && (
                    <div className="mt-4 pt-4 border-t border-outline-variant/10">
                      <label className="text-xs font-bold text-on-surface-variant uppercase mb-2 block">Nominal Diterima</label>
                      <div className="flex gap-2 mb-3">
                        {[
                          { label: 'Uang Pas', val: total },
                          { label: '50Rb', val: 50000 },
                          { label: '100Rb', val: 100000 },
                        ].map(btn => (
                          <button key={btn.label} onClick={() => setNominalBayar(btn.val)}
                            className="flex-1 py-1.5 text-xs font-bold bg-white text-on-surface-variant rounded-lg border border-outline-variant/20 hover:border-primary hover:text-primary transition-all">
                            {btn.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-outline-variant/20 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                        <span className="font-bold text-on-surface-variant">Rp</span>
                        <input type="number" value={nominalBayar} onChange={(e) => setNominalBayar(e.target.value)}
                          className="w-full bg-transparent border-none p-0 focus:ring-0 font-bold text-lg text-right" placeholder="0" />
                      </div>
                      {nominalBayar !== '' && (
                        <div className="mt-3 flex justify-between items-center bg-primary/5 p-3 rounded-xl">
                          <span className="text-xs font-bold text-primary">Kembalian:</span>
                          <span className={`font-black ${kembalian < 0 ? 'text-error' : 'text-primary'}`}>
                            {kembalian < 0 ? 'Kurang ' + formatRupiah(Math.abs(kembalian)) : formatRupiah(kembalian)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button onClick={handleSelesai} disabled={processing || keranjang.length === 0 || (metode === 'tunai' && (nominalBayar === '' || kembalian < 0))}
                  className="w-full bg-gradient-to-br from-primary to-primary-dim text-on-primary py-5 rounded-full font-bold text-lg shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all scale-100 active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed">
                  {processing
                    ? <><span className="material-symbols-outlined animate-spin">progress_activity</span> Memproses...</>
                    : <><span className="material-symbols-outlined">check_circle</span> Selesaikan Transaksi</>}
                </button>
                <button 
                  onClick={() => window.print()}
                  disabled={!lastTransaksi}
                  className="w-full py-4 text-on-surface-variant font-semibold text-sm hover:bg-surface-container rounded-full transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed">
                  <span className="material-symbols-outlined text-lg">print</span> Cetak Struk Terakhir
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ─── CETAK STRUK THERMAL (Hidden on screen) ─── */}
      {lastTransaksi && (
        <div id="printable-receipt" className="absolute -left-[9999px] print:left-0 bg-white text-black p-4 text-[12px] font-mono w-[58mm]">
          <div className="text-center mb-4">
            <h2 className="font-bold text-lg">PUSAT SEMBAKO</h2>
            <p>Jl. Pahlawan No. 123</p>
            <p>Telp: 0812-3456-7890</p>
          </div>
          <div className="border-b border-black border-dashed pb-2 mb-2">
            <p>Tgl: {lastTransaksi.waktu.toLocaleString('id-ID')}</p>
            <p>Ksr: {user?.nama}</p>
            <p>Plg: {lastTransaksi.pelanggan}</p>
          </div>
          <div className="border-b border-black border-dashed pb-2 mb-2">
            {lastTransaksi.items.map((item, i) => (
              <div key={i} className="mb-1">
                <p>{item.namaProduk}</p>
                <div className="flex justify-between">
                  <span>{item.jumlah} x {item.hargaJual}</span>
                  <span>{(item.jumlah * item.hargaJual).toLocaleString('id-ID')}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="border-b border-black border-dashed pb-2 mb-2">
            <div className="flex justify-between"><span>Subtotal:</span><span>{lastTransaksi.subtotal.toLocaleString('id-ID')}</span></div>
            <div className="flex justify-between"><span>PPN:</span><span>{lastTransaksi.pajak.toLocaleString('id-ID')}</span></div>
            {lastTransaksi.diskon > 0 && <div className="flex justify-between"><span>Diskon:</span><span>-{Number(lastTransaksi.diskon).toLocaleString('id-ID')}</span></div>}
            <div className="flex justify-between font-bold mt-1"><span>TOTAL:</span><span>{lastTransaksi.total.toLocaleString('id-ID')}</span></div>
            {lastTransaksi.metode === 'tunai' && (
              <>
                <div className="flex justify-between mt-1"><span>Tunai:</span><span>{Number(lastTransaksi.nominalBayar).toLocaleString('id-ID')}</span></div>
                <div className="flex justify-between"><span>Kembali:</span><span>{Number(lastTransaksi.kembalian).toLocaleString('id-ID')}</span></div>
              </>
            )}
          </div>
          <div className="text-center mt-4">
            <p>Terima Kasih</p>
            <p className="text-[10px]">Barang yang dibeli tidak dapat ditukar/dikembalikan</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transaksi;
