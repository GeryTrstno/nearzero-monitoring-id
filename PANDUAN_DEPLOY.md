# Panduan deploy NearZero ke Vercel

Situs ini tidak butuh langkah build. Vercel menyajikan file statis dari root dan menjalankan `api/*.js` sebagai fungsi Node.js 24. Database memakai Neon Postgres (paket gratis cukup).

Ada dua jalan. **Jalan A (GitHub)** dianjurkan: setiap `git push` otomatis ter-deploy. **Jalan B (zip + Vercel CLI)** untuk deploy tanpa GitHub.

---

## Jalan A: dari repo GitHub

Kode sudah ada di repo privat `GeryTrstno/nearzero-monitoring`.

1. Buka <https://vercel.com/new> dan masuk dengan akun GitHub.
2. Di **Import Git Repository**, pilih `nearzero-monitoring`, lalu **Import**.
   Bila repo tidak muncul, klik **Adjust GitHub App Permissions** dan beri akses ke repo itu.
3. Di layar konfigurasi:
   - **Framework Preset**: `Other`
   - **Root Directory**: biarkan `./`
   - **Build and Output Settings**: biarkan kosong (tidak ada build)
   - **Environment Variables**: tambahkan
     - `NEARZERO_KEY` = teks acak panjang, minimal 32 karakter (contoh membuatnya: `openssl rand -hex 32`, atau ketik acak). Kunci ini menandatangani token login; jangan dibagikan.
     - opsional `DEMO_USER` dan `DEMO_PASS` untuk mengganti akun `Demo` / `Testing1`.
4. Klik **Deploy**. Situs sudah tampil, tetapi log belum bisa disimpan sampai database tersambung.
5. Sambungkan database:
   - Di proyek Vercel, buka tab **Storage**, pilih **Create Database**, lalu **Neon** (atau pasang dari <https://vercel.com/marketplace/neon>).
   - Ikuti langkah instal: pilih region terdekat (Singapura), paket gratis, lalu **Create**.
   - Di **Connect a Project**, pilih proyek NearZero untuk semua environment. Vercel menambahkan `DATABASE_URL` sendiri.
   - Variabel baru hanya berlaku untuk deploy berikutnya: buka **Deployments**, menu titik tiga pada deploy teratas, **Redeploy**.
   Tabel `events` dan `bookings` dibuat otomatis pada panggilan API pertama.
6. Periksa: buka `https://<nama-proyek>.vercel.app/api/health`. Hasil yang benar:
   ```json
   { "ok": true, "env": { "NEARZERO_KEY": true, "DATABASE_URL": true }, "database": "tersambung (0 catatan)", "alarm_logic": "9/9 uji Stateflow lulus" }
   ```
   Bila `ok` false, pesan di situ menyebut variabel mana yang kurang.

Setelah ini, setiap perubahan yang di-push ke branch `main` langsung ter-deploy.

---

## Jalan B: dari zip dengan Vercel CLI

Butuh Node.js 22 atau lebih baru.

```bash
unzip nearzero-monitoring-v2.zip && cd nearzero-monitoring
npx vercel@latest login
npx vercel@latest                # jawab: buat proyek baru, root ./, tanpa build
npx vercel@latest env add NEARZERO_KEY        # tempel teks acak panjang, pilih Production dan Preview
npx vercel@latest install neon   # buat database Neon dan sambungkan ke proyek (DATABASE_URL otomatis)
npx vercel@latest --prod         # deploy produksi
```

Lalu periksa `/api/health` seperti langkah 6 di atas. Proyek ini sekarang ada di GitHub `nearzero-monitoring-id`; setiap push ke cabang `main` otomatis di-deploy ulang oleh Vercel.

---

## Memakai di laptop dan HP

- Alamat Vercel selalu HTTPS, jadi kamera boleh dipakai di laptop maupun HP. Di HP, ruang kontrol memakai kamera belakang; tombol **Ganti kamera** muncul setelah kamera terbuka.
- Di HP, menu ada di bawah logo dan bisa digeser ke samping. Situs bisa dipasang ke layar utama lewat menu browser **Add to Home Screen**.
- Halaman **Demo** (game motor 3D dan model 3D alat) dan **Simulink** bisa dibuka tanpa login. Di HP, game dikendalikan dengan tombol panah di layar.
- Pertama kali membuka kamera, model deteksi (10,7 MB) dan mesin ONNX (14,8 MB) diunduh sekali lalu disimpan cache browser. Di jaringan seluler, buka sekali lewat Wi-Fi sebelum demo.
- Uji cepat tanpa kamera: **Ruang Kontrol → Mode cepat → Tambah plat simulasi → Mulai sirine**. Pelanggaran tercatat sekitar 5 detik kemudian dan muncul di Log & Bukti, Dashboard, dan halaman Simulink (sumber "Log server").

## Menyambungkan MATLAB

Lihat `matlab/README.md`. Singkatnya, di MATLAB:

```matlab
level = baca_level_api("https://<nama-proyek>.vercel.app")
pantau_level_live("https://<nama-proyek>.vercel.app")   % jalankan nearzero_alarm.slx dengan level dari situs
```

## Catatan penting

- **Akun demo publik.** Siapa pun yang tahu `Demo` / `Testing1` bisa masuk dan mengosongkan log. Ganti `DEMO_PASS` di Vercel sebelum dipakai di luar kelas.
- **Header keamanan.** `vercel.json` memasang COOP/COEP agar ONNX bisa memakai beberapa thread. Akibatnya gambar, skrip, atau font dari domain lain tidak akan dimuat. Simpan semua aset di repo ini (seperti `vendor/` dan `fonts/`).
- **Foto bukti** disimpan sebagai JPEG 240 × 180 di Postgres (sekitar 5 KB per kejadian), cukup untuk paket gratis Neon dalam skala demo.
- File yang tidak ikut deploy diatur di `.vercelignore` (skrip lokal, uji, `node_modules`, `.env*`).
