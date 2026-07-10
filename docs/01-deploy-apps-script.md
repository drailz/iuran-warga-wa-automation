# Deploy Apps Script Web App

Total waktu: ~10 menit. Semua gratis, tanpa server.

## 1. Buat Google Sheet

1. Buka https://sheets.google.com → **Blank**
2. Rename jadi `Iuran Warga 2026`
3. Rename tab pertama (klik kanan sheet name di bawah) jadi persis `Iuran`
4. Isi baris 1 sebagai header:

   | A | B | C | D | E | F |
   |---|---|---|---|---|---|
   | Tanggal | Nama | Blok | Nominal | Bulan | Raw Message |

5. **Format kolom D (Nominal)** → Format → Number → Currency (Rp)
6. **Format kolom A (Tanggal)** → Format → Number → Date time

## 2. Bikin Apps Script

1. Dari Sheet di atas: menu **Extensions → Apps Script**
2. Akan muncul editor baru dengan file `Code.gs` default
3. Hapus semua isinya, replace dengan isi file `Code.gs` di folder ini
4. Klik icon disk (Save) atau `Cmd+S`
5. Rename project (kiri atas) jadi `Iuran Warga Bot`

## 3. Set Shared Secret Token

1. Generate random string minimal 20 karakter. Contoh cara:
   - Terminal: `openssl rand -hex 24`
   - Atau: `head -c 32 /dev/urandom | base64`
2. Buka `Code.gs` → cari fungsi `setupToken()`
3. Ganti `[REDACTED_TOKEN_GANTI_MIN_20_KARAKTER_RANDOM]` dengan string dari step 1
4. Di dropdown fungsi (atas editor), pilih `setupToken`
5. Klik **Run**. Pertama kali akan minta izin — approve semua.
6. Cek **Execution log** — harus muncul "Token disimpan..."
7. **Penting**: setelah sukses, ganti balik nilai `NEW_TOKEN` di kode jadi placeholder supaya token tidak tersimpan di source code. Token sudah aman di Script Properties.
8. Simpan token itu di password manager kamu — nanti dipakai di MacroDroid.

## 4. Deploy sebagai Web App

1. Klik **Deploy → New deployment**
2. Icon gear → pilih tipe **Web app**
3. Isi:
   - **Description**: `v1 iuran warga`
   - **Execute as**: **Me (<email kamu>)**
   - **Who has access**: **Anyone**
4. Klik **Deploy**
5. Approve permission (kalau minta lagi)
6. **Copy Web app URL** — bentuknya `https://script.google.com/macros/s/AKfycb.../exec`. Simpan.

> Kenapa "Anyone"? Karena MacroDroid di HP kamu tidak login ke Google. Keamanan handled oleh shared secret token di body request. URL sendiri sudah panjang & random, tidak akan ke-guess.

## 5. Uji Endpoint dengan curl

Ganti `<URL>` dan `<TOKEN>` sesuai punya kamu. Jalankan dari terminal:

```bash
curl -L -X POST '<URL>' \
  -H 'Content-Type: application/json' \
  -d '{"token":"<TOKEN>","raw":"BAYAR,Budi Santoso,A3,150000,Juli 2026"}'
```

Harusnya balas JSON `{"ok":true,"preview":"Budi Santoso (Blok A3) bayar iuran Juli 2026 — Rp150.000", ...}` dan Sheet dapat 1 row baru.

> `-L` penting: Apps Script Web App redirect ke `script.googleusercontent.com`. Tanpa `-L`, curl berhenti di 302.

Test format salah:

```bash
curl -L -X POST '<URL>' \
  -H 'Content-Type: application/json' \
  -d '{"token":"<TOKEN>","raw":"BAYAR,cuma dua"}'
```

Harusnya balas `{"ok":false,"preview":"Format salah: Field kurang..."}` dan **tidak** menambah row di Sheet.

Test auth gagal:

```bash
curl -L -X POST '<URL>' \
  -H 'Content-Type: application/json' \
  -d '{"token":"WRONG","raw":"BAYAR,X,A1,10000,Jan 2026"}'
```

Harusnya balas `{"ok":false,"preview":"Auth gagal — cek token"}`.

## 6. Update Deployment (kalau nanti edit Code.gs)

Setiap kali edit `Code.gs`, kamu harus **redeploy** supaya perubahan aktif:
1. **Deploy → Manage deployments**
2. Pilih deployment yang ada → klik pencil icon
3. Version → **New version**
4. Klik **Deploy**
5. URL tidak berubah, jadi tidak perlu update MacroDroid.

Selanjutnya: lanjut ke [`02-macrodroid-setup.md`](02-macrodroid-setup.md).
