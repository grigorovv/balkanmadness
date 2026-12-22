// Table reservations → Google Sheet. Paste this into the sheet's Extensions > Apps Script (steps in README.md).
// Every request becomes a row. A table is taken until you set its Status to "Cancelled".
const HEADERS = ['Received', 'Status', 'Event', 'Date', 'Club', 'Table', 'People', 'Bundle', 'Name', 'Phone', 'Email', 'Notes', 'Event ID'];
const COL = { status: 1, table: 5, eventId: 12 };

function sheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName('Reservations');
  if (!sheet) {
    sheet = book.insertSheet('Reservations');
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function takenTables_(sheet, eventId) {
  return sheet.getDataRange().getValues().slice(1)
    .filter((r) => text_(r[COL.eventId]) === eventId && text_(r[COL.status]).toLowerCase() !== 'cancelled')
    .map((r) => text_(r[COL.table]));
}

const text_ = (v) => String(v == null ? '' : v).trim();
const clean_ = (v) => text_(v).slice(0, 300);
// The leading apostrophe makes Sheets store plain text, so nothing a visitor types can run as a formula.
const cell_ = (v) => (v ? "'" + v : '');
const reply_ = (data) => ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);

// The site asks which tables are taken. Only table numbers are returned, never names or phone numbers.
function doGet(e) {
  return reply_({ taken: takenTables_(sheet_(), clean_(e.parameter.event)) });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    if (d.website) return reply_({ ok: true });   // hidden field that only spam bots fill in
    const v = (key) => clean_(d[key]);
    if (!v('eventId') || !v('table') || !v('name') || !v('phone')) return reply_({ ok: false, error: 'missing' });
    const sheet = sheet_();
    if (takenTables_(sheet, v('eventId')).indexOf(v('table')) !== -1) return reply_({ ok: false, error: 'taken' });
    sheet.appendRow([new Date(), 'New'].concat(['event', 'date', 'club', 'table', 'guests', 'bundle', 'name', 'phone', 'email', 'notes', 'eventId'].map((k) => cell_(v(k)))));
    SpreadsheetApp.flush();
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: 'failed' });
  } finally {
    lock.releaseLock();
  }
}
