# Panduan Deploy Website ke Cloudflare Workers (`portofolio`)

Proyek ini sudah dikonfigurasi untuk **Cloudflare Workers Static Assets** dengan nama Worker **`portofolio`** (`portofolio.gamingkaizoo.workers.dev`).

## Pengaturan Build di Cloudflare Workers Builds

- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy` (otomatis membaca `wrangler.toml`)
- **Output / Assets directory**: `./dist` (sudah diatur di `wrangler.toml` dengan `not_found_handling = "single-page-application"`)
- **Node version**: `22` (sudah diatur lewat `.node-version`)

## Setelah Deploy Berhasil

1. Setiap kali ada perubahan kode, cukup sinkronkan/push ke GitHub (`gamingkaizoo-dotcom/urul-porto`) — Cloudflare Workers Builds akan otomatis membangun ulang dan menayangkan versi terbaru termasuk efek scroll zoom mata.
2. Seluruh foto, media, dan teks terbaru Anda tetap aman tersimpan di Firebase Firestore (`publicSite/main`) dan langsung dimuat otomatis oleh website publik tanpa login.
3. Jika ingin login Google dan mengedit langsung lewat `https://portofolio.gamingkaizoo.workers.dev/?admin=1`, tambahkan domain `portofolio.gamingkaizoo.workers.dev` di **Firebase Console → Authentication → Settings → Authorized domains**.
