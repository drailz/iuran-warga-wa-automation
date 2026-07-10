# Iuran Warga → Google Sheet → Group WA

Otomasi semi-auto untuk bendahara/PIC iuran warga: **terima chat WA dari warga → auto-catat ke Google Sheet → 1 tap konfirmasi → broadcast ke group WA warga**.

Dibangun tanpa server, tanpa budget bulanan, dan tanpa library WhatsApp unofficial — jadi nomor pribadi kamu aman dari risiko ban.

## Kenapa Ini Ada

Bendahara RT/RW/perumahan biasanya harus:
1. Baca chat konfirmasi transfer dari warga di WA personal
2. Salin manual ke buku iuran (biasanya Excel/Sheet)
3. Umumin ulang ke group warga biar transparan

Repetitif, gampang lupa, dan bikin lambat tutup buku bulanan. Repo ini otomasi step 2 & 3 dengan constraint realistis: cukup pakai HP utama kamu, MacroDroid gratis, dan Google Apps Script.

## Fitur

- 📥 **Auto-catat** ke Google Sheet begitu chat konfirmasi pembayaran masuk
- ✅ **Konfirmasi 1 tap** sebelum broadcast — mencegah salah kirim ke group
- 🔒 **Shared secret token** — Web App tidak bisa disalahgunakan orang lain
- 🚫 **Validasi format** — pesan salah tidak masuk Sheet, kamu dinotifikasi manual
- 📱 **Jalan di HP utama** — tidak butuh device kedua atau server
- 💰 **Nol biaya bulanan** — semua komponen di free tier / gratis selamanya

## Arsitektur

```
Warga chat: "BAYAR,Budi Santoso,A3,150000,Juli 2026"
        │
        ▼
[HP kamu — MacroDroid detect notifikasi WA berisi "BAYAR,"]
        │
        ▼
HTTP POST → Google Apps Script Web App
        │
        ▼
Apps Script: parse + validasi + append row ke Sheet
        │  balas preview + broadcast text
        ▼
Notifikasi HP: [ Kirim ke Group ]  [ Batal ]
        │
        └─ tap Kirim → WA share sheet dengan pesan siap → pilih group → Send
```

## Tech Stack

| Komponen | Peran | Biaya |
|---|---|---|
| [MacroDroid](https://play.google.com/store/apps/details?id=com.arlosoft.macrodroid) | Trigger dari notifikasi WA + HTTP call | Gratis (versi free cukup) |
| [Google Apps Script](https://script.google.com/) | Parsing + validasi + tulis ke Sheet | Gratis |
| [Google Sheet](https://sheets.google.com/) | Buku iuran | Gratis |
| WhatsApp | Sumber pesan + channel broadcast | — |

## Format Pesan

Warga wajib pakai format ini:

```
BAYAR,<Nama Lengkap>,<Blok>,<Nominal>,<Bulan Tahun>
```

Contoh:
```
BAYAR,Budi Santoso,A3,150000,Juli 2026
```

Aturan:
- Delimiter **koma** (`,`), tidak pakai spasi setelah koma (opsional, parser trim)
- **Nominal** tanpa titik/koma: tulis `150000`, bukan `Rp150.000`
- **Hindari koma di dalam nama** (mis. "Budi, S.T.") — parser sudah handle dengan fallback, tapi lebih aman tanpa koma

Lihat [`docs/03-pengumuman-warga.md`](docs/03-pengumuman-warga.md) untuk template pengumuman ke group.

## Quickstart

Total waktu setup: **~30 menit**.

1. **Baca konteks + trade-off** → [`docs/00-plan.md`](docs/00-plan.md)
2. **Deploy Apps Script Web App** → [`docs/01-deploy-apps-script.md`](docs/01-deploy-apps-script.md) (~10 menit)
   - Bikin Google Sheet dengan header yang benar
   - Paste [`apps-script/Code.gs`](apps-script/Code.gs) ke editor
   - Set shared secret token
   - Deploy dan test dengan `curl`
3. **Setup MacroDroid** → [`docs/02-macrodroid-setup.md`](docs/02-macrodroid-setup.md) (~15-20 menit)
   - Install MacroDroid dari Play Store
   - Bikin 2 macro: `Catat Iuran WA` dan `Broadcast Iuran`
4. **Test end-to-end** → kirim `BAYAR,Test,Z9,50000,Test 2026` dari nomor lain
5. **Sosialisasi ke warga** → kirim isi [`docs/03-pengumuman-warga.md`](docs/03-pengumuman-warga.md) ke group

## Struktur Repo

```
.
├── README.md                    ← kamu di sini
├── LICENSE                      ← MIT
├── apps-script/
│   └── Code.gs                  ← source Apps Script, paste ke editor
└── docs/
    ├── 00-plan.md               ← konteks, trade-off, alternatif
    ├── 01-deploy-apps-script.md ← setup Sheet + deploy Web App
    ├── 02-macrodroid-setup.md   ← config 2 macro
    └── 03-pengumuman-warga.md   ← template sosialisasi ke group
```

## Troubleshooting Umum

| Gejala | Kemungkinan Fix |
|---|---|
| MacroDroid tidak trigger saat WA masuk | Cek **Notification Access** untuk MacroDroid di Settings Android |
| Apps Script return HTML alih-alih JSON | Aktifkan **Follow Redirects** di HTTP Request MacroDroid |
| Response `Auth gagal` | Token di MacroDroid tidak sama dengan di Script Properties |
| Sheet tidak nambah row walau response `ok:true` | Nama tab Sheet bukan persis `Iuran` — lihat konstanta `SHEET_NAME` di `Code.gs` |
| Notif action button "Kirim ke Group" hilang | Beberapa launcher suppress action buttons; expand notif panel |
| MacroDroid berhenti setelah HP idle | Matikan battery optimization untuk MacroDroid |

## Batasan yang Sadar Diambil

- **Broadcast ke group butuh 1 tap manual** — WhatsApp Android tidak expose API buat auto-send ke group tanpa Accessibility Service yang fragile. Semi-auto justru fitur, bukan bug — mencegah salah broadcast.
- **Format pesan kaku** — warga harus disiplin. Trade-off untuk parsing tanpa AI/NLP.
- **Nomor kamu = single point of failure** — kalau HP mati, otomasi berhenti. Untuk RT/RW skala kecil ini acceptable; untuk skala besar butuh Meta Cloud API.

## Alternatif

Kalau constraint kamu berubah, cek [`docs/00-plan.md`](docs/00-plan.md) section "Alternatif" — Tasker, n8n, Baileys, WhatsApp Business Cloud API dibahas dengan trade-off masing-masing.

## Kontribusi

Ini repo template — fork dan sesuaikan untuk komunitas kamu. PR untuk improvement (mis. dukung format alternatif, integrasi dengan e-wallet notifikasi, Telegram bot equivalent) welcome.

## Lisensi

[MIT](LICENSE)
