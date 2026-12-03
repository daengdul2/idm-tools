# Portofolio Daengdul

Landing page portofolio pribadi untuk **Daengdul — editor foto & video amatir**.

Project ini berdiri sendiri (tanpa build step) dan bisa dibuka langsung lewat browser atau
di-serve oleh `idm-tools`.

## Menjalankan

Dari folder ini:

```bash
python3 -m http.server 8081 --bind 127.0.0.1
```

Lalu buka `http://127.0.0.1:8081/`.

Atau lewat server `idm-tools`:

```bash
cd ../..
npm start
```

Portofolio akan muncul di portal dan bisa diakses lewat
`/projects/Portofolio%20Daengdul/`.

## Struktur

- `index.html` — halaman utama
- `theme.css` — seluruh tampilan, tema gelap/terang, dan responsif
- `common.js` — toggle tema, menu mobile, filter karya, lightbox, dan form kontak
- `assets/` — gambar demo, favicon

## Yang perlu diganti

- **Email kontak** ada di `index.html` (link `mailto:`) dan `common.js`
  (`CONTACT_EMAIL`). Saat ini memakai `daengdul2@gmail.com`.
- **Testimoni** di bagian “Contoh testimoni” masih placeholder.
- **Nama project / karya** bisa disesuaikan di `index.html`.
- **Foto** di `assets/` berasal dari Unsplash untuk demo. Ganti dengan karya sendiri
  sebelum dipakai sebagai portofolio resmi.

## Catatan Cloudflare

Untuk mengarahkan `porto.daengdul.my.id` ke halaman ini, jalankan server statis
di port `8081`, lalu arahkan tunnel Cloudflare ke:

```text
http://127.0.0.1:8081
```
