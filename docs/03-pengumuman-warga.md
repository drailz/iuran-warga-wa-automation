# Template Pengumuman ke Warga

Kirim ini sekali ke group WA warga sebelum otomasi go-live. Sesuaikan nama panggilan, angka iuran, dll.

---

**Pengumuman Format Konfirmasi Pembayaran Iuran**

Halo Bapak/Ibu warga 🙏

Mulai *[TANGGAL_GO_LIVE, mis. 1 Agustus 2026]*, konfirmasi pembayaran iuran warga cukup dengan chat WA ke saya *[NAMA KAMU]* di nomor *[NOMOR WA KAMU]* menggunakan format berikut:

```
BAYAR,<Nama Lengkap>,<Blok>,<Nominal tanpa titik>,<Bulan Tahun>
```

Contoh:
```
BAYAR,Budi Santoso,A3,150000,Juli 2026
```

**Aturan penting**:
- Pakai *koma* sebagai pemisah, jangan spasi setelah koma (biar rapi)
- Nominal tanpa titik/koma (tulis `150000`, bukan `Rp150.000`)
- Jangan pakai koma di dalam nama (mis. hindari "Budi, S.T.")
- Bulan tulis lengkap dengan tahun: `Juli 2026`, `Agustus 2026`, dst

**Kenapa formatnya kaku?** Karena pesan konfirmasi kamu akan otomatis:
1. Dicatat di buku iuran (Google Sheet) — tidak ada lagi kelupaan mencatat
2. Diteruskan ke group warga sebagai bukti — transparan, semua warga tahu siapa yang sudah bayar

Kalau format tidak sesuai, sistem tidak akan mencatat dan saya akan kontak balik untuk konfirmasi manual.

Terima kasih atas kerjasamanya 🙏

---

## Tips ke Warga (opsional, kalau perlu edukasi lebih)

- Bisa disimpan sebagai **template pesan cepat** di WhatsApp Business (fitur "Quick Reply") untuk yang sering bayar
- Kalau salah ketik, kirim ulang pesan yang benar — nanti saya hapus yang salah dari catatan
- Format ini hanya untuk **konfirmasi setelah transfer**. Bukti transfer (screenshot) tetap boleh dikirim terpisah kalau mau.
