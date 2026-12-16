# NearZero

Prototipe tugas besar (Sistem Pengendalian Keselamatan Cerdas, ITS): peringatan suara bertingkat dan perekaman bukti untuk kendaraan yang masih diam di zona rel setelah sirine perlintasan berbunyi. **Hanya memberi peringatan dan merekam.** Tidak mengendalikan palang, sirine, atau sinyal kereta.

Deploy: lihat [PANDUAN_DEPLOY.md](PANDUAN_DEPLOY.md). Akun percobaan: `Demo` / `Testing1`.

Tanpa login, pengunjung bisa membuka **Demo** (game motor 3D di perlintasan + model 3D alat) dan **Simulink**. Ruang Kontrol, Dashboard, Log, dan Tentang Kami butuh login.

## Alur data

```
kamera / video / simulasi
   │  getUserMedia, letterbox 640×480 → 640×640
   ▼
deteksi pelat  ── models/my_model.onnx (YOLO11n, 1 kelas "Plat") lewat onnxruntime-web, di browser
   │
   ▼
zona rel + waktu diam  ── js/engine.js: jeda 10 s setelah sirine, diam ≥ 3 s di zona = pelanggaran
   │  level waktu: L1 10–15 s, L2 15–25 s, L3 > 25 s (mode cepat 3 / 6 / 10 s)
   ▼
logika alarm  ── js/alarm.js: port chart Stateflow Alarm_Logic dari matlab/nearzero_alarm.slx
   │  langkah 0,1 s → speaker (suara), strobo AND Kedip 1 Hz (layar berkedip), buzzer
   ▼
baca pelat  ── js/plate.js + tesseract.js: luruskan pelat miring, buang bingkai, OCR satu baris
   │
   ▼
/api/log  ── Neon Postgres: waktu, level, pelat, foto 240×180
   │
   ▼
/api/level  ── level tertinggi 5 s terakhir → MATLAB (matlab/baca_level_api.m) dan halaman Simulink
```

Semua deteksi dan OCR berjalan di browser pengguna; server hanya menyimpan dan membaca log.

## Isi folder

| Path | Isi |
|---|---|
| `index.html`, `css/style.css` | Kerangka halaman dan desain coklat-oranye (Poppins, tema terang dan gelap) |
| `js/i18n.js` | Semua teks, Indonesia dan Inggris |
| `js/core.js` | Router, login, penyimpanan log (server atau lokal), utilitas |
| `js/engine.js` | Kamera, video, simulasi, deteksi, pelacakan, keluaran alarm |
| `js/alarm.js` | Chart Stateflow `Alarm_Logic` + 9 skenario uji |
| `js/plate.js` | Persiapan citra pelat untuk OCR dan perapian format pelat |
| `js/views.js`, `js/app.js` | Halaman: Beranda, Masuk, Dashboard, Tentang Kami, Demo, Ruang Kontrol, Log & Bukti, Simulink |
| `js/game3d.js` | Game motor 3D + panel integrasi MATLAB di halaman Demo (bisa tanpa login; pelanggaran disimpan di browser, atau ke server bila sudah login) |
| `js/model3d.js` | Model 3D unit NearZero di halaman Demo |
| `api/` | Fungsi Vercel: `login`, `log`, `level`, `booking`, `health` (file berawalan `_` bukan rute) |
| `matlab/` | Model `.slx` asli dan skrip MATLAB untuk membaca `/api/level` |
| `models/my_model.onnx` | Model deteksi pelat |
| `vendor/` | onnxruntime-web 1.31.1, tesseract.js 7.0.0, three.js 0.160.0, disimpan sendiri (bukan CDN, karena header COOP/COEP menolak berkas dari domain lain) |
| `tests/` | Uji unit Node (`npm test`) |
| `scripts/dev-server.mjs` | Peniru Vercel untuk uji lokal |

## Menjalankan di komputer sendiri

```bash
npm install
printf 'NEARZERO_KEY=isi-teks-acak-panjang\nDATABASE_URL=postgres://...\n' > .env.local   # DATABASE_URL boleh dari Neon
npm run dev      # http://localhost:3000
npm test         # 14 uji: logika alarm dan persiapan OCR
```

Tanpa `DATABASE_URL`, login tetap jalan dan log disimpan di browser saja.

## Yang sudah diuji

| Bagian | Cara uji | Hasil |
|---|---|---|
| Logika alarm | 9 skenario transisi (`npm test`, halaman Simulink) dibanding tabel keluaran laporan | 9/9 lulus |
| Model deteksi | onnxruntime Python dan onnxruntime-web; 4 foto validasi dari laporan | skor 0,80–0,82 (sama dengan Colab) |
| OCR pelat | 4 foto validasi laporan + 8 pelat sintetis miring/gelap | 12/12 terbaca tepat |
| OCR pelat, citra rusak | 48 variasi (buram, derau, JPEG 30, redup, kecil, resolusi rendah) | 41/48 tepat; foto laporan saja 19/24 |
| Ujung ke ujung | Chrome tanpa layar: simulasi dan kamera palsu berisi foto pelat → deteksi → sirine otomatis → pelanggaran + OCR → Postgres → `/api/level` → halaman Simulink | semua lulus, tanpa galat konsol |
| Game 3D | skenario motor mogok di rel, mode cepat: level 1 → 3, pelanggaran tercatat (lokal tanpa login, Postgres setelah login) | lulus |
| Tampilan HP | lebar 390 px, semua halaman | tidak ada geser ke samping |
| API | login salah/benar, token palsu, masukan berbahaya, batas, hapus log | sesuai harapan |

Belum diuji: skrip MATLAB di MATLAB sungguhan (tidak ada lisensi di lingkungan pengerjaan), dan pelat kendaraan sungguhan.

## Lisensi pihak ketiga

onnxruntime-web (MIT, Microsoft), tesseract.js dan data bahasa `eng` (Apache-2.0), three.js (MIT), Poppins (SIL Open Font License 1.1).
