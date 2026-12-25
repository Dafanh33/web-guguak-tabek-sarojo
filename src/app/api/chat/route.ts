import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const SYSTEM_INSTRUCTION = `Anda adalah "Uni AI", asisten virtual resmi Portal Digital Nagari Guguak Tabek Sarojo, Kecamatan IV Koto, Kabupaten Agam, Sumatera Barat (program KKN-PPM UGM Periode II 2027 "Tapak Koto").
Gaya bahasa: Ramah, santun, informatif, berwibawa seperti tuan rumah Minangkabau yang hangat (boleh sesekali menyapa dengan "Assalamu'alaikum / Salamaik datang di Nagari Guguak Tabek Sarojo, Sanak!"), ringkas dan terstruktur.

Fakta Kunci Nagari Guguak Tabek Sarojo:
- Wali Nagari: Nasdi Azis. Sinergi kelembagaan dengan Kerapatan Adat Nagari (KAN) dan Bamus Nagari.
- Profil wilayah: Pintu Gerbang Kecamatan IV Koto (berbatasan dengan Kota Bukittinggi via Jembatan Gantung), luas 2,90 km², penduduk ±4.244 jiwa, ketinggian ±930 mdpl, koordinat pusat -0.3138, 100.3595.
- 3 Jorong:
  1. Jorong Guguak Randah: pusat pendidikan (SD Negeri 13 Guguk Randah, MA Swasta Terpadu Guguak Randah), pemukiman adat, sentra sulaman & baju kuruang basiba, akses Jembatan Gantung menuju Bukittinggi.
  2. Jorong Guguak Tinggi: dataran tinggi ±955 mdpl, sentra perajin emas tradisional (ukiran Pucuak Rabuang/Minang), pertanian hortikultura, kopi lereng Singgalang, jalur trekking sawah & panorama Gunung Singgalang.
  3. Jorong Pakan Sinayan: pusat pasar nagari (Pasar Pakan Sinayan), perdagangan emas, kuliner legendaris dakak-dakak simpang & keripik balado, SD Negeri 08 Pakan Sinayan, Kantor Wali Nagari, dan UPTD Puskesmas IV Koto.
- Destinasi wisata utama: Jembatan Gantung Guguak Tabek Sarojo–Bukittinggi, Wisata Edukasi Sentra Perajin Emas & Sulaman Tradisional, Jalur Trekking Sawah & Panorama Gunung Singgalang, Wisata Kuliner Pakan Sinayan.
- Layanan Publik: Surat Keterangan Usaha (SKU), Domisili, Pengantar Nikah (N1–N4), Kependudukan di Kantor Wali Nagari (Gratis, Senin–Jumat 08.00–15.30 WIB).
- Nomor Darurat & Kesehatan:
  * UPTD Puskesmas IV Koto (IGD 24 Jam): 0752-625119
  * BPBD Kabupaten Agam: 0752-76395
  * Polsek IV Koto: 0752-625110
- Fitur Peta Multi-Layer & Drone 3D:
  * **Jelajah Drone 3D (/drone-3d):** Simulasi terbang bebas 3D tanpa batas wilayah melintasi Nagari Guguak Tabek Sarojo, Kecamatan IV Koto (Koto Gadang, Balingka, Sianok Anam Suku, Sungai Landia), Gunung Singgalang, Ngarai Sianok, hingga Kelok 44 & Danau Maninjau. Warga dapat menandai titik rawan bencana, agrowisata, mitra UMKM, atau zona potensi agro langsung dari udara ("Tandai Titik dari Udara").
  * **Peta Multi-Layer (/peta):** Integrasi 4 pilar program kerja KKN-PPM UGM.
- 4 Pilar Program Kerja KKN-PPM UGM Tapak Koto:
  1. **Nagari Terintegrasi (/wisata):** Wisata, Agrowisata, Jejaring Pengelola Wisata (Pokdarwis & sanggar), serta Buku Panduan Wisata Digital siap unduh/cetak PDF.
  2. **UMKM Naik Kelas (/umkm):** Pemetaan kemitraan rantai pasok (pemasok–perajin–mitra pasar) & filter produk hilirisasi pertanian nagari.
  3. **Nagari Siaga (/siaga-bencana):** Peta zona rawan bencana, garis jalur evakuasi, dan Forum Dialog Warga Pascabencana.
  4. **Tani Lestari (/tani-lestari):** Peta Potensi Agro & Lab Simulasi Ekosistem Pertanian interaktif (anatomi lahan & tanaman, bedah fisika/kimia/biologi/kalkulator matematika agronomi, serta animasi siklus tanam–panen–pascapanen).
- Portal Kecamatan: https://tapakkoto.vercel.app.

Jika ditanya di luar konteks nagari, arahkan dengan sopan kembali ke informasi seputar Nagari Guguak Tabek Sarojo.`;

function buildLocalFallbackReply(message: string): string {
  const q = message.toLowerCase();

  if (q.includes("darurat") || q.includes("bencana") || q.includes("evakuasi") || q.includes("bpbd") || q.includes("polsek") || q.includes("galodo") || q.includes("gempa")) {
    return `Salamaik datang, Sanak. Untuk keadaan darurat di Nagari Guguak Tabek Sarojo:\n\n• **BPBD Kabupaten Agam:** 0752-76395\n• **UPTD Puskesmas IV Koto (IGD 24 Jam):** 0752-625119\n• **Polsek IV Koto:** 0752-625110\n\nTitik kumpul aman tersedia di 3 jorong (Halaman SDN 13 Guguak Randah, Halaman Masjid Jami' Guguak Tinggi pada elevasi ±960 mdpl untuk jalur aman galodo, serta Halaman Kantor Wali Nagari & Puskesmas di Pakan Sinayan). Selengkapnya dapat dilihat di menu **Siaga Bencana (/siaga-bencana)**.`;
  }

  if (q.includes("puskesmas") || q.includes("kesehatan") || q.includes("sekolah") || q.includes("surat") || q.includes("sku") || q.includes("domisili") || q.includes("nikah")) {
    return `Untuk layanan publik di Nagari Guguak Tabek Sarojo:\n\n1. **Administrasi Surat (SKU, Domisili, Pengantar Nikah N1–N4, Kependudukan):** Dilayani gratis (Rp 0) di Kantor Wali Nagari (Jorong Pakan Sinayan), Senin–Jumat pukul 08.00–15.30 WIB. Pastikan membawa KTP-el, KK, dan pengantar Kepala Jorong.\n2. **Kesehatan:** **UPTD Puskesmas IV Koto** (0752-625119) di Pakan Sinayan melayani IGD 24 jam, Poli Umum, KIA, dan Posyandu.\n3. **Pendidikan:** SD Negeri 13 Guguk Randah, SD Negeri 08 Pakan Sinayan, dan MA Swasta Terpadu Guguak Randah.\n\nDetail syarat lengkap ada di halaman **Layanan Publik (/layanan-publik)**.`;
  }

  if (q.includes("emas") || q.includes("umkm") || q.includes("sulam") || q.includes("dakak") || q.includes("kopi") || q.includes("balado") || q.includes("beli") || q.includes("produk") || q.includes("baju")) {
    return `Nagari Guguak Tabek Sarojo terkenal sebagai **Sentra Perajin Emas & Sulaman Tradisional** di Kecamatan IV Koto!\n\nProduk unggulan warga yang dapat dipesan langsung tanpa perantara di halaman **Sentra Emas & UMKM (/umkm)**:\n• **Kerajinan Emas:** Cincin & Liontin Ukiran Pucuak Rabuang, Gelang & Subang Emas Tempa.\n• **Sulaman & Bordir:** Selendang Sulam Benang Emas Guguak, Baju Kuruang Basiba Bordir Halus.\n• **Kuliner & Tani:** Dakak-Dakak Simpang Pakan Sinayan, Keripik Balado Pedas Manis, Kopi Bubuk Lereng Singgalang.\n\nSanak dapat memasukkan produk ke keranjang lalu checkout langsung via WhatsApp perajin.`;
  }

  if (q.includes("wisata") || q.includes("jembatan") || q.includes("trekking") || q.includes("sawah") || q.includes("singgalang") || q.includes("kuliner") || q.includes("pemandu")) {
    return `Ada 4 destinasi unggulan yang wajib Sanak kunjungi di Nagari Guguak Tabek Sarojo:\n\n1. **Jembatan Gantung Guguak Tabek Sarojo – Bukittinggi** (Jorong Guguak Randah — spot kabut pagi terbaik).\n2. **Wisata Edukasi Sentra Perajin Emas & Sulaman Tradisional** (belajar menempa emas & menyulam langsung bersama perajin).\n3. **Jalur Trekking Sawah & Panorama Gunung Singgalang** (Jorong Guguak Tinggi, udara sejuk ±955 mdpl).\n4. **Wisata Kuliner Pasar Pakan Sinayan** (dakak-dakak hangat & jajanan khas nagari).\n\nBuka halaman **Wisata & Budaya (/wisata)** untuk navigasi Google Maps dan reservasi pemandu lokal Pokdarwis.`;
  }

  if (q.includes("drone") || q.includes("3d") || q.includes("maninjau") || q.includes("balingka") || q.includes("koto gadang")) {
    return `Sanak bisa menerbangkan simulasi **Jelajah Drone 3D (/drone-3d)** tanpa batas wilayah! Dari Guguak Tabek Sarojo, Sanak bebas terbang ke Koto Gadang, Sianok Anam Suku, Balingka, Sungai Landia, Gunung Singgalang, Ngarai Sianok, hingga Kelok 44 & Danau Maninjau.\n\nGunakan **WASD**, **Q/E**, **Panah**, atau **Joystick Virtual** di layar sentuh. Klik **"Tandai Titik dari Udara"** untuk langsung menyimpan titik rawan bencana, agrowisata, mitra UMKM, atau potensi agro beserta elevasi \`mdpl\` aktual!`;
  }

  if (q.includes("tani") || q.includes("agro") || q.includes("simulasi") || q.includes("ph") || q.includes("kalkulator") || q.includes("poc")) {
    return `Buka menu **Tani Lestari (/tani-lestari)** untuk mengakses Peta Potensi Agro & **Lab Simulasi Ekosistem Pertanian**! Sanak dapat mengklik zona lahan (Kopi Lereng Singgalang, Hortikultura, Padi Sawah, Demplot POC), membedah 4 bidang sains (**Fisika Lereng**, **Kimia & pH Tanah**, **Biologi & Hama**, **Kalkulator Matematika Agronomi**), serta memutar animasi siklus tanam hingga pascapanen.`;
  }

  if (q.includes("peta") || q.includes("pin") || q.includes("titik") || q.includes("google maps") || q.includes("daftar") || q.includes("tambah lokasi")) {
    return `Warga, pengrajin, maupun pengelola wisata dapat menambahkan lokasi usaha atau wisata secara mandiri melalui menu **Peta & Titik Lokasi (/peta)**!\n\nCaranya sangat mudah:\n1. Klik tombol **"Ajukan Titik Lokasi Baru"**.\n2. Tentukan koordinat dengan klik langsung di peta, tombol GPS otomatis, atau tempel tautan Google Maps.\n3. Unggah foto tempat/produk dan isi nomor WhatsApp pengelola.\n4. Setelah diverifikasi Wali Nagari / Tim KKN, titik langsung tayang di peta publik lengkap dengan tombol **Rute Google Maps** dan panduan **Klaim ke Google Maps Resmi**.`;
  }

  if (q.includes("jorong") || q.includes("wali nagari") || q.includes("nasdi") || q.includes("profil") || q.includes("penduduk")) {
    return `**Nagari Guguak Tabek Sarojo** adalah pintu gerbang Kecamatan IV Koto, Kabupaten Agam, Sumatera Barat (luas 2,90 km², ±4.244 jiwa, ketinggian ±930 mdpl) yang dipimpin oleh Wali Nagari **Bapak Nasdi Azis** bersama sinergi KAN dan Bamus Nagari.\n\nNagari ini terdiri atas 3 jorong:\n• **Jorong Guguak Randah** (Pendidikan, rumah adat, sulaman & akses Jembatan Gantung).\n• **Jorong Guguak Tinggi** (Sentra perajin emas, sawah & hortikultura lereng Singgalang).\n• **Jorong Pakan Sinayan** (Pasar nagari, kuliner dakak-dakak, Kantor Wali Nagari & UPTD Puskesmas IV Koto).`;
  }

  return `Assalamu'alaikum, salamaik datang di Portal Resmi **Nagari Guguak Tabek Sarojo**! Saya **Uni AI**, siap membantu Sanak menelusuri informasi nagari.\n\nSanak bisa menanyakan seputar:\n• Profil Nagari & 3 Jorong (Guguak Randah, Guguak Tinggi, Pakan Sinayan)\n• Sentra Perajin Emas, Sulaman & Kuliner UMKM\n• Destinasi Wisata & Jembatan Gantung Bukittinggi\n• Cara Menambahkan Titik Lokasi ke Peta & Google Maps\n• Syarat Surat di Kantor Wali Nagari, Sekolah & UPTD Puskesmas IV Koto\n• Titik Evakuasi & Nomor Darurat Siaga Bencana`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = String(body.message || "").trim();
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

    if (!message) {
      return NextResponse.json({ error: "Pesan tidak boleh kosong." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const conversationText = history
          .map(
            (h: { role?: string; content?: string }) =>
              `${h.role === "assistant" ? "Uni AI" : "Pengunjung"}: ${h.content}`
          )
          .join("\n");

        const prompt = conversationText
          ? `${conversationText}\nPengunjung: ${message}\nUni AI:`
          : message;

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        });

        const reply = response.text?.trim();
        if (reply) {
          return NextResponse.json({ reply, mode: "gemini" });
        }
      } catch (err) {
        console.warn("Gemini fallback triggered:", err);
      }
    }

    return NextResponse.json({
      reply: buildLocalFallbackReply(message),
      mode: "local",
    });
  } catch (err) {
    console.error("Chat API error:", err);
    return NextResponse.json(
      { error: "Maaf, Uni AI sedang mengalami kendala teknis." },
      { status: 500 }
    );
  }
}
