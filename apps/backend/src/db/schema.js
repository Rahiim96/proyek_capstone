import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  int,
  varchar,
  text,
  decimal,
  timestamp,
  mysqlEnum,
  boolean,
} from 'drizzle-orm/mysql-core';

// ─── Tabel Pengguna ───────────────────────────────────────────────────────────
export const pengguna = mysqlTable('pengguna', {
  id:           int('id').autoincrement().primaryKey(),
  nama:         varchar('nama', { length: 100 }).notNull(),
  email:        varchar('email', { length: 150 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role:         mysqlEnum('role', ['super_admin', 'admin', 'kasir']).default('kasir').notNull(),
  status:       mysqlEnum('status', ['aktif', 'suspend']).default('aktif').notNull(),
  posisi:       varchar('posisi', { length: 100 }),
  createdAt:    timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt:    timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`).onUpdateNow(),
});

// ─── Tabel Barang ─────────────────────────────────────────────────────────────
export const barang = mysqlTable('barang', {
  id:           int('id').autoincrement().primaryKey(),
  sku:          varchar('sku', { length: 50 }).notNull().unique(),
  namaProduk:   varchar('nama_produk', { length: 200 }).notNull(),
  kategori:     varchar('kategori', { length: 100 }).notNull(),
  satuan:       varchar('satuan', { length: 50 }).default('pcs').notNull(),
  hargaBeli:    decimal('harga_beli', { precision: 15, scale: 2 }).notNull(),
  hargaJual:    decimal('harga_jual', { precision: 15, scale: 2 }).notNull(),
  stok:         int('stok').default(0).notNull(),
  stokMinimum:  int('stok_minimum').default(10).notNull(),
  deskripsi:    text('deskripsi'),
  isActive:     boolean('is_active').default(true).notNull(),
  createdAt:    timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt:    timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`).onUpdateNow(),
});

// ─── Tabel Transaksi ──────────────────────────────────────────────────────────
export const transaksi = mysqlTable('transaksi', {
  id:               int('id').autoincrement().primaryKey(),
  nomorTransaksi:   varchar('nomor_transaksi', { length: 30 }).notNull().unique(),
  kasirId:          int('kasir_id').references(() => pengguna.id),
  pelangganNama:    varchar('pelanggan_nama', { length: 100 }).default('Pelanggan Umum'),
  metodePembayaran: mysqlEnum('metode_pembayaran', ['tunai', 'qris', 'transfer']).default('tunai'),
  subtotal:         decimal('subtotal', { precision: 15, scale: 2 }).notNull(),
  pajak:            decimal('pajak', { precision: 15, scale: 2 }).default('0'),
  diskon:           decimal('diskon', { precision: 15, scale: 2 }).default('0'),
  total:            decimal('total', { precision: 15, scale: 2 }).notNull(),
  status:           mysqlEnum('status', ['sukses', 'pending', 'batal']).default('sukses'),
  createdAt:        timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// ─── Tabel Detail Transaksi ───────────────────────────────────────────────────
export const detailTransaksi = mysqlTable('detail_transaksi', {
  id:            int('id').autoincrement().primaryKey(),
  transaksiId:   int('transaksi_id').notNull().references(() => transaksi.id),
  barangId:      int('barang_id').notNull().references(() => barang.id),
  jumlah:        int('jumlah').notNull(),
  hargaSatuan:   decimal('harga_satuan', { precision: 15, scale: 2 }).notNull(),
  subtotal:      decimal('subtotal', { precision: 15, scale: 2 }).notNull(),
});
