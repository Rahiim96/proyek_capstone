import 'dotenv/config';
import bcrypt from 'bcrypt';
import db from './index.js';
import { pengguna, barang, transaksi, detailTransaksi } from './schema.js';

async function seed() {
  console.log('🌱 Seeding database Pusat Sembako...\n');

  // ─── Seed Pengguna ────────────────────────────────────────────────────────
  console.log('👤 Menambahkan pengguna...');
  const saltRounds = 10;

  const penggunaData = [
    {
      nama: 'Bapak Surya',
      email: 'surya.owner@pusatsembako.com',
      passwordHash: await bcrypt.hash('admin123', saltRounds),
      role: 'super_admin',
      status: 'aktif',
      posisi: 'Pemilik',
    },
    {
      nama: 'Dewi Susanti',
      email: 'dewi.kasir1@pusatsembako.com',
      passwordHash: await bcrypt.hash('kasir123', saltRounds),
      role: 'kasir',
      status: 'aktif',
      posisi: 'Kasir Pagi',
    },
    {
      nama: 'Agus Setiawan',
      email: 'agus.kasir2@pusatsembako.com',
      passwordHash: await bcrypt.hash('kasir123', saltRounds),
      role: 'kasir',
      status: 'aktif',
      posisi: 'Kasir Siang',
    },
    {
      nama: 'Rina Novita',
      email: 'rina.gudang@pusatsembako.com',
      passwordHash: await bcrypt.hash('staff123', saltRounds),
      role: 'admin',
      status: 'suspend',
      posisi: 'Staff Gudang',
    },
    {
      nama: 'Hendra Gunawan',
      email: 'hendra.admin@pusatsembako.com',
      passwordHash: await bcrypt.hash('admin123', saltRounds),
      role: 'admin',
      status: 'aktif',
      posisi: 'Admin Toko',
    },
  ];

  await db.insert(pengguna).values(penggunaData).onDuplicateKeyUpdate({
    set: { updatedAt: new Date() },
  });
  console.log(`   ✅ ${penggunaData.length} pengguna ditambahkan`);

  // ─── Seed Barang ──────────────────────────────────────────────────────────
  console.log('📦 Menambahkan data barang...');
  const barangData = [
    { sku: 'SKU-00124', namaProduk: 'Beras Premium Pandan Wangi', kategori: 'Beras', satuan: 'Sak 5kg', hargaBeli: 68500, hargaJual: 75000, stok: 120, stokMinimum: 20 },
    { sku: 'SKU-00125', namaProduk: 'Minyak Goreng SunCo', kategori: 'Minyak', satuan: 'Pouch 2L', hargaBeli: 32000, hargaJual: 36500, stok: 8, stokMinimum: 20 },
    { sku: 'SKU-00126', namaProduk: 'Gula Pasir Gulaku', kategori: 'Gula', satuan: 'Pak 1kg', hargaBeli: 14000, hargaJual: 16500, stok: 95, stokMinimum: 30 },
    { sku: 'SKU-00127', namaProduk: 'Tepung Terigu Cakra Kembar', kategori: 'Tepung', satuan: 'Kg', hargaBeli: 11500, hargaJual: 14000, stok: 60, stokMinimum: 25 },
    { sku: 'SKU-00128', namaProduk: 'Telur Ayam Segar', kategori: 'Telur', satuan: 'Kg', hargaBeli: 28000, hargaJual: 32000, stok: 7, stokMinimum: 15 },
    { sku: 'SKU-00129', namaProduk: 'Garam Dapur Refina', kategori: 'Bumbu', satuan: 'Pak 250g', hargaBeli: 2500, hargaJual: 3500, stok: 200, stokMinimum: 50 },
    { sku: 'SKU-00130', namaProduk: 'Mie Instan Indomie Goreng', kategori: 'Mie', satuan: 'Bungkus', hargaBeli: 2800, hargaJual: 3500, stok: 500, stokMinimum: 100 },
    { sku: 'SKU-00131', namaProduk: 'Kecap Manis ABC', kategori: 'Bumbu', satuan: 'Botol 135ml', hargaBeli: 9500, hargaJual: 12000, stok: 80, stokMinimum: 20 },
    { sku: 'SKU-00132', namaProduk: 'Sabun Mandi Lifebuoy', kategori: 'Kebersihan', satuan: 'Batang', hargaBeli: 4500, hargaJual: 6000, stok: 150, stokMinimum: 30 },
    { sku: 'SKU-00133', namaProduk: 'Shampo Pantene 170ml', kategori: 'Kebersihan', satuan: 'Botol', hargaBeli: 25000, hargaJual: 30000, stok: 40, stokMinimum: 10 },
    { sku: 'SKU-00134', namaProduk: 'Air Mineral Aqua 1500ml', kategori: 'Minuman', satuan: 'Botol', hargaBeli: 4000, hargaJual: 5500, stok: 300, stokMinimum: 50 },
    { sku: 'SKU-00135', namaProduk: 'Susu Kental Manis Indomilk', kategori: 'Susu', satuan: 'Kaleng 385ml', hargaBeli: 11500, hargaJual: 14500, stok: 6, stokMinimum: 20 },
    { sku: 'SKU-00136', namaProduk: 'Kopi Kapal Api Special', kategori: 'Kopi', satuan: 'Renceng', hargaBeli: 1200, hargaJual: 1800, stok: 400, stokMinimum: 100 },
    { sku: 'SKU-00137', namaProduk: 'Teh Celup Sariwangi', kategori: 'Teh', satuan: 'Box 25 Sachet', hargaBeli: 7500, hargaJual: 10000, stok: 120, stokMinimum: 30 },
    { sku: 'SKU-00138', namaProduk: 'Deterjen Rinso Anti Noda', kategori: 'Kebersihan', satuan: 'Sachet 900g', hargaBeli: 22000, hargaJual: 27000, stok: 55, stokMinimum: 15 },
    { sku: 'SKU-00139', namaProduk: 'Beras Rojolele Medium', kategori: 'Beras', satuan: 'Sak 5kg', hargaBeli: 52000, hargaJual: 58000, stok: 85, stokMinimum: 20 },
    { sku: 'SKU-00140', namaProduk: 'Minyak Goreng Bimoli 2L', kategori: 'Minyak', satuan: 'Botol', hargaBeli: 34000, hargaJual: 39000, stok: 45, stokMinimum: 15 },
    { sku: 'SKU-00141', namaProduk: 'Gula Merah Cap Pohon', kategori: 'Gula', satuan: 'Bungkus 250g', hargaBeli: 6500, hargaJual: 8500, stok: 3, stokMinimum: 20 },
    { sku: 'SKU-00142', namaProduk: 'Sarden ABC 155g', kategori: 'Makanan Kaleng', satuan: 'Kaleng', hargaBeli: 12000, hargaJual: 15000, stok: 90, stokMinimum: 20 },
    { sku: 'SKU-00143', namaProduk: 'Kentang Segar Lokal', kategori: 'Sayuran', satuan: 'Kg', hargaBeli: 15000, hargaJual: 20000, stok: 30, stokMinimum: 10 },
  ];

  await db.insert(barang).values(barangData).onDuplicateKeyUpdate({
    set: { updatedAt: new Date() },
  });
  console.log(`   ✅ ${barangData.length} barang ditambahkan`);

  // ─── Seed Transaksi ───────────────────────────────────────────────────────
  console.log('🧾 Menambahkan transaksi contoh...');

  const txData = [
    { nomorTransaksi: 'TX-88210', kasirId: 2, pelangganNama: 'Ani Setiawati', metodePembayaran: 'tunai', subtotal: 154200, pajak: 16962, diskon: 0, total: 171162, status: 'sukses', createdAt: new Date('2024-10-24T14:23:00') },
    { nomorTransaksi: 'TX-88209', kasirId: 2, pelangganNama: 'Budi Pratama', metodePembayaran: 'qris', subtotal: 842000, pajak: 92620, diskon: 10000, total: 924620, status: 'sukses', createdAt: new Date('2024-10-24T13:58:00') },
    { nomorTransaksi: 'TX-88208', kasirId: 3, pelangganNama: 'Pelanggan Umum', metodePembayaran: 'tunai', subtotal: 45000, pajak: 4950, diskon: 0, total: 49950, status: 'pending', createdAt: new Date('2024-10-24T13:12:00') },
    { nomorTransaksi: 'TX-88207', kasirId: 2, pelangganNama: 'Siti Rahayu', metodePembayaran: 'transfer', subtotal: 320000, pajak: 35200, diskon: 5000, total: 350200, status: 'sukses', createdAt: new Date('2024-10-24T12:30:00') },
    { nomorTransaksi: 'TX-88206', kasirId: 3, pelangganNama: 'Pelanggan Umum', metodePembayaran: 'tunai', subtotal: 78500, pajak: 8635, diskon: 0, total: 87135, status: 'sukses', createdAt: new Date('2024-10-24T11:45:00') },
    { nomorTransaksi: 'TX-88205', kasirId: 2, pelangganNama: 'Agus Maulana', metodePembayaran: 'qris', subtotal: 195000, pajak: 21450, diskon: 0, total: 216450, status: 'sukses', createdAt: new Date('2024-10-24T10:20:00') },
    { nomorTransaksi: 'TX-88204', kasirId: 3, pelangganNama: 'Pelanggan Umum', metodePembayaran: 'tunai', subtotal: 56000, pajak: 6160, diskon: 0, total: 62160, status: 'sukses', createdAt: new Date('2024-10-24T09:15:00') },
    { nomorTransaksi: 'TX-88203', kasirId: 2, pelangganNama: 'Rini Wulandari', metodePembayaran: 'tunai', subtotal: 430000, pajak: 47300, diskon: 20000, total: 457300, status: 'sukses', createdAt: new Date('2024-10-23T16:50:00') },
    { nomorTransaksi: 'TX-88202', kasirId: 3, pelangganNama: 'Pelanggan Umum', metodePembayaran: 'tunai', subtotal: 32000, pajak: 3520, diskon: 0, total: 35520, status: 'sukses', createdAt: new Date('2024-10-23T15:30:00') },
    { nomorTransaksi: 'TX-88201', kasirId: 2, pelangganNama: 'Joko Widodo', metodePembayaran: 'qris', subtotal: 680000, pajak: 74800, diskon: 15000, total: 739800, status: 'sukses', createdAt: new Date('2024-10-23T14:10:00') },
  ];

  await db.insert(transaksi).values(txData).onDuplicateKeyUpdate({
    set: { status: 'sukses' },
  });
  console.log(`   ✅ ${txData.length} transaksi ditambahkan`);

  // ─── Seed Detail Transaksi ────────────────────────────────────────────────
  console.log('📋 Menambahkan detail transaksi...');
  const detailData = [
    // TX-88210 (TX id=1)
    { transaksiId: 1, barangId: 1, jumlah: 1, hargaSatuan: 75000, subtotal: 75000 },
    { transaksiId: 1, barangId: 3, jumlah: 3, hargaSatuan: 16500, subtotal: 49500 },
    { transaksiId: 1, barangId: 6, jumlah: 3, hargaSatuan: 3500, subtotal: 10500 },
    { transaksiId: 1, barangId: 11, jumlah: 3, hargaSatuan: 5500, subtotal: 16500 },
    // TX-88209 (TX id=2)
    { transaksiId: 2, barangId: 1, jumlah: 5, hargaSatuan: 75000, subtotal: 375000 },
    { transaksiId: 2, barangId: 2, jumlah: 3, hargaSatuan: 36500, subtotal: 109500 },
    { transaksiId: 2, barangId: 7, jumlah: 10, hargaSatuan: 3500, subtotal: 35000 },
    { transaksiId: 2, barangId: 14, jumlah: 6, hargaSatuan: 10000, subtotal: 60000 },
    // TX-88208 (TX id=3)
    { transaksiId: 3, barangId: 4, jumlah: 3, hargaSatuan: 14000, subtotal: 42000 },
    // TX-88207 (TX id=4)
    { transaksiId: 4, barangId: 1, jumlah: 2, hargaSatuan: 75000, subtotal: 150000 },
    { transaksiId: 4, barangId: 17, jumlah: 2, hargaSatuan: 39000, subtotal: 78000 },
    // TX-88206 (TX id=5)
    { transaksiId: 5, barangId: 1, jumlah: 1, hargaSatuan: 75000, subtotal: 75000 },
  ];

  await db.insert(detailTransaksi).values(detailData);
  console.log(`   ✅ ${detailData.length} detail transaksi ditambahkan`);

  console.log('\n✨ Seeding selesai! Database siap digunakan.');
  console.log('\n📋 Akun Login:');
  console.log('   Super Admin → surya.owner@pusatsembako.com / admin123');
  console.log('   Kasir       → dewi.kasir1@pusatsembako.com  / kasir123');
  console.log('   Admin       → hendra.admin@pusatsembako.com / admin123');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed gagal:', err);
  process.exit(1);
});
