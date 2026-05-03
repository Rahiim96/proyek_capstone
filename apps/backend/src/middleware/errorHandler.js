export function errorHandler(err, req, res, next) {
  console.error('❌ Error:', err.message);

  const status = err.status || 500;
  const message = err.message || 'Terjadi kesalahan pada server.';

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}
