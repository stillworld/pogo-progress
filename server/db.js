const mysql = require("mysql2/promise");
require("dotenv").config();

const ssl = process.env.DB_SSL === 'true'
  ? { minVersion: 'TLSv1.2', rejectUnauthorized: true }
  : undefined;

const pool = mysql.createPool({
  uri: process.env.DATABASE_URL,
  timezone: '+00:00',
  ssl,
  maxIdle: 5,
  idleTimeout: 60000
});

// Set session timezone to UTC once per connection initialization
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

module.exports = pool;

