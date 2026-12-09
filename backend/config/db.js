const mysql = require('mysql2');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const workers = Math.max(1, Number(process.env.CLUSTER_WORKERS) || 1);
const computedLimit = Math.min(75, Math.max(15, Math.floor(120 / workers)));
const connectionLimit = Number(process.env.DB_POOL_LIMIT) || Math.min(60, computedLimit);

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit,
  maxIdle: Math.min(connectionLimit, Number(process.env.DB_MAX_IDLE) || 30),
  idleTimeout: Number(process.env.DB_IDLE_TIMEOUT_MS) || 60000,
  queueLimit: process.env.DB_QUEUE_LIMIT !== undefined ? Number(process.env.DB_QUEUE_LIMIT) : 0,
  connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS) || 10000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
});

// Prevent unhandled 'error' events on idle pool connections from crashing Node
pool.on('error', (err) => {
  console.error('MySQL pool error:', err.code || err.message);
});

const promisePool = pool.promise();

/**
 * Runs a callback inside a MySQL transaction and guarantees rollback on error
 * and connection release in all outcomes.
 */
promisePool.withTransaction = async (fn) => {
  const conn = await promisePool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch (_) {
      // Ignore rollback failures on already-closed connections
    }
    throw err;
  } finally {
    conn.release();
  }
};

promisePool.getPoolStats = () => {
  const raw = pool;
  return {
    connectionLimit,
    totalConnections: raw._allConnections ? raw._allConnections.length : 0,
    freeConnections: raw._freeConnections ? raw._freeConnections.length : 0,
    queuedRequests: raw._connectionQueue ? raw._connectionQueue.length : 0,
  };
};

module.exports = promisePool;
