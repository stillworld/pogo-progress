const fs = require('fs');
const path = require('path');

const LOG_DIR = process.env.UPLOAD_LOG_DIR || path.join(__dirname, '..', 'logs');

/**
 * Append one JSON line per upload to server/logs/uploads-YYYY-MM-DD.log so
 * agents/humans can inspect what OCR produced without a debugger. Disabled
 * under tests or with UPLOAD_LOG=false. Never throws — logging must not
 * break uploads.
 */
function logUpload(entry) {
  if (process.env.UPLOAD_LOG === 'false' || process.env.NODE_ENV === 'test') {
    return;
  }
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const day = new Date().toISOString().slice(0, 10);
    const file = path.join(LOG_DIR, `uploads-${day}.log`);
    fs.appendFileSync(file, `${JSON.stringify({ ts: new Date().toISOString(), ...entry })}\n`);
  } catch {
    // best-effort logging only
  }
}

module.exports = { logUpload };
