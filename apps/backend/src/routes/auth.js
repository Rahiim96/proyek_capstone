import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import db from '../db/index.js';
import { pengguna } from '../db/schema.js';

const router = Router();

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan password wajib diisi.' });
    }

    // Cari user berdasarkan email
    const [user] = await db
      .select()
      .from(pengguna)
      .where(eq(pengguna.email, email))
      .limit(1);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    if (user.status === 'suspend') {
      return res.status(403).json({ success: false, message: 'Akun Anda telah disuspend. Hubungi admin.' });
    }

    // Verifikasi password
    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, nama: user.nama, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      success: true,
      message: 'Login berhasil.',
      data: {
        token,
        user: {
          id: user.id,
          nama: user.nama,
          email: user.email,
          role: user.role,
          posisi: user.posisi,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout (client-side, hanya konfirmasi)
router.post('/logout', (req, res) => {
  res.json({ success: true, message: 'Logout berhasil.' });
});

export default router;
