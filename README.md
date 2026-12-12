# Portal Digital Resmi Nagari Guguak Tabek Sarojo

**Tema Besar:**
> *"Optimalisasi Potensi Nagari dan Rehabilitasi Pascabencana Melalui Integrasi Pariwisata Berbasis Digital Serta Pemberdayaan UMKM yang Mandiri dan Berkelanjutan — Portal Digital Nagari Guguak Tabek Sarojo."*

Program **KKN-PPM Universitas Gadjah Mada Periode II 2027 "Tapak Koto"** — Kecamatan IV Koto, Kabupaten Agam, Sumatera Barat.

## Fitur Utama

1. **Beranda Editorial (`/`)** — Hero sinematik Jembatan Gantung & Bukik Barisan, profil & sambutan Wali Nagari **Nasdi Azis**, sinergi KAN & Bamus Nagari, serta **Penjelajah 3 Jorong Interaktif** (Guguak Randah, Guguak Tinggi, Pakan Sinayan).
2. **Peta Interaktif & Penitikan Lokasi Mandiri (`/peta`)** — Peta Leaflet/OpenStreetMap berpusat di `-0.3138, 100.3595` dengan filter 4 layer, fitur **Ajukan Titik Lokasi Baru** (klik peta / draggable marker, GPS otomatis, atau link Google Maps + upload foto), moderasi admin, tombol **Buka Rute di Google Maps**, serta panduan 3 langkah **Daftarkan/Klaim ke Google Maps Resmi**.
3. **Sentra Kerajinan Emas, Sulaman & UMKM Mandiri (`/umkm` & `/umkm/[slug]`)** — Katalog produk unggulan warga, pendaftaran UMKM mandiri, dan **Keranjang Belanja + Direct WhatsApp Checkout** (0% komisi perantara).
4. **Destinasi Wisata & Eduwisata (`/wisata` & `/wisata/[slug]`)** — Katalog destinasi unggulan, peta mini, navigasi Google Maps, formulir reservasi pemandu wisata lokal (Pokdarwis), serta pengajuan destinasi baru.
5. **Layanan Publik, Pendidikan & Kesehatan (`/layanan-publik`)** — Panduan syarat surat di Kantor Wali Nagari (SKU, Domisili, Pengantar Nikah, Kependudukan), direktori sekolah (SDN 13 Guguk Randah, SDN 08 Pakan Sinayan, MAS Terpadu Guguak Randah), dan informasi **UPTD Puskesmas IV Koto (`0752-625119`)**.
6. **Pusat Siaga Bencana (`/siaga-bencana`)** — Peta & direktori titik kumpul aman 3 jorong dengan filter ancaman, rambu evakuasi standar nasional, panggilan darurat 1-klik (**BPBD Agam `0752-76395`**, **Puskesmas IV Koto `0752-625119`**, **Polsek IV Koto `0752-625110`**), serta form laporan infrastruktur warga.
7. **Asisten Virtual "Uni AI" & Panel Admin Moderasi (`/admin`)** — Asisten virtual berbasis Gemini API (`GEMINI_API_KEY`) dengan fallback lokal cerdas, serta panel admin (`admin@guguaktabeksarojo.id` / `sarojo2027`) untuk moderasi pengajuan lokasi warga, edit koordinat pin, dan CRUD UMKM/Wisata.

## Menjalankan Secara Lokal

```bash
npm install
npx prisma generate
npm run dev
```

Aplikasi berjalan langsung dengan lapisan data lokal fallback meski `DATABASE_URL` belum diisi.

## Menghubungkan ke Database PostgreSQL Neon

1. Salin `.env.example` menjadi `.env` dan isi `DATABASE_URL` dari Neon PostgreSQL.
2. Sinkronkan skema dan jalankan seed data awal:

```bash
npm run db:push
npm run db:seed
```

3. (Opsional) Isi `GEMINI_API_KEY` di `.env` agar **Uni AI** menggunakan model Google Gemini secara langsung.

## Kontak & Pelaporan Teknis

- **Portal Kecamatan:** https://tapakkoto.vercel.app
- **Pelaporan Teknis:** Dafa Novran Hasjrullah · `082283125239`
