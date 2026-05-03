import { Router } from 'express';
import { eq, like, or, and, desc, sql } from 'drizzle-orm';
import { z } from 'zod';
import bcrypt from 'bcrypt';
import db from '../db/index.js';
import { pengguna } from '../db/schema.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = Router();

const penggunaSchema = z.object({
  nama:    z.string().min(2, 'Nama minimal 2 karakter').max(100),
  email:   z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter').optional(),
  role:    z.enum(['super_admin', 'admin', 'kasir']).default('kasir'),
  status:  z.enum(['aktif', 'suspend']).default('aktif'),
  posisi:  z.string().max(100).optional(),
});

// GET /api/pengguna
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const { search = '', role = '', status = '', page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let conditions = [];
    if (search) conditions.push(or(like(pengguna.nama, `%${search}%`), like(pengguna.email, `%${search}%`)));
    if (role)   conditions.push(eq(pengguna.role, role));
    if (status) conditions.push(eq(pengguna.status, status));

    const whereClause = conditions.length > 1 ? and(...conditions) : conditions.length === 1 ? conditions[0] : undefined;

    const query = db
      .select({
        id:        pengguna.id,
        nama:      pengguna.nama,
        email:     pengguna.email,
        role:      pengguna.role,
        status:    pengguna.status,
        posisi:    pengguna.posisi,
        createdAt: pengguna.createdAt,
        updatedAt: pengguna.updatedAt,
      })
      .from(pengguna)
      .orderBy(desc(pengguna.createdAt))
      .limit(Number(limit))
      .offset(offset);

    const data = whereClause ? await query.where(whereClause) : await query;

    const countQuery = db.select({ total: sql`COUNT(*)` }).from(pengguna);
    const [{ total }] = whereClause ? await countQuery.where(whereClause) : await countQuery;

    res.json({
      success: true,
      data,
      pagination: { page: Number(page), limit: Number(limit), total: Number(total), totalPages: Math.ceil(Number(total) / Number(limit)) },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/pengguna
router.post('/', verifyToken, requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const parsed = penggunaSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validasi gagal.', errors: parsed.error.flatten().fieldErrors });
    }

    if (!parsed.data.password) {
      return res.status(400).json({ success: false, message: 'Password wajib diisi untuk pengguna baru.' });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const { password, ...rest } = parsed.data;

    const [result] = await db.insert(pengguna).values({ ...rest, passwordHash });
    const [newUser] = await db
      .select({ id: pengguna.id, nama: pengguna.nama, email: pengguna.email, role: pengguna.role, status: pengguna.status, posisi: pengguna.posisi })
      .from(pengguna)
      .where(eq(pengguna.id, result.insertId))
      .limit(1);

    res.status(201).json({ success: true, message: 'Pengguna berhasil ditambahkan.', data: newUser });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Email sudah digunakan.' });
    }
    next(err);
  }
});

// PUT /api/pengguna/:id
router.put('/:id', verifyToken, requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = penggunaSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validasi gagal.', errors: parsed.error.flatten().fieldErrors });
    }

    const updateData = { ...parsed.data };
    if (parsed.data.password) {
      updateData.passwordHash = await bcrypt.hash(parsed.data.password, 10);
      delete updateData.password;
    } else {
      delete updateData.password;
    }

    await db.update(pengguna).set(updateData).where(eq(pengguna.id, id));
    const [updated] = await db
      .select({ id: pengguna.id, nama: pengguna.nama, email: pengguna.email, role: pengguna.role, status: pengguna.status, posisi: pengguna.posisi })
      .from(pengguna)
      .where(eq(pengguna.id, id))
      .limit(1);

    res.json({ success: true, message: 'Pengguna berhasil diperbarui.', data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/pengguna/:id (suspend)
router.delete('/:id', verifyToken, requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Anda tidak dapat menghapus akun sendiri.' });
    }
    await db.update(pengguna).set({ status: 'suspend' }).where(eq(pengguna.id, id));
    res.json({ success: true, message: 'Pengguna berhasil di-suspend.' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/pengguna/:id/restore
router.patch('/:id/restore', verifyToken, requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await db.update(pengguna).set({ status: 'aktif' }).where(eq(pengguna.id, id));
    res.json({ success: true, message: 'Pengguna berhasil dipulihkan.' });
  } catch (err) {
    next(err);
  }
});

export default router;
