const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const pool = require('../server/db');

async function applySchema() {
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = '/';
  const ssl = process.env.DB_SSL === 'true'
    ? { minVersion: 'TLSv1.2', rejectUnauthorized: true }
    : undefined;
  const conn = await mysql.createConnection({ uri: url.toString(), ssl });
  const ddl = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  for (const stmt of ddl.split(';').map(s => s.trim()).filter(Boolean)) {
    await conn.query(stmt);
  }
  await conn.end();
  console.log('Schema applied.');
}

async function runMigrations() {
  console.log('Running database migrations...');
  try {
    await applySchema();
    const [rows] = await pool.query(
      "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'stats' AND COLUMN_NAME = 'stardust'"
    );
    if (rows.length === 0) {
      await pool.query("ALTER TABLE stats ADD COLUMN stardust BIGINT NULL AFTER total_xp");
      console.log("Migration: Added 'stardust' column to 'stats' table.");
    }

    // Auto-migration: ensure stat metric columns allow NULL for stardust-only or partial uploads
    const [notNullCols] = await pool.query(
      "SELECT COLUMN_NAME, COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'stats' AND COLUMN_NAME IN ('level', 'distance_walked', 'caught', 'stop_visited', 'total_xp') AND IS_NULLABLE = 'NO'"
    );
    for (const col of notNullCols) {
      await pool.query(`ALTER TABLE stats MODIFY COLUMN ${col.COLUMN_NAME} ${col.COLUMN_TYPE} NULL`);
      console.log(`Migration: Made column '${col.COLUMN_NAME}' nullable in 'stats' table.`);
    }

    // Clean up existing Stardust entries where zeroes were saved instead of NULL.
    const [[{ dirtyCount }]] = await pool.query(
      "SELECT COUNT(*) AS dirtyCount FROM stats WHERE stardust IS NOT NULL AND level IS NULL AND (caught = 0 OR distance_walked = 0 OR total_xp = 0)"
    );
    if (dirtyCount > 0) {
      await pool.query(
        "UPDATE stats SET distance_walked = NULL, caught = NULL, total_xp = NULL WHERE stardust IS NOT NULL AND level IS NULL AND (caught = 0 OR distance_walked = 0 OR total_xp = 0)"
      );
      console.log(`Migration: Nullified zeroes on ${dirtyCount} stardust-only stat row(s).`);
    }
    console.log('Migrations completed successfully.');
  } catch (err) {
    console.warn('Migration warning:', err.message);
  }
}

if (require.main === module) {
  runMigrations().then(() => process.exit(0)).catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = runMigrations;
