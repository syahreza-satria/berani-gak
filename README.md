<div align="center">

<img src="public/logo.webp" alt="Logo Berani Gak?" width="240">

# Berani Gak?

**Game seru buat makrab, nongkrong, dan acara kumpul bareng.**<br>
Satu HP, satu lingkaran teman, tanpa internet.

### [▶ Mainkan sekarang](https://berani-gak.vercel.app)

Gratis · Tanpa daftar · Tanpa iklan · Bisa offline

<br>

<img src="docs/screenshots/beranda.png" alt="Halaman utama" width="200">
<img src="docs/screenshots/menu-tod.png" alt="Menu Truth or Dare" width="200">
<img src="docs/screenshots/kartu.png" alt="Kartu Dare yang terbuka" width="200">
<img src="docs/screenshots/undercover.png" alt="Pemilihan peran di Undercover" width="200">

</div>

---

## Ada game apa saja?

### 🃏 Truth or Dare

Jujur atau berani? Pilih salah satu, gak boleh kabur.

1. Masukkan nama pemain, lalu pilih tingkat kesulitan dan kategori kartu.
2. Acak pemain. Yang terpilih menentukan **Truth** atau **Dare**.
3. Buka kartunya, lalu jawab atau lakukan. Boleh **Skip** atau **Ganti kartu**.
4. Truth paling banyak **2 kali berturut-turut**. Setelah itu wajib Dare.

Isinya **216 kartu** dalam **9 kategori**: Persahabatan, Cinta & Gebetan, Lucu, Pribadi, Memalukan, Acak,
Tantangan, Kreativitas, dan Dewasa (18+). Kategori Dewasa tidak pernah aktif sendiri, harus dipilih dulu.

### 🕵️ Undercover

Satu orang beda kata. Temukan sebelum terlambat! Untuk **3–20 pemain**.

| <img src="public/roles/civilian.webp" alt="Civilian" width="150"> | <img src="public/roles/undercover.webp" alt="Undercover" width="150"> | <img src="public/roles/mr-white.webp" alt="Mr. White" width="150"> |
| :---: | :---: | :---: |
| **Civilian**<br>Dapat kata yang sama | **Undercover**<br>Dapat kata yang mirip | **Mr. White**<br>Tidak dapat kata |

1. Oper HP. Tiap pemain melihat katanya sendiri, lalu menyembunyikannya.
2. Bergiliran memberi satu petunjuk, diskusi, lalu voting siapa yang dikeluarkan.
3. **Civilian menang** kalau semua Undercover dan Mr. White keluar.
4. **Undercover menang** kalau Civilian tinggal satu.
5. **Mr. White menang sendirian** kalau bisa menebak kata Civilian saat dikeluarkan.

### 🤳 Guess It

Katanya ada di jidatmu. Bisa tebak? Untuk **2–6 tim**.

1. Pilih kategori: Hewan, Makanan, Benda, Profesi, Aktivitas, Tempat, atau Artis & Influencer (**300+ kata**).
2. Penebak menempelkan HP di dahi, lalu **bertanya** untuk mencari tahu katanya.
3. Teman satu tim hanya boleh menjawab **Iya**, **Tidak**, atau **Hampir**.
4. Tebakan benar: **tundukkan** HP. Mau lewati: **dongakkan** HP, atau ketuk tombol di layar.
5. Waktunya 30, 60, atau 90 detik. Skor tertinggi menang.

## Kenapa asyik dipakai?

| | |
| --- | --- |
| 📴 **Bisa offline** | Cocok buat di villa atau gunung yang susah sinyal. |
| 📱 **Bisa dipasang** | Muncul di layar utama HP seperti aplikasi biasa. |
| 🎲 **Acak yang adil** | Orang yang sama tidak terpilih dua kali berturut-turut. |
| 🔊 **Ada musik dan efek suara** | Bisa dimatikan kapan saja. |
| ✍️ **Kartu bisa ditambah** | Buat kartu dan kategori versi geng kalian sendiri. |
| 🕘 **Ada riwayat** | Lihat lagi siapa yang paling sering kena. |
| 💾 **Bisa dicadangkan** | Ekspor dan impor data lewat menu Pengaturan. |
| 🔒 **Data tetap di HP** | Nama pemain dan isi permainan tidak dikirim ke server mana pun. |

## Siapkan sebelum berangkat

Lakukan ini **selagi masih ada sinyal**:

1. Buka [berani-gak.vercel.app](https://berani-gak.vercel.app) di HP yang akan dipakai.
2. Pasang lewat menu browser: **Install app** atau **Tambahkan ke Layar Utama**.
3. Buka aplikasinya dan tunggu sampai muncul tulisan **Siap Offline**.
4. Coba nyalakan mode pesawat, tutup aplikasinya, lalu buka lagi.

> **Catatan**
> - Di iPhone, data aplikasi terpasang terpisah dari Safari. Tambahkan kartu buatanmu **setelah** dipasang.
> - Data bisa hilang kalau data browser dihapus atau memori penuh. Kalau kartumu penting, ekspor cadangannya.
> - Kalau ada versi baru, aplikasi memberi tahu. Ketuk **Perbarui**, datamu tetap aman.

---

## Untuk developer

Dibuat dengan **Next.js 16** (static export), **React 19**, **TypeScript**, **Tailwind CSS 4**, **Zustand**,
**Dexie** (IndexedDB), dan **Serwist**. Tidak ada backend dan tidak ada akun.

### Menjalankan di komputer

Butuh Node.js 22 atau lebih baru.

```bash
git clone https://github.com/syahreza-satria/berani-gak.git
cd berani-gak
npm install
npm run dev        # http://localhost:3000
```

Mode offline **tidak aktif** di `npm run dev`. Untuk mencobanya, pakai hasil build:

```bash
npm run build      # situs statis di out/, sekaligus service worker
npm start          # menyajikan out/ di http://localhost:3000
```

Jangan hanya menjalankan `next build`, karena service worker dibuat oleh
[scripts/build-sw.mjs](scripts/build-sw.mjs).

### Pengecekan

```bash
npm run typecheck
npm run lint
npm test                               # unit dan integrasi (Vitest)
npx playwright install chromium        # cukup sekali
npm run build && npm run test:e2e      # tes browser, termasuk offline dan update
```

Di Windows, kalau Vitest gagal dengan `Cannot read properties of undefined (reading 'config')`, kemungkinan
huruf drive di terminal kecil (`c:\…`). Masuk lagi ke folder proyek memakai `C:\…`.

### Struktur folder

```text
src/
  app/             Halaman (Next.js App Router, semuanya statis)
  components/      Tampilan: ui, game, players, penyusup (Undercover), tebak-jidat, shared
  modules/         Logika per fitur
    game/engine/   Fungsi murni: acak pemain, pilih kartu, urutan giliran
  infrastructure/  Database Dexie, migrasi, repository, service worker, audio
  data/            Kategori, kartu, dan pasangan kata bawaan
```

IndexedDB adalah sumber data utama, sehingga giliran yang sedang berjalan tidak hilang saat halaman dimuat ulang.

### Mengubah data

- **Bentuk database:** tambahkan versi baru di
  [migrations](src/infrastructure/database/migrations/index.ts). Jangan ubah versi yang sudah dirilis.
- **Kartu bawaan:** tambahkan **di akhir** daftar pada [src/data](src/data), lalu naikkan `SEED_VERSION` di
  [seed.ts](src/infrastructure/database/seed.ts). ID kartu ditentukan dari urutannya.
- **Kata Undercover:** tambahkan di akhir [words.ts](src/data/penyusup/words.ts).
- **Kata Guess It:** tambahkan di [words.ts](src/data/tebak-jidat/words.ts).
- **Logo dan ikon:** ganti [assets/logo.jpeg](assets/logo.jpeg) (kartu di atas, tulisan di bawah), lalu jalankan
  `node scripts/generate-icons.mjs`.

### Deploy

Bisa di hosting statis mana pun yang memakai **HTTPS** (wajib untuk offline dan pemasangan), dan aplikasinya
harus berada di root domain.

- **Vercel:** impor repositori. Pengaturannya sudah ada di [vercel.json](vercel.json).
- **Cloudflare Pages:** build command `npm run build`, output directory `out`. File
  [public/_headers](public/_headers) mencegah `sw.js` di-cache.

Di Vercel, **Speed Insights** bisa diaktifkan dari dashboard lalu deploy ulang. Yang dikirim hanya data
kecepatan halaman saat online, tanpa data permainan.
