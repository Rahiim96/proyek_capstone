import { Router } from 'express';
import { eq, like, or, and, desc, sql } from 'drizzle-orm';
import { z } from 'zod';
import db from '../db/index.js';
import { barang } from '../db/schema.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// Schema validasi barang
const barangSchema = z.object({
  sku:         z.string().min(1, 'SKU wajib diisi').max(50),
  namaProduk:  z.string().min(1, 'Nama produk wajib diisi').max(200),
  kategori:    z.string().min(1, 'Kategori wajib diisi').max(100),
  satuan:      z.string().min(1, 'Satuan wajib diisi').max(50),
  hargaBeli:   z.coerce.number().positive('Harga beli harus positif'),
  hargaJual:   z.coerce.number().positive('Harga jual harus positif'),
  stok:        z.coerce.number().int().min(0, 'Stok tidak boleh negatif'),
  stokMinimum: z.coerce.number().int().min(0).default(10),
  deskripsi:   z.string().optional(),
});

// GET /api/barang
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const { search = '', kategori = '', page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let conditions = [eq(barang.isActive, true)];
    if (search) {
      conditions.push(
        or(
          like(barang.namaProduk, `%${search}%`),
          like(barang.sku, `%${search}%`)
        )
      );
    }
    if (kategori) {
      conditions.push(eq(barang.kategori, kategori));
    }

    const whereClause = conditions.length > 1 ? and(...conditions) : conditions[0];

    const data = await db
      .select()
      .from(barang)
      .where(whereClause)
      .orderBy(desc(barang.createdAt))
      .limit(Number(limit))
      .offset(offset);

    const [{ total }] = await db
      .select({ total: sql`COUNT(*)` })
      .from(barang)
      .where(whereClause);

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

// GET /api/barang/:id
router.get('/:id', verifyToken, async (req, res, next) => {
  try {
    const [item] = await db.select().from(barang).where(eq(barang.id, Number(req.params.id))).limit(1);
    if (!item) return res.status(404).json({ success: false, message: 'Barang tidak ditemukan.' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

// POST /api/barang
router.post('/', verifyToken, async (req, res, next) => {
  try {
    const parsed = barangSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validasi gagal.', errors: parsed.error.flatten().fieldErrors });
    }

    const [result] = await db.insert(barang).values(parsed.data);
    const [newItem] = await db.select().from(barang).where(eq(barang.id, result.insertId)).limit(1);

    res.status(201).json({ success: true, message: 'Barang berhasil ditambahkan.', data: newItem });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'SKU sudah digunakan oleh barang lain.' });
    }
    next(err);
  }
});

// PUT /api/barang/:id
router.put('/:id', verifyToken, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = barangSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validasi gagal.', errors: parsed.error.flatten().fieldErrors });
    }

    await db.update(barang).set(parsed.data).where(eq(barang.id, id));
    const [updated] = await db.select().from(barang).where(eq(barang.id, id)).limit(1);

    res.json({ success: true, message: 'Barang berhasil diperbarui.', data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/barang/:id (soft delete)
router.delete('/:id', verifyToken, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await db.update(barang).set({ isActive: false }).where(eq(barang.id, id));
    res.json({ success: true, message: 'Barang berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
});

export default router;
