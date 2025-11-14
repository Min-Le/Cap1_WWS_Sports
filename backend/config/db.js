const sql = require('mssql');
const path = require('path');
// Load backend .env explicitly so scripts launched from repo root still pick it up
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

// Simple connection config that matches working sqlcmd connection
const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,  // Using default instance
  database: process.env.DB_DATABASE,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  },
  options: {                                                                                                                  
    encrypt: false,                // Disable encryption for local dev
    trustServerCertificate: true,  // Trust self-signed cert
    enableArithAbort: true
  },
  requestTimeout: 30000,
  connectionTimeout: 30000
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('✅ Đã kết nối SQL Server');
    
    // Handle pool errors
    pool.on('error', err => {
      console.error('❌ Database pool error:', err);
    });
    
    return pool;
  })
  .catch(err => {
    console.error('❌ Kết nối thất bại', err);
    setTimeout(() => {
      console.log('🔄 Đang thử kết nối lại...');
    }, 5000);
    throw err;
  });

module.exports = { sql, poolPromise };