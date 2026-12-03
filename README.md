# IDM Tools — portal file + tools mandiri

## Struktur
- `server.js` — Express app (portal file manager + API baca-only), juga bisa jalan lokal.
- `api/index.js` — entry point Vercel Functions.
- `vercel.json` — route ke Express dan menyertakan `projects/**` dalam deployment.
- `public/` — **hanya portal** file manager (`index.html`, `assets/portal.css`, `portal.js`, `common.js`).
- `projects/<nama>/` — setiap tool **berdiri sendiri**: `index.html`, `app.js`, `theme.css`, `common.js`, dan `lib/` bila perlu.
- `projects/_template/` — contoh project baru; disembunyikan dari portal.
- `portofolio/` — contoh landing page pribadi dengan tema sendiri; di-serve terpisah, bukan tool portal.

## Project & tampilan
Semua tool di `projects/` memakai tampilan lama yang sama, tetapi **file-nya mandiri**: setiap folder punya `theme.css` dan `common.js` sendiri dan tidak mengambil dari `/assets`. Landing page khusus seperti `portofolio/` boleh memakai tema sendiri karena bukan tool portal.

- Mode gelap mengikuti sistem (`prefers-color-scheme`).
- Setiap project punya tombol toggle mode malam di header. Catatan Hitung sudah punya tombol tema sendiri (auto → terang → gelap).
- Tidak ada tombol "kembali ke menu" di dalam project; navigasi dilakukan lewat portal.

## Menambah project baru
Tersedia template di `projects/_template/` (disembunyikan dari portal):

```bash
cp -r "projects/_template" "projects/Nama Project"
```

Lalu:
1. Ganti `<title>`, judul, dan markup di `index.html`.
2. Tulis logika di `app.js`.
3. Biarkan `theme.css` dan `common.js` agar tampilan serta toggle mode malam tetap sama.
4. Project otomatis muncul di portal selama punya `index.html`.

Project HTML dari luar juga bisa langsung dimasukkan ke `projects/<nama>/`; minimal ada `index.html`. Untuk tampilan dan toggle tema, salin `theme.css` + `common.js` dari template.

## Menjalankan project secara mandiri
Setiap folder di `projects/` bisa dibuka langsung:

- Buka `projects/<nama>/index.html` di browser, atau
- Sajikan foldernya dengan static server apa pun, mis.:
  `python3 -m http.server 8080 --directory "projects/Bulk Barcode"`

Tidak ada dependensi ke `/assets/theme.css` atau file di luar foldernya.

## Landing page portofolio
`portofolio/` adalah contoh landing page pribadi (Daengdul — editor foto & video amatir) dengan tema sendiri. Halaman ini tidak muncul di daftar tool portal dan di-serve terpisah:

```bash
python3 -m http.server 8081 --bind 127.0.0.1 --directory portofolio
```

Untuk domain `porto.daengdul.my.id`, arahkan ingress tunnel Cloudflare ke `http://127.0.0.1:8081`.

## Jalankan portal lokal
```bash
npm install
npm start
```
Buka `http://localhost:8000` dan `http://localhost:8000/api/health`.

Jika terminal sudah punya variabel `PORT` lain, tentukan manual:

```bash
PORT=8000 npm start
```

## Deploy ke Vercel
1. Push folder ini ke Git dan import ke Vercel.
2. Set project root ke folder ini.
3. Deploy. Portal dan semua project ikut ter-deploy.

## Batasan
Versi Vercel bersifat **read-only**: hanya daftar dan baca file yang ikut ter-deploy. Tidak ada upload, rename, delete, atau penyimpanan permanen. Untuk file management persisten, gunakan object storage atau VPS.
