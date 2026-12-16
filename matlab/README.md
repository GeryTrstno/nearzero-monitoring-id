# MATLAB dan Simulink untuk NearZero

Folder ini berisi model asli dan dua skrip untuk menghubungkan MATLAB ke situs NearZero yang berjalan di Vercel.

| Berkas | Isi |
|---|---|
| `nearzero_alarm.slx` | Model asli (R2025a). Chart Stateflow `Alarm_Logic` dengan state SIAGA, LEVEL1, LEVEL2, LEVEL3; blok Constant `Level`, pulsa `Kedip` 1 Hz, blok `AND`, Display, dan Scope. |
| `baca_level_api.m` | Fungsi: login ke `/api/login`, lalu baca `/api/level`. Mengembalikan level 0–3. |
| `pantau_level_live.m` | Menjalankan model dan mengisi blok `Level` dari situs setiap 1 detik. |

## Kenapa MATLAB tidak dijalankan di Vercel

Vercel hanya menjalankan Node.js, Python, Go, dan sejenisnya. MATLAB dan Simulink butuh lisensi serta runtime MathWorks. Karena itu:

1. Chart `Alarm_Logic` diporting satu banding satu ke `js/alarm.js` (langkah 0,1 detik, satu transisi per langkah, urutan transisi sama). Ruang kontrol, halaman Simulink, dan `/api/level` memakai kode ini. Sembilan skenario uji (`npm test` dan halaman Simulink) membuktikan keluarannya sama dengan tabel keluaran di laporan.
2. Model asli tetap dipakai di laptop. Versi lama membaca file log lokal; sekarang MATLAB membaca level dari `/api/level`, jadi kamera bisa di HP dan Simulink di laptop yang berbeda.

## Cara pakai

Letakkan ketiga berkas di satu folder, buka MATLAB di folder itu, lalu:

```matlab
% sekali baca
level = baca_level_api("https://nama-proyek.vercel.app")

% lengkap, dengan info dari server
[level, info] = baca_level_api("https://nama-proyek.vercel.app", 5, "Demo", "Testing1");
info.alarm      % speaker, strobo_on, buzzer_on, status menurut port JavaScript

% jalankan model dengan level langsung dari situs
pantau_level_live("https://nama-proyek.vercel.app")
```

Ganti `https://nama-proyek.vercel.app` dengan alamat deploy. Bila `DEMO_USER` / `DEMO_PASS` diubah di Vercel, berikan nama dan sandi baru ke `baca_level_api`.

Uji cepat tanpa kamera: buka Ruang kontrol di situs, tekan **Tambah pelat** lalu **Mulai sirine** (aktifkan **Mode cepat** agar tidak menunggu lama). Setelah pelanggaran tercatat, `baca_level_api` mengembalikan levelnya selama 5 detik, lalu kembali 0.

## Catatan

- `/api/level` mengembalikan level tertinggi dari pelanggaran yang tercatat dalam `window` detik terakhir (bawaan 5, maksimum 300). Aturannya sama dengan pembacaan log di versi lama.
- `pantau_level_live` menyalakan Simulation Pacing (1 detik simulasi = 1 detik nyata) dan mengembalikan nilai blok `Level` serta pengaturan pacing saat berhenti.
- Skrip ini ditulis untuk R2019b atau lebih baru, tetapi **belum dijalankan di MATLAB** karena lingkungan pengerjaan tidak punya lisensi MATLAB. Logika chart sudah diuji lewat port JavaScript; uji sambungan HTTP-nya dengan `baca_level_api` sekali sebelum demo.
