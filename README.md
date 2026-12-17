# Bucket Storage (UAS Cloud Computing)

Aplikasi simulasi Bucket Storage berbasis web untuk institusi pendidikan.

## Struktur
- `public/`  : frontend (index.html, style.css, app.js)
- `api/`     : backend serverless Vercel (buckets, folders, files, search, _db)
- `vercel.json`, `package.json` : konfigurasi

## Cara deploy
1. Upload seluruh isi folder ini ke repo GitHub (Public).
2. Di vercel.com: Add New > Project > pilih repo > Deploy.
3. Buka project > tab Storage > buat store **Blob** > Connect ke project.
4. Redeploy, lalu buka link `.vercel.app`.

## Login dan role
- Admin demo: `admin` / `admin123`. Dapat membuat dan menghapus bucket/folder, mengunggah, mencari, dan menghapus file.
- User demo: `user` / `user123`. Dapat melihat, mencari, dan mengunggah file.
- Untuk deploy, atur `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `USER_USERNAME`, `USER_PASSWORD`, dan `SESSION_SECRET` di Environment Variables Vercel. Gunakan password acak dan secret sesi yang panjang; akun demo hanya untuk pengujian lokal.
- Sesi menggunakan cookie HttpOnly dengan masa berlaku 8 jam. File tetap memakai URL publik Vercel Blob, jadi autentikasi ini melindungi antarmuka dan API, bukan membatasi orang yang sudah memiliki URL file.

## Fitur
5 bucket awal + folder bawaan, buat/hapus bucket, buat folder, unggah file
(tombol atau drag and drop; PDF, DOCX, XLSX, JPG; maks. 4 MB), cari file berdasarkan nama.
