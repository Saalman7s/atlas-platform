'use strict';

const fs = require('node:fs');

/**
 * Card: "کلید قطع: مسیر SESSION_CONSOLE_STATE_FILE (پیش‌فرض
 * /etc/atlas/session-console.state) — اگر فایل هست و محتوایش off است،
 * هر درخواست 503. نبودن فایل = روشن."
 *
 * Three cases, by design:
 *   - file missing (ENOENT)        -> console is ON (false)
 *   - file exists, content "off"   -> console is OFF (true)
 *   - file exists, any other error
 *     (permissions, I/O, etc.)     -> fail CLOSED (true)
 * The third case is not in the card's literal text but is the safer
 * reading of a kill switch: an operator who can't be sure the file is
 * readable should see the console refuse requests, not silently serve as
 * if the switch were "on". A transient read error silently being treated
 * as "on" would defeat the point of having an out-of-band off switch at
 * all. Logged server-side (never in the response body, which is just
 * `{"error":"console_disabled"}` either way) so it's diagnosable.
 */
function isConsoleOff(statePath) {
  let content;
  try {
    content = fs.readFileSync(statePath, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return false;
    console.error(`[session-console] could not read state file "${statePath}": ${err.message} — failing closed (console_disabled)`);
    return true;
  }
  return content.trim() === 'off';
}

module.exports = { isConsoleOff };
