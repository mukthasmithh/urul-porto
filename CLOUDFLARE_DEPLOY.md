# Panduan Upload Website ke Cloudflare Pages

Proyek ini sudah disiapkan agar kompatibel penuh dengan **Cloudflare Pages** (sudah dilengkapi `public/_redirects`, `public/_headers`, `.node-version`, dan `wrangler.toml`).

---

## Cara 1 — Otomatis via GitHub (Paling Mudah & Direkomendasikan)

1. Di AI Studio, buka panel **GitHub** untuk mengekspor/menghubungkan proyek ini ke repositori GitHub Anda.
2. Buka **Cloudflare Dashboard** → **Workers & Pages** → **Create** → pilih tab **Pages** → **Connect to Git**.
3. Pilih repositori GitHub proyek ini.
4. Gunakan pengaturan build berikut:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Environment variables** (opsional): `NODE_VERSION` = `22` (sudah otomatis lewat file `.node-version`)
5. Klik **Save and Deploy**. Tunggu hingga selesai, dan website Anda langsung aktif di `https://<nama-proyek>.pages.dev`.

---

## Cara 2 — Upload Manual (Direct Upload Folder `dist`)

1. Download kode sumber proyek sebagai ZIP dari menu AI Studio, lalu ekstrak di komputer Anda.
2. Buka terminal di folder proyek dan jalankan:
   ```bash
   npm install
   npm run build
   ```
   Perintah ini akan membuat folder **`dist/`** yang berisi seluruh website siap online beserta semua gambar (`dist/src/assets/`), `_redirects`, dan `_headers`.
3. Buka **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
4. Masukkan nama proyek, lalu upload seluruh **isi folder `dist/`** (atau kompres isi `dist/` menjadi ZIP lalu upload).
5. Klik **Deploy site**.

---

## Cara 3 — Deploy via Wrangler CLI

```bash
npm install
npm run build
npx wrangler pages deploy dist --project-name=nara-pradipta-portfolio
```

---

## Pengaturan Penting Setelah Online (Firebase)

- **Pengunjung biasa (tampilan publik)**: Langsung berfungsi normal tanpa perlu konfigurasi tambahan — foto, media, dan teks otomatis dimuat dari database cloud dalam mode baca-saja (menu edit dan kontrol lanyard tersembunyi).
- **Mode Admin (`/?admin=1`)**: Agar Anda tetap bisa **Login Google** dan mengedit website langsung di domain Cloudflare, tambahkan domain Anda di:
  1. Buka **Firebase Console** → proyek `celestial-replica-94flp`
  2. Masuk ke **Authentication** → **Settings** → **Authorized domains**
  3. Klik **Add domain** → masukkan `<nama-proyek>.pages.dev` (dan domain kustom Anda jika ada).
