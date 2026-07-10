# Otomasi Notifikasi Iuran Warga → Google Sheet → Group WA

## Context

Kamu jadi bendahara/PIC iuran warga. Alur manual saat ini:
1. Warga chat WA personal ke HP kamu: "sudah transfer iuran ..."
2. Kamu catat manual ke Google Sheet
3. Kamu kirim ulang info ke group WA warga

Tujuan: otomasi step 2 & 3, dengan constraint:
- **Tanpa budget** / seminimal mungkin
- **Tanpa server** — otomasi jalan di HP utama kamu
- **Semi-auto dengan konfirmasi** — bukan full auto, kamu tetap approve sebelum broadcast ke group
- **Format pesan fully terstruktur** — warga wajib pakai format tetap:
  `BAYAR,<Nama>,<Blok>,<Nominal>,<Bulan Tahun>`
  Contoh: `BAYAR,Budi Santoso,A3,150000,Juli 2026`

Format terstruktur ini kunci: bikin parsing trivial (tanpa AI/NLP), otomasi tinggal split by `,`.

**Catatan delimiter koma:** kalau nama warga mengandung koma (mis. gelar "Budi Santoso, S.T."), parsing bakal salah karena field kepecah lebih banyak. Mitigasi di Apps Script: kalau jumlah field > 5, gabungkan field ke-2 sampai (n-3) sebagai nama, sisanya tetap blok/nominal/bulan. Atau minta warga hindari koma di nama.

## Rekomendasi Stack

**MacroDroid (Android, free) + Google Apps Script Web App + Google Sheet**

Ini pilihan paling realistis untuk constraint "HP utama saja, no budget":
- MacroDroid gratis (max 5 macros — cukup untuk case ini)
- Apps Script + Sheet gratis selamanya di akun Google pribadi
- Nol server, nol dependency berbayar
- Nggak pakai library WA unofficial (Baileys/whatsapp-web.js) → **nomor kamu aman dari risk ban WhatsApp**

Trade-off yang sadar diambil:
- Step "kirim ke group WA" tetap butuh 1 tap manual dari kamu (WhatsApp Android tidak expose API buat auto-send ke group tanpa Accessibility Service yang fragile). Karena kamu pilih semi-auto dengan konfirmasi, ini justru pas.

## Arsitektur & Flow

```
Warga kirim WA: "BAYAR,Budi Santoso,A3,150000,Juli 2026"
        │
        ▼
[HP kamu — MacroDroid trigger: Notification WhatsApp containing "BAYAR,"]
        │
        ▼
Parse split by "," → {nama, blok, nominal, bulan}
        │
        ▼
HTTP POST ke Google Apps Script Web App
        │
        ▼
Apps Script: append row ke Sheet "Iuran"
        │  return preview text:
        │  "✅ Warga Budi Santoso (Blok A3) sudah bayar iuran Juli 2026 sebesar Rp150.000"
        ▼
MacroDroid tampil notifikasi konfirmasi dengan 2 tombol:
   [Kirim ke Group]  [Batal]
        │
        ├─ Batal   → macro selesai (data tetap di Sheet, ga di-broadcast)
        └─ Kirim   → Intent buka group WA warga dengan pesan pre-filled
                     kamu tinggal tap tombol Send di WhatsApp (1 tap)
```

## Komponen yang Perlu Disiapkan

### 1. Google Sheet
Sheet baru, mis. nama file "Iuran Warga 2026". Tab pertama header:
`Tanggal | Nama | Blok | Nominal | Bulan | Sumber Pesan`

### 2. Google Apps Script Web App
Bound ke Sheet di atas. Endpoint `doPost(e)`:
- Parse JSON body: `{nama, blok, nominal, bulan, raw, token}`
- Validasi token cocok dengan shared secret di Script Properties
- Append row ke sheet (dengan `new Date()` untuk kolom Tanggal)
- Return JSON: `{ok: true, preview: "Warga <nama> (Blok <blok>) sudah bayar iuran <bulan> sebesar Rp<nominal>"}`
- Deploy sebagai Web App → **Execute as: Me**, **Who has access: Anyone** (URL rahasia; shared secret token di body untuk minimal auth)

### 3. MacroDroid Macros (2 macro)

**Macro A — "Catat Iuran"**
- Trigger: `Notification Received` dari `com.whatsapp`, filter text contains `BAYAR,`
- Actions:
  1. Extract notification text ke variable `raw`
  2. Split `raw` by `,` → set vars `nama`, `blok`, `nominal`, `bulan`
  3. HTTP Request POST ke URL Apps Script, body JSON dengan 4 field + `raw` + token
  4. Simpan response `preview` ke variable
  5. Show Notification: title "Iuran Tercatat", body `{preview}`, action buttons: "Kirim ke Group" (fires Macro B), "Batal"

**Macro B — "Broadcast ke Group"**
- Trigger: notification action button "Kirim ke Group" ditekan
- Actions:
  1. Compose pesan lengkap (template + variabel dari Macro A yang dipass via MacroDroid variable/dictionary)
  2. Intent: `android.intent.action.SEND` dengan `text/plain` + package `com.whatsapp` — buka WA share sheet
  3. Kamu pilih group warga → tap Send (1 tap manual)

Kalau mau lebih smooth, alternatifnya: pakai deep link `https://wa.me/?text=<encoded>` — juga tetap butuh pilih group + tap send.

### 4. Kesepakatan Format ke Warga
Sebelum go-live, umumin ke group warga:
> Mulai bulan depan, kalau sudah transfer iuran, chat saya personal dengan format persis:
> `BAYAR,<Nama Lengkap>,<Blok>,<Nominal tanpa titik>,<Bulan Tahun>`
> Contoh: `BAYAR,Budi Santoso,A3,150000,Juli 2026`
> (pakai koma sebagai pemisah, jangan pakai koma di dalam nama)

Ini adalah asumsi kritis dari plan ini. Kalau warga sering typo format, otomasi bakal miss — mitigasi ada di section berikut.

## Handling Format Salah

Di Apps Script `doPost`, validasi:
- Jumlah field harus tepat 5 (`BAYAR` + 4 data field)
- `nominal` harus angka valid (setelah strip titik/koma)
- `blok` non-empty, `bulan` non-empty
- Kalau invalid → return `{ok: false, preview: "⚠️ Format salah, cek manual"}`

Di MacroDroid, kalau `ok: false`, skip Macro B dan cuma notif kamu buat handle manual. Data tetap tidak masuk Sheet supaya nggak kotor.

## File / Artifact yang Akan Dibuat

Karena ini bukan proyek code di working directory, artifact-nya berupa:

1. **Google Sheet** "Iuran Warga 2026" — bikin di drive.google.com
2. **Apps Script** — Extensions → Apps Script dari Sheet tsb; source ~40 baris JS
3. **MacroDroid macros** — export sebagai `.macro` file bisa di-share, tapi paling gampang set up langsung di app
4. **Snippet Apps Script** siap-paste — akan aku tulis pas fase implementasi

Tidak ada file lokal yang perlu diubah selain plan file ini.

## Verifikasi End-to-End

1. **Unit test Apps Script**: Panggil Web App URL via `curl` dari terminal dengan payload dummy → cek row baru muncul di Sheet
2. **Test MacroDroid trigger**: Kirim WA ke diri sendiri dari nomor lain dengan format valid → cek Macro A jalan, notifikasi konfirmasi muncul
3. **Test flow lengkap**: Tekan "Kirim ke Group" → WA share sheet muncul → pilih group test (bukan group warga asli) → cek pesan terkirim benar
4. **Test format salah**: Kirim WA dengan format `BAYAR,cuma dua field` → cek notifikasi warning muncul, Sheet tidak terisi
5. **Test idempotency**: Kirim pesan yang sama 2x → putuskan behavior: dobel entry atau reject duplikat? (Rekomendasi: append dobel, biar bendahara yang audit — lebih safe daripada silently drop)

## Alternatif Kalau Rekomendasi Utama Gagal

Urutan preferensi kalau MacroDroid ternyata bermasalah:

1. **Tasker (\~Rp30rb one-time)** — lebih powerful dari MacroDroid, worth it kalau kamu mau extend otomasi lain nanti
2. **IFTTT WhatsApp trigger** — dulu ada, sekarang sudah dihapus IFTTT. Skip.
3. **n8n self-hosted di Termux Android** — free, tapi setup rumit dan boros baterai
4. **Baileys/whatsapp-web.js di laptop yang sering nyala** — free, tapi ada risk nomor kena ban WA karena pakai unofficial protocol. **Tidak direkomendasikan untuk nomor pribadi.**
5. **WhatsApp Business API via Meta Cloud API** — free tier 1000 conversation/bulan, tapi butuh nomor terpisah dan verifikasi bisnis. Overkill untuk RT/RW.

## Langkah Berikutnya Setelah Plan Approved

Aku akan siapkan (per komponen, bisa dikerjain paralel):
- Skrip Apps Script `Code.gs` lengkap dengan validasi + shared secret token
- Instruksi step-by-step deploy Apps Script sebagai Web App
- Konfigurasi detail 2 macro MacroDroid (trigger, actions, variable mapping)
- Template pengumuman format `BAYAR,...` untuk group warga
