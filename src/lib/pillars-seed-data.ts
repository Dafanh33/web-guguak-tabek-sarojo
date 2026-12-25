export type DroneCategory =
  | "RAWAN_BENCANA"
  | "AGROWISATA"
  | "MITRA_UMKM"
  | "ZONA_AGRO";

export type RiskLevel = "TINGGI" | "SEDANG" | "WASPADA";
export type DialogStatus = "TERBUKA" | "DITINDAKLANJUTI" | "TERLAKSANA";

export interface DroneMapPointItem {
  id: string;
  title: string;
  category: DroneCategory;
  jorong: string;
  description: string;
  elevation: number;
  lat: number;
  lng: number;
  reporterName: string;
  whatsapp: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

export interface TourismStakeholderItem {
  id: string;
  name: string;
  role: string;
  organizationType: string;
  jorong: string;
  focusArea: string;
  description: string;
  collaborationWith: string;
  whatsapp: string;
  lat: number;
  lng: number;
}

export interface UmkmPartnershipItem {
  id: string;
  umkmName: string;
  sector: string;
  jorong: string;
  supplierName: string;
  supplierRole: string;
  marketPartner: string;
  marketRole: string;
  valueChainSummary: string;
  whatsapp: string;
  lat: number;
  lng: number;
}

export interface HazardZoneItem {
  id: string;
  name: string;
  hazardType: string;
  riskLevel: RiskLevel;
  jorong: string;
  description: string;
  mitigationGuide: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  evacRouteCoords: string; // JSON [[lat,lng], ...]
  targetEvacName: string;
}

export interface CommunityDialogItem {
  id: string;
  topic: string;
  authorName: string;
  authorRole: string;
  jorong: string;
  message: string;
  officialResponse?: string | null;
  status: DialogStatus;
  createdAt: string;
}

export interface AgroPestGuide {
  name: string;
  type: "Hama" | "Penyakit";
  symptom: string;
  ecoControl: string;
}

export interface AgroPhaseGuide {
  phase: number;
  title: string;
  dayRange: string;
  summary: string;
  actions: string[];
  pocTip: string;
  hilirisasiLinkLabel?: string;
}

export interface AgroZoneItem {
  id: string;
  slug: string;
  name: string;
  commodity: string;
  jorong: string;
  elevationMin: number;
  elevationMax: number;
  centerLat: number;
  centerLng: number;
  areaHectares: number;
  soilType: string;
  soilPh: number;
  organicMatter: number;
  rainfallOptimal: string;
  slopeDeg: number;
  polygonCoords: string; // JSON [[lat,lng], ...]
  spacingRowCm: number;
  spacingColCm: number;
  yieldPerPlantKg: number;
  pricePerKg: number;
  costPerHa: number;
  cycleDays: number;
  description: string;
  pestsJson: string;
  phasesJson: string;
  linkedUmkmSlug?: string | null;
}

export const DRONE_CATEGORY_META: Record<
  DroneCategory,
  { label: string; color: string; shortLabel: string }
> = {
  RAWAN_BENCANA: {
    label: "Titik Rawan Bencana / Jalur Evakuasi",
    shortLabel: "Rawan Bencana",
    color: "#7F1D1D",
  },
  AGROWISATA: {
    label: "Objek Agrowisata",
    shortLabel: "Agrowisata",
    color: "#064E3B",
  },
  MITRA_UMKM: {
    label: "Mitra UMKM",
    shortLabel: "Mitra UMKM",
    color: "#B45309",
  },
  ZONA_AGRO: {
    label: "Zona Potensi Agro",
    shortLabel: "Potensi Agro",
    color: "#78350F",
  },
};

export const SEED_DRONE_POINTS: DroneMapPointItem[] = [
  {
    id: "drone-1",
    title: "Koridor Hulu Aliran Air Lereng Singgalang",
    category: "RAWAN_BENCANA",
    jorong: "Jorong Guguak Tinggi",
    description:
      "Pantauan udara titik penyempitan alur air hujan lebat dari lereng atas Gunung Singgalang. Dipasangi rambu peringatan dini menuju halaman Masjid Jami' Guguak Tinggi.",
    elevation: 978,
    lat: -0.3191,
    lng: 100.3541,
    reporterName: "KSB Nagari Guguak Tabek Sarojo",
    whatsapp: "6281267401101",
    status: "APPROVED",
    createdAt: "2026-11-10T08:00:00.000Z",
  },
  {
    id: "drone-2",
    title: "Anjungan Pandang Jembatan Gantung Lembah Sianok–IV Koto",
    category: "AGROWISATA",
    jorong: "Jorong Guguak Randah",
    description:
      "Sudut pandang terbaik dari udara menghubungkan Jembatan Gantung Guguak Tabek Sarojo dengan lanskap hijau ngarai perbatasan Bukittinggi.",
    elevation: 916,
    lat: -0.3097,
    lng: 100.3638,
    reporterName: "Pokdarwis Guguak Tabek Sarojo",
    whatsapp: "6281267401101",
    status: "APPROVED",
    createdAt: "2026-11-11T09:15:00.000Z",
  },
  {
    id: "drone-3",
    title: "Sentra Pengolahan Kopi Petik Merah Guguak Tinggi",
    category: "MITRA_UMKM",
    jorong: "Jorong Guguak Tinggi",
    description:
      "Titik penjemuran dan sangrai biji kopi rakyat lereng Singgalang sebelum dikemas menjadi produk Kopi Bubuk Lereng Singgalang.",
    elevation: 958,
    lat: -0.3175,
    lng: 100.3555,
    reporterName: "Kelompok Tani Kopi Guguak Tinggi",
    whatsapp: "6281266198234",
    status: "APPROVED",
    createdAt: "2026-11-12T10:20:00.000Z",
  },
  {
    id: "drone-4",
    title: "Hamparan Kebun Hortikultura Terasering Guguak",
    category: "ZONA_AGRO",
    jorong: "Jorong Guguak Tinggi",
    description:
      "Lahan vulkanik andosol subur dengan kemiringan landai yang cocok untuk cabai keriting, tomat dataran tinggi, dan kol organik.",
    elevation: 952,
    lat: -0.3168,
    lng: 100.3549,
    reporterName: "Tim Tani Lestari KKN-PPM UGM",
    whatsapp: "6285364123378",
    status: "APPROVED",
    createdAt: "2026-11-13T07:45:00.000Z",
  },
  {
    id: "drone-5",
    title: "Klaster Pasar Pakan Sinayan & Dapur Dakak-Dakak",
    category: "MITRA_UMKM",
    jorong: "Jorong Pakan Sinayan",
    description:
      "Pusat distribusi kuliner oleh-oleh khas dan transaksi perhiasan emas tradisional Kecamatan IV Koto di jantung Nagari Guguak Tabek Sarojo.",
    elevation: 925,
    lat: -0.3137,
    lng: 100.3596,
    reporterName: "Paguyuban Kuliner Pakan Sinayan",
    whatsapp: "6285274119023",
    status: "APPROVED",
    createdAt: "2026-11-14T11:00:00.000Z",
  },
  {
    id: "drone-6",
    title: "Jalur Panorama Pematang Menuju Koto Gadang",
    category: "AGROWISATA",
    jorong: "Jorong Guguak Randah",
    description:
      "Jalur penghubung potensial paket wisata terpadu IV Koto antara Guguak Tabek Sarojo (Sentra Emas & Sulaman) dan Koto Gadang (Sentra Perak).",
    elevation: 928,
    lat: -0.3119,
    lng: 100.3659,
    reporterName: "Pokdarwis IV Koto Terintegrasi",
    whatsapp: "6281374208812",
    status: "APPROVED",
    createdAt: "2026-11-15T14:30:00.000Z",
  },
];

export const SEED_STAKEHOLDERS: TourismStakeholderItem[] = [
  {
    id: "stk-1",
    name: "Pokdarwis Sarojo Maju",
    role: "Koordinator Paket Wisata & Eduwisata Nagari",
    organizationType: "Pokdarwis",
    jorong: "Jorong Pakan Sinayan",
    focusArea: "Integrasi rute wisata, reservasi tamu & promosi digital",
    description:
      "Kelompok Sadar Wisata resmi Nagari Guguak Tabek Sarojo yang mengelola penjadwalan pemandu lokal, tata kelola kebersihan spot foto, dan kerja sama lintas nagari di Kecamatan IV Koto.",
    collaborationWith: "Pemerintah Nagari, Sanggar Bundo Kanduang, Paguyuban Kuliner",
    whatsapp: "6281267401101",
    lat: -0.3137,
    lng: 100.3595,
  },
  {
    id: "stk-2",
    name: "Sanggar Sulaman Bundo Kanduang Sarojo",
    role: "Pengelola Eduwisata Sulam Benang Emas & Busana Adat",
    organizationType: "Sanggar Budaya",
    jorong: "Jorong Guguak Randah",
    focusArea: "Demo sulam pemidangan, kursus singkat wisatawan & cenderamata",
    description:
      "Wadah 28 perajin perempuan penjaga tradisi sulam benang emas, kerancang, dan jahit Baju Kuruang Basiba yang membuka sesi belajar langsung bagi rombongan pelajar maupun wisatawan.",
    collaborationWith: "Pokdarwis Sarojo Maju, Rumah Bordir Sarojo",
    whatsapp: "6281374208812",
    lat: -0.3116,
    lng: 100.3614,
  },
  {
    id: "stk-3",
    name: "Komunitas Pemandu Jalur Sawah & Singgalang",
    role: "Pemandu Trekking Alam & Agrowisata Lereng",
    organizationType: "Pemandu Lokal",
    jorong: "Jorong Guguak Tinggi",
    focusArea: "Jalur trekking 3,2 km, edukasi kopi & mitigasi cuaca jalur",
    description:
      "Pemuda nagari terlatih yang mendampingi wisatawan menyusuri sawah terasering, kebun kopi, dan titik pandang Gunung Singgalang dengan prinsip wisata ramah lingkungan.",
    collaborationWith: "Kelompok Tani Kopi Guguak Tinggi, KSB Nagari",
    whatsapp: "6281266198234",
    lat: -0.3177,
    lng: 100.3551,
  },
  {
    id: "stk-4",
    name: "Paguyuban Kuliner Pasar Pakan Sinayan",
    role: "Pengelola Wisata Kuliner & Buah Tangan Khas",
    organizationType: "Paguyuban Kuliner",
    jorong: "Jorong Pakan Sinayan",
    focusArea: "Dakak-dakak segar, keripik balado & sarapan pagi tradisional",
    description:
      "Jejaring kedai sarapan pagi dan dapur rumahan oleh-oleh di sekitar Pasar Pakan Sinayan yang menjaga standar kebersihan, kemasan ramah perjalanan, dan cita rasa asli Agam.",
    collaborationWith: "Pokdarwis Sarojo Maju, UMKM Tani Mandiri",
    whatsapp: "6285274119023",
    lat: -0.3139,
    lng: 100.3598,
  },
  {
    id: "stk-5",
    name: "Paguyuban Perajin Emas Guguak Tabek Sarojo",
    role: "Kurator Eduwisata Sejarah & Demo Tempa Emas",
    organizationType: "Komunitas Perajin",
    jorong: "Jorong Guguak Tinggi",
    focusArea: "Sejarah tukang emas Minang, demo ukir Pucuak Rabuang & sertifikasi",
    description:
      "Perajin emas lintas generasi yang membuka bengkel terpilih bagi tamu edukasi untuk menyaksikan proses peleburan, pembentukan kawat halus, dan ukiran motif adat Minangkabau.",
    collaborationWith: "Galeri Emas Dt. Bandaro, Pokdarwis Sarojo Maju",
    whatsapp: "6281275049911",
    lat: -0.3161,
    lng: 100.3568,
  },
];

export const SEED_PARTNERSHIPS: UmkmPartnershipItem[] = [
  {
    id: "prt-1",
    umkmName: "Bengkel Emas Sutan Marajo & Galeri Dt. Bandaro",
    sector: "Perhiasan & Kerajinan Emas",
    jorong: "Jorong Guguak Tinggi",
    supplierName: "Pemasok Logam Mulia & Peralatan Ukir Bukittinggi",
    supplierRole: "Bahan baku emas murni 24K & perkakas ububan presisi",
    marketPartner: "Toko Perhiasan Pasar Atas & Pembeli Mahar Perantau",
    marketRole: "Etalase ritel wisata & pesanan daring Nusantara",
    valueChainSummary:
      "Bahan baku emas murni bersertifikat ditempa menjadi perhiasan motif Pucuak Rabuang dan Sirih Gadang, dipasarkan langsung tanpa perantara lewat toko keluarga dan katalog digital nagari.",
    whatsapp: "6281267401101",
    lat: -0.3161,
    lng: 100.3568,
  },
  {
    id: "prt-2",
    umkmName: "Kelompok Sulaman Bundo Kanduang & Rumah Bordir Sarojo",
    sector: "Sulaman & Bordir Adat",
    jorong: "Jorong Guguak Randah",
    supplierName: "Distributor Kain Sutra & Benang Emas Padang Panjang",
    supplierRole: "Kain beludru, katun sutra & benang emas tahan pudar",
    marketPartner: "Galeri Busana Adat Bukittinggi, Padang & Jakarta",
    marketRole: "Mitra pameran wastra, paket baralek & pesanan instansi",
    valueChainSummary:
      "Pengadaan bahan secara kolektif menekan biaya produksi hingga 15%, sementara kolaborasi promosi digital memperluas pasar selendang dan Baju Kuruang Basiba ke perantau Minang.",
    whatsapp: "6281374208812",
    lat: -0.3116,
    lng: 100.3614,
  },
  {
    id: "prt-3",
    umkmName: "Kelompok Tani Kopi Guguak Tinggi",
    sector: "Hilirisasi Pertanian",
    jorong: "Jorong Guguak Tinggi",
    supplierName: "22 Petani Kebun Lereng Singgalang & Demplot POC",
    supplierRole: "Ceri kopi petik merah & pupuk organik cair alami",
    marketPartner: "Kedai Kopi Lokal Bukittinggi & Wisatawan Trekking",
    marketRole: "Pasokan roastbean berkala & oleh-oleh kemasan 200g",
    valueChainSummary:
      "Penerapan budidaya organik di lereng Singgalang meningkatkan nilai jual panen dari kopi beras mentah menjadi kopi bubuk kemasan berlabel resmi dengan margin lebih tinggi bagi petani.",
    whatsapp: "6281266198234",
    lat: -0.3175,
    lng: 100.3555,
  },
  {
    id: "prt-4",
    umkmName: "Dapur Dakak-Dakak Mak Etek & Kios Oleh-Oleh Uni Laila",
    sector: "Hilirisasi Pertanian",
    jorong: "Jorong Pakan Sinayan",
    supplierName: "Petani Ubi Kayu, Cabai & Aren Nagari IV Koto",
    supplierRole: "Ubi kayu mentega segar, cabai merah & gula aren asli",
    marketPartner: "Pusat Oleh-Oleh Pakan Sinayan & Biro Travel Wisata",
    marketRole: "Distribusi bus wisata Bukittinggi–Maninjau & pemesanan WA",
    valueChainSummary:
      "Hasil panen ubi kayu dan rempah lokal diserap langsung dengan harga adil setiap minggu, diolah higienis menjadi dakak-dakak renyah dan keripik balado tahan simpan.",
    whatsapp: "6285274119023",
    lat: -0.3136,
    lng: 100.3599,
  },
];

export const SEED_HAZARD_ZONES: HazardZoneItem[] = [
  {
    id: "haz-1",
    name: "Koridor Aliran Galodo Lereng Hulu Guguak Tinggi",
    hazardType: "Aliran Galodo / Banjir Bandang",
    riskLevel: "TINGGI",
    jorong: "Jorong Guguak Tinggi",
    description:
      "Alur lembah kecil yang menerima limpasan air deras ketika curah hujan tinggi berkepanjangan di puncak Gunung Singgalang. Perlu pemantauan rutin sedimen dan rambu evakuasi naik.",
    mitigationGuide:
      "Segera menjauh dari alur air saat suara gemuruh terdengar atau air mendadak keruh kecokelatan. Bergerak naik melalui jalan utama menuju dataran tinggi Masjid Jami' (960 mdpl).",
    lat: -0.3189,
    lng: 100.3545,
    radiusMeters: 210,
    evacRouteCoords: JSON.stringify([
      [-0.3189, 100.3545],
      [-0.3179, 100.3551],
      [-0.3171, 100.3556],
      [-0.3166, 100.3558],
    ]),
    targetEvacName: "Dataran Tinggi Halaman Masjid Jami' & Balai Jorong Guguak Tinggi",
  },
  {
    id: "haz-2",
    name: "Tebing & Jalan Lingkungan Rawan Longsor Perbatasan Lembah",
    hazardType: "Tanah Longsor",
    riskLevel: "SEDANG",
    jorong: "Jorong Guguak Randah",
    description:
      "Lereng tanah andosol dengan kemiringan curam di sisi akses lembah yang rawan jenuh air pada puncak musim hujan. Dianjurkan penanaman vegetasi penguat akar dan saluran pembuangan lancar.",
    mitigationGuide:
      "Hindari melintas atau berteduh tepat di bawah tebing saat hujan deras di atas 2 jam. Arahkan keluarga menuju halaman terbuka SD Negeri 13 Guguk Randah.",
    lat: -0.3106,
    lng: 100.3636,
    radiusMeters: 165,
    evacRouteCoords: JSON.stringify([
      [-0.3106, 100.3636],
      [-0.3111, 100.3629],
      [-0.3114, 100.3621],
    ]),
    targetEvacName: "Lapangan & Halaman SD Negeri 13 Guguk Randah",
  },
  {
    id: "haz-3",
    name: "Zona Padat Pasar & Kewaspadaan Guncangan Gempa",
    hazardType: "Gempa Bumi & Cuaca Ekstrem",
    riskLevel: "WASPADA",
    jorong: "Jorong Pakan Sinayan",
    description:
      "Kawasan aktivitas pasar rakyat dan bangunan rapat di pusat nagari yang membutuhkan jalur keluar bebas hambatan saat terjadi guncangan gempa bumi.",
    mitigationGuide:
      "Lakukan langkah Merunduk–Lindungi Kepala–Berpegangan saat guncangan. Setelah reda, berjalan tertib menuju halaman Kantor Wali Nagari dan posko medis UPTD Puskesmas IV Koto.",
    lat: -0.3141,
    lng: 100.3601,
    radiusMeters: 150,
    evacRouteCoords: JSON.stringify([
      [-0.3141, 100.3601],
      [-0.3139, 100.3596],
      [-0.3137, 100.3592],
    ]),
    targetEvacName: "Halaman Kantor Wali Nagari & Posko Medis UPTD Puskesmas IV Koto",
  },
];

export const SEED_COMMUNITY_DIALOGS: CommunityDialogItem[] = [
  {
    id: "dlg-1",
    topic: "Pembersihan Drainase & Rambu Jalur Evakuasi Guguak Tinggi",
    authorName: "Bapak Syafrizal",
    authorRole: "Kepala Jorong Guguak Tinggi",
    jorong: "Jorong Guguak Tinggi",
    message:
      "Pasca hujan deras pekan lalu, warga mengusulkan gotong royong pembukaan sedimen di gorong-gorong jalan tani dan penambahan dua papan panah hijau reflektif di persimpangan menuju Masjid Jami'.",
    officialResponse:
      "Pemerintah Nagari bersama KSB dan Tim KKN-PPM UGM telah menjadwalkan gotong royong pada hari Ahad pukul 07.30 WIB serta menyiapkan 3 titik papan rambu evakuasi tahan cuaca.",
    status: "DITINDAKLANJUTI",
    createdAt: "2026-12-10T08:30:00.000Z",
  },
  {
    id: "dlg-2",
    topic: "Penguatan Vegetasi Penahan Tebing di Akses Jembatan Gantung",
    authorName: "Ibu Nurlaili",
    authorRole: "Perwakilan Bundo Kanduang",
    jorong: "Jorong Guguak Randah",
    message:
      "Kami menyarankan penanaman akar wangi dan bambu petung di sisi tebing tanah agar lebih kokoh menahan erosi hujan sekaligus mempercantik jalur menuju Jembatan Gantung Bukittinggi.",
    officialResponse:
      "Usulan sangat baik dan sejalan dengan program Tani Lestari. Bibit penahan erosi sedang dikoordinasikan bersama kelompok tani dan penyuluh pertanian Kecamatan IV Koto.",
    status: "TERBUKA",
    createdAt: "2026-12-12T13:10:00.000Z",
  },
  {
    id: "dlg-3",
    topic: "Simulasi Evakuasi Gempa Bersama di Pasar Pakan Sinayan",
    authorName: "Uda Hendri",
    authorRole: "Pengurus Pasar & KSB",
    jorong: "Jorong Pakan Sinayan",
    message:
      "Pada hari pekan Senin pengunjung pasar cukup padat. Mohon penandaan ulang jalur bebas parkir menuju halaman Kantor Wali Nagari dan posko IGD UPTD Puskesmas IV Koto.",
    officialResponse:
      "Telah dilaksanakan pengecatan garis akses darurat bersama Polsek IV Koto dan pengurus pasar. Sosialisasi rutin diumumkan setiap pagi hari pekan melalui pengeras suara.",
    status: "TERLAKSANA",
    createdAt: "2026-12-04T09:00:00.000Z",
  },
];

export const SEED_AGRO_ZONES: AgroZoneItem[] = [
  {
    id: "agro-kopi",
    slug: "zona-kopi-arabika-singgalang",
    name: "Zona Kopi Arabika Lereng Singgalang",
    commodity: "Kopi Arabika Specialty (Typica / Sigarar Utang)",
    jorong: "Jorong Guguak Tinggi",
    elevationMin: 960,
    elevationMax: 1120,
    centerLat: -0.3182,
    centerLng: 100.3548,
    areaHectares: 18.5,
    soilType: "Andosol Vulkanik Gelap",
    soilPh: 5.6,
    organicMatter: 4.8,
    rainfallOptimal: "2.000 – 2.800 mm/tahun",
    slopeDeg: 18,
    polygonCoords: JSON.stringify([
      [-0.3169, 100.3536],
      [-0.3168, 100.3558],
      [-0.3194, 100.3562],
      [-0.3196, 100.3537],
    ]),
    spacingRowCm: 250,
    spacingColCm: 200,
    yieldPerPlantKg: 2.4,
    pricePerKg: 28000,
    costPerHa: 18500000,
    cycleDays: 270,
    description:
      "Lahan vulkanik sejuk berdrainase sangat baik di lereng atas Jorong Guguak Tinggi. Naungan pohon lamtoro dan suhu malam pegunungan membentuk karakter cita rasa kopi Arabika manis-rempah yang menjadi bahan baku unggulan Kelompok Tani Kopi Guguak Tinggi.",
    pestsJson: JSON.stringify([
      {
        name: "Penggerek Buah Kopi (Hypothenemus hampei)",
        type: "Hama",
        symptom: "Lubang kecil di ujung buah kopi muda hingga buah hitam dan gugur.",
        ecoControl: "Petik sanitasi (lelesan), perangkap atraktan etanol, serta jamur hayati Beauveria bassiana 5g/L.",
      },
      {
        name: "Karat Daun Kopi (Hemileia vastatrix)",
        type: "Penyakit",
        symptom: "Bercak kuning-oranye berserbuk pada permukaan bawah daun.",
        ecoControl: "Atur naungan 40–50%, pemangkasan bentuk, dan semprot POC + Trichoderma sp. tiap 3 minggu.",
      },
    ] satisfies AgroPestGuide[]),
    phasesJson: JSON.stringify([
      {
        phase: 1,
        title: "Pengolahan Lahan & Pembibitan",
        dayRange: "Hari 0 – 60",
        summary: "Pembuatan rorak/terasering penahan erosi, penanaman pohon pelindung, dan pembibitan varietas unggul bersertifikat.",
        actions: [
          "Gali lubang tanam 60×60×60 cm dengan jarak 2,5 × 2 m",
          "Campur tanah atas dengan kompos matang 15 kg/lubang & kapur dolomit bila pH < 5,5",
          "Biarkan lubang terbuka 3–4 minggu agar aerasi dan sinar matahari optimal",
        ],
        pocTip: "Siramkan POC dekomposer lokal 200 ml/lubang 7 hari sebelum tanam.",
      },
      {
        phase: 2,
        title: "Penanaman & Pertumbuhan Vegetatif",
        dayRange: "Hari 61 – 145",
        summary: "Penanaman bibit pada awal musim hujan, pemasangan mulsa daun kering, dan penguatan perakaran dengan mikoriza.",
        actions: [
          "Lepas polybag hati-hati tanpa merusak bola akar",
          "Berikan mulsa setebal 5–8 cm di sekeliling pangkal batang",
          "Lakukan penyiangan piringan rutin dan pemangkasan tunas air",
        ],
        pocTip: "Aplikasi POC vegetatif (tinggi nitrogen alami dari daun gamal/lamtoro) 1:15 tiap 2 minggu.",
      },
      {
        phase: 3,
        title: "Pembungaan, Pembuahan & Pengendalian Hama",
        dayRange: "Hari 146 – 225",
        summary: "Fase pembentukan bunga putih, pembesaran dompolan ceri kopi, serta pengawalan hama PBKo secara hayati.",
        actions: [
          "Pasang perangkap botol atraktan sebanyak 24 titik per hektar",
          "Tambahkan pupuk organik kaya Kalium (kulit pisang/abu sekam fermentasi)",
          "Jaga kebersihan rorak untuk menyimpan kelembapan tanah saat musim kemarau",
        ],
        pocTip: "Semprotkan POC generatif (tinggi K & P) ke kanopi daun pagi hari pukul 06.30–08.30 WIB.",
      },
      {
        phase: 4,
        title: "Panen & Pengolahan Pascapanen (Hilirisasi UMKM)",
        dayRange: "Hari 226 – 270+",
        summary: "Panen selektif petik merah, fermentasi terukur, penjemuran para-para hingga kadar air 11–12%, dan sangrai kemasan UMKM.",
        actions: [
          "Petik hanya buah merah penuh agar skor cita rasa maksimal",
          "Cuci, rambang, dan pulping dalam 12 jam setelah panen",
          "Jemur di para-para beratap hingga kering merata lalu sangrai & kemas 200g",
        ],
        pocTip: "Limbah kulit ceri kopi (cascara) dapat diolah ulang menjadi kompos & bahan baku POC siklus berikutnya.",
        hilirisasiLinkLabel: "Lihat Kopi Bubuk Lereng Singgalang di Etalase UMKM",
      },
    ] satisfies AgroPhaseGuide[]),
    linkedUmkmSlug: "kopi-bubuk-lereng-singgalang",
  },
  {
    id: "agro-horti",
    slug: "zona-hortikultura-dataran-tinggi",
    name: "Zona Hortikultura Sayuran Dataran Tinggi",
    commodity: "Cabai Merah Keriting & Sayuran Organik",
    jorong: "Jorong Guguak Tinggi",
    elevationMin: 935,
    elevationMax: 975,
    centerLat: -0.3159,
    centerLng: 100.3547,
    areaHectares: 12.0,
    soilType: "Andosol Lempung Berpasir",
    soilPh: 6.0,
    organicMatter: 4.2,
    rainfallOptimal: "1.500 – 2.200 mm/tahun",
    slopeDeg: 10,
    polygonCoords: JSON.stringify([
      [-0.3149, 100.3538],
      [-0.3149, 100.3558],
      [-0.3168, 100.3556],
      [-0.3167, 100.3536],
    ]),
    spacingRowCm: 70,
    spacingColCm: 50,
    yieldPerPlantKg: 0.9,
    pricePerKg: 34000,
    costPerHa: 42000000,
    cycleDays: 120,
    description:
      "Lahan produktif hortikultura dataran tinggi pemasok pasar rakyat Pakan Sinayan dan Bukittinggi. Cocok untuk budidaya cabai keriting, tomat, buncis, serta sawi organik berdaya saing tinggi.",
    pestsJson: JSON.stringify([
      {
        name: "Trips & Kutu Kebul (Bemisia tabaci)",
        type: "Hama",
        symptom: "Daun muda mengeriting ke atas dan berwarna keperakan.",
        ecoControl: "Pasang perangkap likat kuning (yellow sticky trap) & semprot pestisida nabati ekstrak mimba/bawang putih.",
      },
      {
        name: "Layu Fusarium & Antraknosa (Patek)",
        type: "Penyakit",
        symptom: "Buah berbercak cekung kehitaman saat kelembapan tinggi.",
        ecoControl: "Rotasi tanaman, drainase bedengan tinggi 35 cm, dan aplikasi Trichoderma harzianum di zona akar.",
      },
    ] satisfies AgroPestGuide[]),
    phasesJson: JSON.stringify([
      {
        phase: 1,
        title: "Pengolahan Bedengan & Pembibitan",
        dayRange: "Hari 0 – 28",
        summary: "Pembuatan bedengan tinggi untuk mencegah genangan air, pengapuran dolomit sesuai pH, dan penyemaian baki semai steril.",
        actions: [
          "Olah tanah sedalam 30 cm dan bentuk bedengan lebar 110 cm tinggi 35 cm",
          "Taburkan pupuk kandang fermentasi 20 ton/ha & dolomit bila pH < 5,8",
          "Semai benih di media kompos + sekam bakar (1:1) selama 25–28 hari",
        ],
        pocTip: "Rendam benih 30 menit dengan larutan POC hangat encer (1:50) untuk memacu daya kecambah.",
      },
      {
        phase: 2,
        title: "Pindah Tanam & Vegetatif",
        dayRange: "Hari 29 – 60",
        summary: "Penanaman sore hari agar bibit tidak stres, pemasangan ajir bambu, dan perangsangan tunas hijau sehat.",
        actions: [
          "Pindah tanam jarak 70 × 50 cm saat bibit memiliki 4–5 daun sejati",
          "Pasang ajir bambu setinggi 120 cm sebelum akar menyebar lebar",
          "Tanam bunga kenikir/marigold di pinggir bedengan sebagai refugia serangga baik",
        ],
        pocTip: "Kocor pangkal batang dengan POC vegetatif 200 ml/tanaman tiap 7 hari sekali.",
      },
      {
        phase: 3,
        title: "Pembungaan & Pengisian Buah",
        dayRange: "Hari 61 – 95",
        summary: "Masa kritis pembentukan bunga dan pematangan buah dengan pengendalian hama nabati teratur.",
        actions: [
          "Lakukan perempelan tunas samping di bawah cabang Y",
          "Pantau perangkap likat kuning dua kali seminggu",
          "Jaga kelembapan tanah konsisten namun tidak tergenang",
        ],
        pocTip: "Aplikasi POC kaya Kalium & Kalsium (kulit telur + bonggol pisang fermentasi) untuk mencegah kerontokan bunga.",
      },
      {
        phase: 4,
        title: "Panen Bertahap & Hilirisasi Sambal/Sayur",
        dayRange: "Hari 96 – 120",
        summary: "Pemetikan pagi hari pada kematangan 85–90%, sortasi mutu segar, dan pengolahan menjadi sambal lado & kemasan pasar.",
        actions: [
          "Petik cabai dengan tangkainya pada pagi hari agar kesegaran bertahan lebih lama",
          "Pisahkan grade A (pasar segar) dan grade B (bahan olahan keripik balado/sambal)",
          "Pasarkan langsung ke Paguyuban Pakan Sinayan dan etalase UMKM Nagari",
        ],
        pocTip: "Segera cacah sisa daun sehat untuk dijadikan bahan dasar kompos pascapanen.",
        hilirisasiLinkLabel: "Lihat Olahan Cabai & Balado di Etalase UMKM",
      },
    ] satisfies AgroPhaseGuide[]),
    linkedUmkmSlug: "sambal-lado-hijau-sayur-organik-sarojo",
  },
  {
    id: "agro-padi",
    slug: "zona-padi-sawah-irigasi",
    name: "Zona Padi Sawah Irigasi Berundak",
    commodity: "Padi Sawah Lokal Agam (Anak Daro / Cisokan)",
    jorong: "Jorong Guguak Randah",
    elevationMin: 910,
    elevationMax: 940,
    centerLat: -0.3127,
    centerLng: 100.3607,
    areaHectares: 24.0,
    soilType: "Lempung Berliat Aluvial-Vulkanik",
    soilPh: 6.2,
    organicMatter: 3.6,
    rainfallOptimal: "1.800 – 2.500 mm/tahun",
    slopeDeg: 4,
    polygonCoords: JSON.stringify([
      [-0.3118, 100.3598],
      [-0.3118, 100.3619],
      [-0.3137, 100.3621],
      [-0.3136, 100.3599],
    ]),
    spacingRowCm: 25,
    spacingColCm: 25,
    yieldPerPlantKg: 0.042,
    pricePerKg: 7200,
    costPerHa: 14000000,
    cycleDays: 115,
    description:
      "Hamparan sawah irigasi berundak yang membentuk lanskap khas Jalur Trekking Sawah Guguak Tabek Sarojo sekaligus penopang ketahanan pangan beras pera pulen khas Kabupaten Agam.",
    pestsJson: JSON.stringify([
      {
        name: "Wereng Batang Cokelat",
        type: "Hama",
        symptom: "Rumpun padi mengering melingkar (hopperburn) pada pangkal batang.",
        ecoControl: "Terapkan tanam jajar legowo agar sirkulasi udara baik & lindungi laba-laba sawah sebagai predator alami.",
      },
      {
        name: "Blast Daun & Leher Malai",
        type: "Penyakit",
        symptom: "Bercak belah ketupat abu-abu di daun dan malai patah kering.",
        ecoControl: "Hindari pemupukan nitrogen berlebih, gunakan jarak lega, dan semprot hayati Pseudomonas fluorescens.",
      },
    ] satisfies AgroPestGuide[]),
    phasesJson: JSON.stringify([
      {
        phase: 1,
        title: "Pengolahan Tanah & Persemaian",
        dayRange: "Hari 0 – 20",
        summary: "Pembajakan, perataan lumpur, pembenaman jerami terfermentasi, dan penyemaian benih bernas hasil seleksi air garam.",
        actions: [
          "Rendam benih di air larutan garam 3% — buang benih mengapung",
          "Lakukan pembajakan dan perataan agar kedalaman air irigasi seragam",
          "Taburkan kompos jerami matang untuk meningkatkan bahan organik sawah",
        ],
        pocTip: "Aplikasikan dekomposer POC pada jerami 14 hari sebelum tanam agar tidak memicu gas metana/busuk akar.",
      },
      {
        phase: 2,
        title: "Tanam Pindah & Anakan Maksimal",
        dayRange: "Hari 21 – 55",
        summary: "Penerapan sistem Jajar Legowo 2:1 / jarak 25×25 cm dengan pengairan macak-macak hemat air.",
        actions: [
          "Tanam bibit muda usia 15–18 hari, 2 batang per lubang dangkal",
          "Lakukan pengairan berselang (intermittent) agar akar lebih kuat bernapas",
          "Penyiangan menggunakan gasrok mekanis pada hari ke-20 dan ke-35",
        ],
        pocTip: "Semprotkan POC urin kelinci/fermentasi daun hijau setiap 12 hari selama masa anakan.",
      },
      {
        phase: 3,
        title: "Bunting, Berbunga & Pengisian Gabah",
        dayRange: "Hari 56 – 95",
        summary: "Pengawalan air teratur, penguatan dinding batang, dan pengendalian burung secara ramah lingkungan.",
        actions: [
          "Pertahankan air macak-macak 2–3 cm selama fase keluar malai",
          "Gunakan jaring pengaman atau bunyi-bunyian tradisional di tepi pematang",
          "Perkuat ketahanan malai dengan ekstrak abu sekam kaya silika & kalium",
        ],
        pocTip: "Tambahkan POC kaya silika/kalium pada usia 60 HST untuk bobot gabah bernas optimal.",
      },
      {
        phase: 4,
        title: "Panen & Penggilingan Beras Bermutu",
        dayRange: "Hari 96 – 115",
        summary: "Panen saat 90% malai menguning keemasan, perontokan segera, pengeringan kadar air 14%, dan pengemasan beras lokal.",
        actions: [
          "Keringkan sawah 10 hari sebelum panen untuk memudahkan pemotongan",
          "Rontokkan gabah di atas terpal bersih agar kehilangan hasil minimal",
          "Jemur merata dan giling sesuai kebutuhan agar aroma beras lokal terjaga",
        ],
        pocTip: "Kembalikan sekam dan jerami ke lahan sebagai mulsa & bahan organik musim tanam berikutnya.",
      },
    ] satisfies AgroPhaseGuide[]),
    linkedUmkmSlug: "gula-semut-aren-jahe-merah-sarojo",
  },
  {
    id: "agro-poc",
    slug: "zona-demplot-poc-ubi-kayu",
    name: "Zona Demplot Pupuk Organik Cair & Ubi Kayu Dakak-Dakak",
    commodity: "Ubi Kayu Mentega & Jahe Merah Organik",
    jorong: "Jorong Pakan Sinayan",
    elevationMin: 920,
    elevationMax: 945,
    centerLat: -0.3149,
    centerLng: 100.3581,
    areaHectares: 8.5,
    soilType: "Lempung Gembur Andosol",
    soilPh: 5.9,
    organicMatter: 4.5,
    rainfallOptimal: "1.400 – 2.200 mm/tahun",
    slopeDeg: 7,
    polygonCoords: JSON.stringify([
      [-0.3143, 100.3572],
      [-0.3142, 100.3589],
      [-0.3156, 100.3591],
      [-0.3157, 100.3573],
    ]),
    spacingRowCm: 100,
    spacingColCm: 80,
    yieldPerPlantKg: 4.5,
    pricePerKg: 5500,
    costPerHa: 12000000,
    cycleDays: 210,
    description:
      "Percontohan pertanian sirkular bersama warga dan KKN-PPM UGM yang mengolah limbah dapur pasar Pakan Sinayan menjadi Pupuk Organik Cair (POC) untuk menyuburkan ubi kayu mentega bahan baku utama Dakak-Dakak dan Keripik Balado.",
    pestsJson: JSON.stringify([
      {
        name: "Tungau Merah (Tetranychus sp.)",
        type: "Hama",
        symptom: "Bercak kuning halus pada permukaan daun tua saat cuaca kering.",
        ecoControl: "Siram kabut air bersih di pagi hari dan semprot larutan sabun kalium nabati dosis rendah.",
      },
      {
        name: "Busuk Umbi Bakteri",
        type: "Penyakit",
        symptom: "Pangkal batang melunak dan berbau tidak sedap bila tanah becek.",
        ecoControl: "Pastikan guludan tinggi 40 cm, tidak tergenang, dan berikan kompos hayati Trichoderma.",
      },
    ] satisfies AgroPestGuide[]),
    phasesJson: JSON.stringify([
      {
        phase: 1,
        title: "Fermentasi POC & Persiapan Guludan",
        dayRange: "Hari 0 – 21",
        summary: "Pengumpulan limbah sayur organik Pasar Pakan Sinayan untuk fermentasi POC 14 hari bersamaan pembuatan guludan gembur.",
        actions: [
          "Cacah limbah sayur & buah busuk, campur molase/gula aren + air cucian beras",
          "Fermentasi tertutup anaerob selama 14 hari hingga beraroma tape segar",
          "Bentuk guludan tinggi 40 cm agar umbi ubi kayu berkembang besar dan lurus",
        ],
        pocTip: "POC siap pakai ditandai aroma asam-manis segar (bukan bau busuk) dan pH 4,5–5,2.",
      },
      {
        phase: 2,
        title: "Stek Batang & Pertumbuhan Vegetatif",
        dayRange: "Hari 22 – 90",
        summary: "Penanaman stek batang sehat 25 cm miring 45° dan pemupukan daun organik untuk membentuk kanopi fotosintesis.",
        actions: [
          "Pilih stek bagian tengah batang induk sehat usia 8–10 bulan",
          "Lakukan penyulaman pada hari ke-14 bila ada stek gagal tumbuh",
          "Sisakan 2 tunas terkuat per rumpun agar energi fokus ke pembesaran umbi",
        ],
        pocTip: "Kocor POC 1:15 di sekitar pangkal guludan setiap 14 hari.",
      },
      {
        phase: 3,
        title: "Pembentukan & Pengisian Umbi Pati",
        dayRange: "Hari 91 – 175",
        summary: "Fase pembumbunan tanah dan peningkatan Kalium alami untuk menghasilkan tekstur ubi renyah saat digoreng.",
        actions: [
          "Bumbun kembali pangkal rumpun agar umbi tidak menyembul terkena sinar matahari",
          "Kurangi pemupukan Nitrogen berlebih dan tingkatkan Kalium abu sekam",
          "Jaga saluran drainase antar guludan bersih dari sumbatan daun",
        ],
        pocTip: "Aplikasi POC kulit pisang/sabut kelapa untuk kandungan pati padat dan gurih.",
      },
      {
        phase: 4,
        title: "Panen & Hilirisasi Dakak-Dakak UMKM",
        dayRange: "Hari 176 – 210",
        summary: "Panen ubi mentega segar pada usia 7–8 bulan dan pengiriman langsung ke dapur Dakak-Dakak & Keripik Balado Pakan Sinayan.",
        actions: [
          "Cabut hati-hati saat tanah agak lembap agar kulit umbi tidak memar",
          "Kupas, cuci bersih, dan proses dalam 24 jam agar rasa manis alami terjaga",
          "Kemas dakak-dakak dan keripik balado kedap udara dengan label resmi nagari",
        ],
        pocTip: "Kulit ubi kayu yang bersih dapat dicampur ke kompos atau pakan ternak terfermentasi.",
        hilirisasiLinkLabel: "Pesan Dakak-Dakak Simpang Pakan Sinayan",
      },
    ] satisfies AgroPhaseGuide[]),
    linkedUmkmSlug: "dakak-dakak-simpang-pakan-sinayan",
  },
];
