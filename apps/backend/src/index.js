import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import authRoutes     from './routes/auth.js';
import barangRoutes   from './routes/barang.js';
import transaksiRoutes from './routes/transaksi.js';
import penggunaRoutes from './routes/pengguna.js';
import laporanRoutes  from './routes/laporan.js';
import { errorHandler } from './middleware/errorHandler.js';

const app  = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Pusat Sembako API is running 🚀', timestamp: new Date().toISOString() });
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/barang',    barangRoutes);
app.use('/api/transaksi', transaksiRoutes);
app.use('/api/pengguna',  penggunaRoutes);
app.use('/api/laporan',   laporanRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} tidak ditemukan.` });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Pusat Sembako Backend berjalan di http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
  console.log(`\n📡 API Endpoints:`);
  console.log(`   POST   /api/auth/login`);
  console.log(`   GET    /api/barang`);
  console.log(`   GET    /api/transaksi`);
  console.log(`   GET    /api/pengguna`);
  console.log(`   GET    /api/laporan/dashboard`);
});

export default app;
