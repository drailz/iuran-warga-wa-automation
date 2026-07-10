/**
 * Iuran Warga — Apps Script Web App
 *
 * Endpoint dipanggil oleh MacroDroid saat notifikasi WA dengan prefix "BAYAR,"
 * masuk. Parsing dilakukan di sini (bukan di MacroDroid) supaya format bisa
 * diubah cukup di satu tempat.
 *
 * Deploy: lihat deploy-apps-script.md
 * Konfigurasi token: jalankan fungsi setupToken() sekali dari editor.
 */

const SHEET_NAME = 'Iuran';
const TOKEN_PROP_KEY = 'SHARED_SECRET';

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);

    const expectedToken = PropertiesService.getScriptProperties().getProperty(TOKEN_PROP_KEY);
    if (!expectedToken || body.token !== expectedToken) {
      return jsonResponse({ ok: false, preview: 'Auth gagal — cek token' });
    }

    const raw = String(body.raw || '').trim();
    const parsed = parseMessage(raw);
    if (!parsed.ok) {
      return jsonResponse({ ok: false, preview: 'Format salah: ' + parsed.error });
    }

    const nama = parsed.data.nama;
    const blok = parsed.data.blok;
    const nominal = parsed.data.nominal;
    const bulan = parsed.data.bulan;

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      return jsonResponse({ ok: false, preview: 'Sheet "' + SHEET_NAME + '" tidak ditemukan' });
    }
    sheet.appendRow([new Date(), nama, blok, nominal, bulan, raw]);

    const nominalFmt = 'Rp' + formatIDR(nominal);
    const preview = nama + ' (Blok ' + blok + ') bayar iuran ' + bulan + ' — ' + nominalFmt;
    const broadcast =
      'Info iuran warga:\n\n' +
      '*' + nama + '* (Blok ' + blok + ') telah membayar iuran bulan *' + bulan + '* ' +
      'sebesar *' + nominalFmt + '*.\n\nTerima kasih 🙏';

    return jsonResponse({
      ok: true,
      preview: preview,
      broadcast: broadcast,
      parsed: { nama: nama, blok: blok, nominal: nominal, bulan: bulan }
    });
  } catch (err) {
    return jsonResponse({ ok: false, preview: 'Error: ' + err.message });
  }
}

function parseMessage(raw) {
  const parts = raw.split(',').map(function (s) { return s.trim(); });

  if (parts.length < 5) {
    return { ok: false, error: 'Field kurang (dapat ' + parts.length + ', butuh 5)' };
  }
  if (parts[0].toUpperCase() !== 'BAYAR') {
    return { ok: false, error: 'Prefix bukan BAYAR' };
  }

  const bulan = parts[parts.length - 1];
  const nominalStr = parts[parts.length - 2];
  const blok = parts[parts.length - 3];
  const nama = parts.slice(1, parts.length - 3).join(', ');

  const nominal = parseInt(nominalStr.replace(/[.\s]/g, ''), 10);

  if (!nama) return { ok: false, error: 'Nama kosong' };
  if (!blok) return { ok: false, error: 'Blok kosong' };
  if (!bulan) return { ok: false, error: 'Bulan kosong' };
  if (isNaN(nominal) || nominal <= 0) {
    return { ok: false, error: 'Nominal tidak valid: ' + nominalStr };
  }

  return { ok: true, data: { nama: nama, blok: blok, nominal: nominal, bulan: bulan } };
}

function formatIDR(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Jalankan SEKALI manual dari editor Apps Script setelah ganti nilai di bawah
 * dengan random string. Setelah itu, ganti string di kode ini jadi placeholder
 * agar tidak ke-commit / ke-share.
 */
function setupToken() {
  // TODO: Securely load this value from an environment variable or secrets vault. Do not hardcode.
  const NEW_TOKEN = '[REDACTED_TOKEN_GANTI_MIN_20_KARAKTER_RANDOM]';
  PropertiesService.getScriptProperties().setProperty(TOKEN_PROP_KEY, NEW_TOKEN);
  Logger.log('Token disimpan ke Script Properties. Copy nilai ini ke MacroDroid.');
}
