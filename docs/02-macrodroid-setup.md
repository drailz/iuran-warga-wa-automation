# MacroDroid Setup — Iuran Warga

Prereq: sudah selesai [`01-deploy-apps-script.md`](01-deploy-apps-script.md) dan punya:
- **WEB_APP_URL** (dari step 4)
- **SHARED_TOKEN** (string yang kamu set di step 3)

Install **MacroDroid** dari Play Store (gratis, versi free cukup — kita butuh 2 macros dari kuota 5).

## Setup Awal (sekali)

1. Buka MacroDroid → izinkan **Notification Access** dan **Draw over other apps** saat diminta
2. Izinkan **Autostart** kalau HP kamu Xiaomi/Oppo/Vivo (biar macro tetap jalan setelah reboot)
3. Home → **Add Macro**

---

## Macro A — Catat Iuran

**Nama**: `Catat Iuran WA`

### Trigger
- Kategori **Device Events** → **Notification** → **Notification Received**
- **Applications**: pilih **WhatsApp**
- **Text Content**: **Contains** `BAYAR,`
- Simpan trigger.

### Actions (urut, jangan ditukar)

**Action 1 — Simpan text notifikasi ke variabel lokal**
- **Connectivity → HTTP Request**  — *(tunggu, kita butuh HTTP Request langsung, tapi butuh access ke text notification dulu)*
- Cara akses text notifikasi: MacroDroid menyediakan magic text `[notification_text]`. Gunakan langsung di body HTTP di bawah.

**Action 1 — HTTP Request POST ke Apps Script**
- **Connectivity → HTTP Request**
- **URL**: paste **WEB_APP_URL** kamu
- **Method**: `POST`
- **Content Type**: `application/json`
- **Body**:
  ```json
  {"token":"<PASTE_SHARED_TOKEN>","raw":"[notification_text]"}
  ```
  Ganti `<PASTE_SHARED_TOKEN>` dengan nilai token asli. Biarkan `[notification_text]` apa adanya — MacroDroid akan substitute otomatis.
- **Response** section:
  - Centang **Store response in variable**
  - Buat variable local baru: `response` (String)
- **Follow redirects**: **ON** (penting untuk Apps Script!)
- Simpan.

**Action 2 — Parse JSON response**
- **Variables → Set Variable**
- Buat variable local `ok` (Boolean) → value: `{lv=response.ok}` menggunakan MacroDroid **JSON Extract** magic text
  - Atau: gunakan action **"Advanced → JSON Extract"** kalau versi MacroDroid kamu sudah ada
- Buat variable local `preview` (String) → value: JSON extract path `preview`
- Buat variable local `broadcast` (String) → value: JSON extract path `broadcast`

> Kalau MacroDroid versi kamu tidak punya action JSON Extract, alternatif: pakai action **"Text Manipulation → Regex Extract"** dengan pattern seperti `"preview":"([^"]+)"` untuk field `preview`. Kurang ideal tapi jalan.

**Action 3 — IF branching berdasarkan `ok`**
- **Logic → If Confirmed Then**
- Condition: variable `ok` == `true`

**Inside IF (ok = true):**

  **Action 3a — Notifikasi konfirmasi dengan action button**
  - **Notification → Display Notification (with actions)**
    - Title: `Iuran Tercatat`
    - Text: `{lv=preview}`
    - Priority: High (biar bunyi)
    - Add Action Button:
      - Label: `Kirim ke Group`
      - Action: **Trigger Macro** → pilih `Broadcast Iuran` (belum dibuat, akan kita bikin di Macro B — untuk sekarang skip dulu, balik ke sini nanti)
    - Add Action Button:
      - Label: `Batal`
      - Action: **Cancel Notification** (no-op)

**Inside ELSE (ok = false):**

  **Action 3b — Notifikasi warning**
  - **Notification → Display Notification**
    - Title: `⚠️ Iuran Gagal Dicatat`
    - Text: `{lv=preview}`
    - Priority: High
  - (data tidak masuk Sheet — kamu handle manual)

- Tutup IF.

**Action 4 — Simpan `broadcast` ke variabel GLOBAL**
- **Variables → Set Variable → Global**
- Buat global `iuran_broadcast_message` (String) → value: `{lv=broadcast}`
- Ini agar Macro B bisa akses pesan broadcast yang sudah di-format Apps Script.

Simpan macro. Aktifkan dengan toggle di kanan atas.

---

## Macro B — Broadcast ke Group

**Nama**: `Broadcast Iuran`

### Trigger
- **Applications → Trigger from Another Macro** (empty trigger — dipanggil dari Macro A)

### Actions

**Action 1 — Kirim intent ke WhatsApp dengan text pre-filled**
- **Applications → Open Application → WhatsApp**  ❌ ini bukan yang kita mau
- **Ganti dengan**: **Connectivity → Open Website / URL** — pakai deep link:
  - URL: `https://api.whatsapp.com/send?text={lv=iuran_broadcast_message_encoded}`

  Tapi ini masih perlu URL-encode. Alternatif lebih rapi:

- **Ganti dengan**: **Applications → Send Intent**
  - **Action**: `android.intent.action.SEND`
  - **Package**: `com.whatsapp`
  - **Type**: `text/plain`
  - **Extras**:
    - Key: `android.intent.extra.TEXT`
    - Value (String): `{lv=iuran_broadcast_message}` — pakai global var dari Macro A
- Simpan action.

Ini akan membuka WhatsApp **share sheet**. Kamu tinggal:
1. Pilih group warga
2. Tap ➜ (Send)

Jadi 2 tap manual, tapi kamu bisa preview di layar sebelum kirim → aman dari salah broadcast.

### Lebih Cepat? (opsional)

Kalau mau lebih smooth — buka langsung ke group WA warga:
- Cari **link group WA warga** (Group settings → Invite via link → copy) atau **chat ID** (susah didapat tanpa API).
- Alternatif praktis: pakai `https://wa.me/<nomor_admin>?text=<encoded>` untuk chat 1:1, tapi ini bukan group.
- Kesimpulan: untuk group WA, share sheet adalah cara paling reliable via intent. 2 tap tetap OK.

---

## Balik ke Macro A: Wire Up Tombol "Kirim ke Group"

Sekarang Macro B sudah ada:
1. Buka Macro A → edit action `Display Notification`
2. Action Button "Kirim ke Group" → **Trigger Macro** → pilih **Broadcast Iuran**
3. Simpan.

---

## Test End-to-End

1. Dari HP orang lain, kirim ke nomor kamu: `BAYAR,Test User,Z9,50000,Test 2026`
2. Notifikasi WA masuk → dalam 2-5 detik seharusnya muncul notifikasi MacroDroid "Iuran Tercatat"
3. Cek Sheet Google → ada row baru
4. Tap **Kirim ke Group** di notifikasi MacroDroid → WhatsApp share sheet terbuka dengan pesan pre-filled
5. Pilih **chat test** (jangan group warga asli!) → verify pesan sudah benar → Send
6. Ulangi dengan format salah `BAYAR,cuma dua` → cek notifikasi warning muncul, Sheet tidak nambah row

## Troubleshooting

- **Notifikasi WA tidak trigger MacroDroid** → cek Notification Access untuk MacroDroid di Settings Android. Kadang system revoke setelah update OS.
- **HTTP Request return "Follow redirects" error** → pastikan option Follow Redirects **ON**.
- **JSON Extract gagal parse** → cek versi MacroDroid, fallback ke Regex Extract.
- **Notification action button hilang** → beberapa launcher Android suppress action buttons di notif; buka notif panel penuh untuk lihat.
- **MacroDroid berhenti setelah HP idle** → matikan battery optimization untuk MacroDroid di Settings → Battery.
