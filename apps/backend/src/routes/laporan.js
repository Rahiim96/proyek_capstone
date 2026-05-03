import { Router } from 'express';
import { eq, gte, lte, and, desc, sql, lt } from 'drizzle-orm';
import db from '../db/index.js';
import { transaksi, detailTransaksi, barang, pengguna } from '../db/schema.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// GET /api/laporan/dashboard
router.get('/dashboard', verifyToken, async (req, res, next) => {
  try {
    // Total penjualan hari ini
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const [salesData] = await db
      .select({ total: sql`COALESCE(SUM(total), 0)`, count: sql`COUNT(*)` })
      .from(transaksi)
      .where(and(gte(transaksi.createdAt, today), lt(transaksi.createdAt, tomorrow), eq(transaksi.status, 'sukses')));

    // Total penjualan kemarin (perbandingan)
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const [yesterdayData] = await db
      .select({ total: sql`COALESCE(SUM(total), 0)` })
      .from(transaksi)
      .where(and(gte(transaksi.createdAt, yesterday), lt(transaksi.createdAt, today), eq(transaksi.status, 'sukses')));

    // Total all-time
    const [totalAllTime] = await db
      .select({ total: sql`COALESCE(SUM(total), 0)` })
      .from(transaksi)
      .where(eq(transaksi.status, 'sukses'));

    // Inventory stats
    const [{ totalSku }] = await db.select({ totalSku: sql`COUNT(*)` }).from(barang).where(eq(barang.isActive, true));
    const [{ aktivJual }] = await db.select({ aktivJual: sql`COUNT(*)` }).from(barang).where(and(eq(barang.isActive, true), sql`stok > 0`));
    const [{ stokMenipis }] = await db
      .select({ stokMenipis: sql`COUNT(*)` })
      .from(barang)
      .where(and(eq(barang.isActive, true), sql`stok <= stok_minimum AND stok > 0`));
    const [{ stokHabis }] = await db
      .select({ stokHabis: sql`COUNT(*)` })
      .from(barang)
      .where(and(eq(barang.isActive, true), sql`stok = 0`));
    const [{ assetValue }] = await db
      .select({ assetValue: sql`COALESCE(SUM(harga_jual * stok), 0)` })
      .from(barang)
      .where(eq(barang.isActive, true));

    // User stats
    const [{ totalUser }] = await db.select({ totalUser: sql`COUNT(*)` }).from(pengguna).where(eq(pengguna.status, 'aktif'));

    // Transaksi terbaru (5)
    const recentTx = await db
      .select({
        id: transaksi.id,
        nomorTransaksi: transaksi.nomorTransaksi,
        pelangganNama: transaksi.pelangganNama,
        total: transaksi.total,
        status: transaksi.status,
        createdAt: transaksi.createdAt,
      })
      .from(transaksi)
      .orderBy(desc(transaksi.createdAt))
      .limit(5);

    // Weekly sales (7 hari terakhir)
    const weeklySales = await db.execute(sql`
      SELECT 
        DATE(created_at) as tanggal,
        COALESCE(SUM(total), 0) as total
      FROM transaksi
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        AND status = 'sukses'
      GROUP BY DATE(created_at)
      ORDER BY tanggal ASC
    `);

    const todayTotal    = Number(salesData.total) || 0;
    const yesterdayTotal = Number(yesterdayData.total) || 0;
    const pctChange = yesterdayTotal > 0 ? ((todayTotal - yesterdayTotal) / yesterdayTotal) * 100 : 0;

    res.json({
      success: true,
      data: {
        penjualan: {
          hariIni: todayTotal,
          kemarin: yesterdayTotal,
          persentasePerubahan: pctChange.toFixed(1),
          totalAllTime: Number(totalAllTime.total) || 0,
          jumlahTransaksiHariIni: Number(salesData.count) || 0,
        },
        inventory: {
          totalSku: Number(totalSku),
          aktivJual: Number(aktivJual),
          stokMenipis: Number(stokMenipis),
          stokHabis: Number(stokHabis),
          assetValue: Number(assetValue) || 0,
        },
        pengguna: { totalAktif: Number(totalUser) },
        recentTransaksi: recentTx,
        weeklySales: weeklySales[0],
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/laporan/penjualan
router.get('/penjualan', verifyToken, async (req, res, next) => {
  try {
    const { dari, sampai, page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let conditions = [eq(transaksi.status, 'sukses')];
    if (dari)   conditions.push(gte(transaksi.createdAt, new Date(dari)));
    if (sampai) conditions.push(lte(transaksi.createdAt, new Date(sampai + 'T23:59:59')));

    const whereClause = and(...conditions);

    const [stats] = await db
      .select({
        totalPendapatan: sql`COALESCE(SUM(total), 0)`,
        jumlahTransaksi: sql`COUNT(*)`,
        rataRataKeranjang: sql`COALESCE(AVG(total), 0)`,
        totalPajak: sql`COALESCE(SUM(pajak), 0)`,
        totalDiskon: sql`COALESCE(SUM(diskon), 0)`,
      })
      .from(transaksi)
      .where(whereClause);

    const data = await db
      .select({
        id: transaksi.id,
        nomorTransaksi: transaksi.nomorTransaksi,
        pelangganNama: transaksi.pelangganNama,
        metodePembayaran: transaksi.metodePembayaran,
        total: transaksi.total,
        status: transaksi.status,
        createdAt: transaksi.createdAt,
        kasirNama: pengguna.nama,
      })
      .from(transaksi)
      .leftJoin(pengguna, eq(transaksi.kasirId, pengguna.id))
      .where(whereClause)
      .orderBy(desc(transaksi.createdAt))
      .limit(Number(limit))
      .offset(offset);

    const [{ totalCount }] = await db
      .select({ totalCount: sql`COUNT(*)` })
      .from(transaksi)
      .where(whereClause);

    res.json({
      success: true,
      data,
      stats: {
        totalPendapatan:   Number(stats.totalPendapatan),
        jumlahTransaksi:   Number(stats.jumlahTransaksi),
        rataRataKeranjang: Number(stats.rataRataKeranjang),
        totalPajak:        Number(stats.totalPajak),
        totalDiskon:       Number(stats.totalDiskon),
      },
      pagination: {
        page: Number(page), limit: Number(limit),
        total: Number(totalCount),
        totalPages: Math.ceil(Number(totalCount) / Number(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/laporan/produk-terlaris
router.get('/produk-terlaris', verifyToken, async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const result = await db.execute(sql`
      SELECT 
        b.id, b.nama_produk, b.kategori, b.satuan, b.harga_jual, b.stok,
        COALESCE(SUM(dt.jumlah), 0) as total_terjual,
        COALESCE(SUM(dt.subtotal), 0) as total_pendapatan
      FROM barang b
      LEFT JOIN detail_transaksi dt ON b.id = dt.barang_id
      LEFT JOIN transaksi t ON dt.transaksi_id = t.id AND t.status = 'sukses'
      WHERE b.is_active = 1
      GROUP BY b.id
      ORDER BY total_terjual DESC
      LIMIT ${Number(limit)}
    `);

    res.json({ success: true, data: result[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
