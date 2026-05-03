// Wrapper API untuk semua request ke backend
// Menggunakan native fetch dengan auto-attach JWT token

const BASE_URL = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Jika 401, hapus token dan redirect ke login
  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    return;
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Terjadi kesalahan pada server.');
  }
  return data;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:  (body) => request('/auth/login',  { method: 'POST', body: JSON.stringify(body) }),
  logout: ()     => request('/auth/logout', { method: 'POST' }),
};

// ─── Barang ───────────────────────────────────────────────────────────────────
export const barangAPI = {
  getAll:  (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/barang${qs ? '?' + qs : ''}`);
  },
  getById: (id)     => request(`/barang/${id}`),
  create:  (body)   => request('/barang',     { method: 'POST',   body: JSON.stringify(body) }),
  update:  (id, body) => request(`/barang/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  delete:  (id)     => request(`/barang/${id}`, { method: 'DELETE' }),
};

// ─── Transaksi ────────────────────────────────────────────────────────────────
export const transaksiAPI = {
  getAll:      (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/transaksi${qs ? '?' + qs : ''}`);
  },
  getById:     (id)        => request(`/transaksi/${id}`),
  create:      (body)      => request('/transaksi',           { method: 'POST',  body: JSON.stringify(body) }),
  updateStatus:(id, status)=> request(`/transaksi/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};

// ─── Pengguna ─────────────────────────────────────────────────────────────────
export const penggunaAPI = {
  getAll:  (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/pengguna${qs ? '?' + qs : ''}`);
  },
  create:  (body)      => request('/pengguna',           { method: 'POST',  body: JSON.stringify(body) }),
  update:  (id, body)  => request(`/pengguna/${id}`,    { method: 'PUT',   body: JSON.stringify(body) }),
  delete:  (id)        => request(`/pengguna/${id}`,    { method: 'DELETE' }),
  restore: (id)        => request(`/pengguna/${id}/restore`, { method: 'PATCH' }),
};

// ─── Laporan ──────────────────────────────────────────────────────────────────
export const laporanAPI = {
  dashboard:       ()           => request('/laporan/dashboard'),
  penjualan:       (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/laporan/penjualan${qs ? '?' + qs : ''}`);
  },
  produkTerlaris:  (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/laporan/produk-terlaris${qs ? '?' + qs : ''}`);
  },
};
