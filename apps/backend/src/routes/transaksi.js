import { Router } from 'express';
import { eq, desc, like, or, and, sql } from 'drizzle-orm';
import { z } from 'zod';
import db from '../db/index.js';
import { transaksi, detailTransaksi, barang, pengguna } from '../db/schema.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// Helper: generate nomor transaksi
function generateNomorTx() {
  const now = Date.now();
  return `TX-${now.toString().slice(-8)}`;
}

// GET /api/transaksi
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const { search = '', status = '', page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let conditions = [];
    if (search) conditions.push(or(like(transaksi.nomorTransaksi, `%${search}%`), like(transaksi.pelangganNama, `%${search}%`)));
    if (status) conditions.push(eq(transaksi.status, status));

    const whereClause = conditions.length > 1 ? and(...conditions) : conditions.length === 1 ? conditions[0] : undefined;

    const query = db
      .select({
        id:               transaksi.id,
        nomorTransaksi:   transaksi.nomorTransaksi,
        pelangganNama:    transaksi.pelangganNama,
        metodePembayaran: transaksi.metodePembayaran,
        subtotal:         transaksi.subtotal,
        pajak:            transaksi.pajak,
        diskon:           transaksi.diskon,
        total:            transaksi.total,
        status:           transaksi.status,
        createdAt:        transaksi.createdAt,
        kasirNama:        pengguna.nama,
      })
      .from(transaksi)
      .leftJoin(pengguna, eq(transaksi.kasirId, pengguna.id))
      .orderBy(desc(transaksi.createdAt))
      .limit(Number(limit))
      .offset(offset);

    const data = whereClause ? await query.where(whereClause) : await query;

    const countQuery = db.select({ total: sql`COUNT(*)` }).from(transaksi);
    const [{ total }] = whereClause ? await countQuery.where(whereClause) : await countQuery;

    res.json({
      success: true,
      data,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: Number(total),
        totalPages: Math.ceil(Number(total) / Number(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/transaksi/:id (detail dengan items)
router.get('/:id', verifyToken, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [tx] = await db
      .select({
        id: transaksi.id,
        nomorTransaksi: transaksi.nomorTransaksi,
        pelangganNama: transaksi.pelangganNama,
        metodePembayaran: transaksi.metodePembayaran,
        subtotal: transaksi.subtotal,
        pajak: transaksi.pajak,
        diskon: transaksi.diskon,
        total: transaksi.total,
        status: transaksi.status,
        createdAt: transaksi.createdAt,
        kasirNama: pengguna.nama,
      })
      .from(transaksi)
      .leftJoin(pengguna, eq(transaksi.kasirId, pengguna.id))
      .where(eq(transaksi.id, id))
      .limit(1);

    if (!tx) return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });

    const items = await db
      .select({
        id: detailTransaksi.id,
        jumlah: detailTransaksi.jumlah,
        hargaSatuan: detailTransaksi.hargaSatuan,
        subtotal: detailTransaksi.subtotal,
        namaBarang: barang.namaProduk,
        sku: barang.sku,
        satuan: barang.satuan,
      })
      .from(detailTransaksi)
      .leftJoin(barang, eq(detailTransaksi.barangId, barang.id))
      .where(eq(detailTransaksi.transaksiId, id));

    res.json({ success: true, data: { ...tx, items } });
  } catch (err) {
    next(err);
  }
});

// POST /api/transaksi
const transaksiSchema = z.object({
  pelangganNama:    z.string().optional().default('Pelanggan Umum'),
  metodePembayaran: z.enum(['tunai', 'qris', 'transfer']).default('tunai'),
  diskon:           z.coerce.number().min(0).default(0),
  items: z.array(z.object({
    barangId:    z.coerce.number().int().positive(),
    jumlah:      z.coerce.number().int().positive(),
    hargaSatuan: z.coerce.number().positive(),
  })).min(1, 'Minimal 1 item'),
});

router.post('/', verifyToken, async (req, res, next) => {
  try {
    const parsed = transaksiSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validasi gagal.', errors: parsed.error.flatten().fieldErrors });
    }

    const { pelangganNama, metodePembayaran, diskon, items } = parsed.data;

    // Hitung total
    const subtotal = items.reduce((sum, item) => sum + item.hargaSatuan * item.jumlah, 0);
    const pajak    = Math.round(subtotal * 0.11);
    const total    = subtotal + pajak - diskon;

    // Insert transaksi
    const nomorTransaksi = generateNomorTx();
    const [txResult] = await db.insert(transaksi).values({
      nomorTransaksi,
      kasirId: req.user.id,
      pelangganNama,
      metodePembayaran,
      subtotal: subtotal.toString(),
      pajak: pajak.toString(),
      diskon: diskon.toString(),
      total: total.toString(),
      status: 'sukses',
    });

    const txId = txResult.insertId;

    // Insert detail & kurangi stok
    for (const item of items) {
      const sub = item.hargaSatuan * item.jumlah;
      await db.insert(detailTransaksi).values({
        transaksiId: txId,
        barangId: item.barangId,
        jumlah: item.jumlah,
        hargaSatuan: item.hargaSatuan.toString(),
        subtotal: sub.toString(),
      });

      // Kurangi stok
      await db
        .update(barang)
        .set({ stok: sql`stok - ${item.jumlah}` })
        .where(eq(barang.id, item.barangId));
    }

    const [newTx] = await db.select().from(transaksi).where(eq(transaksi.id, txId)).limit(1);
    res.status(201).json({ success: true, message: 'Transaksi berhasil dibuat.', data: newTx });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/transaksi/:id/status
router.patch('/:id/status', verifyToken, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    const valid = ['sukses', 'pending', 'batal'];
    if (!valid.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status tidak valid.' });
    }

    await db.update(transaksi).set({ status }).where(eq(transaksi.id, id));
    res.json({ success: true, message: 'Status transaksi diperbarui.' });
  } catch (err) {
    next(err);
  }
});

export default router;
