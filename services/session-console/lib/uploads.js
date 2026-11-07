'use strict';

/**
 * lib/uploads.js — card SMO-M29/4: file archival for the
 * `POST /sessions/:station/:short/upload` endpoint.
 *
 * Design decisions (card spec):
 * • Destination: `<os.homedir()>/داده/پیوست‌ها/<jalaali-date>/<short>/<safe-name>`
 *   Each session-console instance runs as its own Linux user, so homedir
 *   isolates uploads per-instance automatically.
 * • One file per request (the panel sends multiple requests in sequence).
 * • 50 MB hard cap enforced by counting bytes during streaming; `content-length`
 *   is a first-pass hint but is never trusted alone.
 * • Filename sanitisation: basename only, strip control chars and null bytes,
 *   strip leading dots/spaces, strip trailing spaces/dots, fall back to "file".
 *   Collisions: append "-2", "-3" … before the extension.
 * • Jalaali date with LATIN (ASCII) digits via `fa-IR-u-nu-latn` locale
 *   (Asia/Tehran timezone).
 */

const fs = require('node:fs');
const path = require('node:path');

const UPLOAD_MAX_BYTES = 50 * 1024 * 1024; // 50 MB

/**
 * Returns today's Jalaali date as "YYYY-MM-DD" with ASCII (Latin) digits,
 * in the Asia/Tehran timezone.
 *
 * Uses the BCP 47 `u-nu-latn` extension so ICU outputs ASCII numerals
 * regardless of the system locale.  Separators in `fa-IR` are "/" — we
 * normalise to "-" so the value is a safe directory name.
 */
function jalaaliDateStr() {
  const raw = new Date().toLocaleDateString('fa-IR-u-nu-latn', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tehran',
  });
  // "1405/08/14" → "1405-08-14"
  return raw.replace(/\//g, '-');
}

/**
 * Sanitises a raw filename: extracts the basename (strips path separators),
 * removes null bytes and control characters (0x00–0x1F, 0x7F), strips
 * leading dots and spaces (avoid hidden files and Windows confusion), strips
 * trailing spaces and dots.  Falls back to "file" when the result is empty.
 *
 * The extension (if any) is preserved.  Uniqueness is NOT enforced here —
 * `resolveUploadPath` does that.
 */
function sanitizeFilename(rawName) {
  // basename only — no path traversal.
  let name = path.basename(String(rawName || ''));
  // Strip null bytes and all C0 control characters + DEL.
  // eslint-disable-next-line no-control-regex
  name = name.replace(/[\x00-\x1F\x7F]/g, '');
  // Strip leading dots and spaces (hidden files / Windows reserved names).
  name = name.replace(/^[.\s]+/, '');
  // Strip trailing spaces and dots (Windows path normalisation issue).
  name = name.replace(/[\s.]+$/, '');
  return name || 'file';
}

/**
 * Resolves a unique upload path under
 * `<homeDir>/داده/پیوست‌ها/<jalaali-date>/<short>/`.
 * If `safeName` already exists on disk, appends "-2", "-3", … before the
 * extension until an unused name is found.
 *
 * Returns `{ dir, filePath }` where `dir` is the containing directory (not
 * yet created) and `filePath` is the final unique path.
 */
function resolveUploadPath(homeDir, short, safeName) {
  const dateDir = jalaaliDateStr();
  const dir = path.join(homeDir, 'داده', 'پیوست‌ها', dateDir, short);

  const ext = path.extname(safeName);
  const base = path.basename(safeName, ext);

  let candidate = path.join(dir, safeName);
  let counter = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${base}-${counter}${ext}`);
    counter++;
  }
  return { dir, filePath: candidate };
}

/**
 * Streams a Node.js Readable into a file on disk.
 *
 * @param {string} homeDir   - Process home directory (`os.homedir()`).
 * @param {string} short     - 8-hex session id (directory component).
 * @param {string} rawName   - Filename from the HTTP header (unsanitised).
 * @param {import('stream').Readable} readable - The request stream.
 * @param {number} [maxBytes] - Per-file size cap (default 50 MB).
 * @returns {Promise<{ path: string, name: string, size: number }>}
 *
 * Rejects with `{ code: 'FILE_TOO_LARGE' }` if the stream exceeds `maxBytes`.
 * Cleans up the partial file on any error.
 */
async function saveRawUpload(homeDir, short, rawName, readable, maxBytes = UPLOAD_MAX_BYTES) {
  const safeName = sanitizeFilename(rawName);
  const { dir, filePath } = resolveUploadPath(homeDir, short, safeName);

  fs.mkdirSync(dir, { recursive: true });

  return new Promise((resolve, reject) => {
    const writeStream = fs.createWriteStream(filePath);
    let size = 0;
    let done = false;

    function abort(err) {
      if (done) return;
      done = true;
      // Stop the readable from delivering more data.
      readable.unpipe(writeStream);
      readable.destroy?.();
      writeStream.destroy();
      // Best-effort cleanup of the partial file; ignore errors.
      fs.unlink(filePath, () => {});
      reject(err);
    }

    readable.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        abort(Object.assign(new Error('file too large'), { code: 'FILE_TOO_LARGE' }));
      }
    });
    readable.on('error', (err) => abort(err));
    writeStream.on('error', (err) => abort(err));
    writeStream.on('finish', () => {
      if (done) return;
      done = true;
      resolve({ path: filePath, name: path.basename(filePath), size });
    });

    readable.pipe(writeStream);
  });
}

module.exports = { sanitizeFilename, jalaaliDateStr, resolveUploadPath, saveRawUpload, UPLOAD_MAX_BYTES };
