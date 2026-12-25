export * from "./pillars-seed-data";

export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type PinType = "UMKM" | "WISATA";
export type ReportStatus = "BARU" | "DITINJAU" | "SELESAI";

export interface JorongItem {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  headName: string;
  population: number;
  elevation: string;
  focusArea: string;
  description: string;
  highlights: string[];
  keyLandmarks: string[];
  lat: number;
  lng: number;
  imageUrl: string;
}

export interface UmkmProductItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  description: string;
  artisanName: string;
  jorong: string;
  address: string;
  whatsapp: string;
  lat: number;
  lng: number;
  imageUrl: string;
  featured: boolean;
  isAgroBased?: boolean;
  status: ApprovalStatus;
  createdAt: string;
}

export interface TourismSpotItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  jorong: string;
  description: string;
  fullStory: string;
  openHours: string;
  ticketInfo: string;
  address: string;
  contactWhatsapp: string;
  lat: number;
  lng: number;
  imageUrl: string;
  facilities: string[];
  highlights: string[];
  status: ApprovalStatus;
  createdAt: string;
}

export interface MapPinSubmissionItem {
  id: string;
  title: string;
  type: PinType;
  subCategory: string;
  jorong: string;
  description: string;
  address: string;
  whatsapp: string;
  priceOrTicket: string;
  submitterName: string;
  lat: number;
  lng: number;
  imageUrl: string;
  status: ApprovalStatus;
  reviewNote?: string | null;
  linkedSlug?: string | null;
  createdAt: string;
}

export interface PublicServiceItem {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  requirements: string[];
  processTime: string;
  fee: string;
  locationName: string;
  jorong: string;
  phone: string;
  openHours: string;
  lat: number;
  lng: number;
}

export interface EvacuationPointItem {
  id: string;
  name: string;
  jorong: string;
  hazardTypes: string[];
  capacity: number;
  elevation: string;
  facilities: string[];
  accessRoute: string;
  contactPerson: string;
  lat: number;
  lng: number;
  status: string;
}

export interface CitizenReportItem {
  id: string;
  reporterName: string;
  phone: string;
  jorong: string;
  category: string;
  locationDetail: string;
  description: string;
  imageUrl?: string | null;
  lat?: number | null;
  lng?: number | null;
  status: ReportStatus;
  createdAt: string;
}

export const NAGARI_COORDS = {
  lat: -0.3138,
  lng: 100.3595,
};

export const JORONG_LIST = [
  "Jorong Guguak Randah",
  "Jorong Guguak Tinggi",
  "Jorong Pakan Sinayan",
] as const;

export const UMKM_CATEGORIES = [
  "Perhiasan & Kerajinan Emas",
  "Sulaman & Bordir Adat",
  "Kuliner Khas & Oleh-Oleh",
  "Pertanian & Olahan",
] as const;

export const TOURISM_CATEGORIES = [
  "Wisata Alam & Panorama",
  "Eduwisata Budaya & Kerajinan",
  "Agrowisata & Kebun Edukasi",
  "Wisata Kuliner & Pasar",
] as const;

export const SEED_JORONGS: JorongItem[] = [
  {
    id: "jorong-guguak-randah",
    slug: "guguak-randah",
    name: "Jorong Guguak Randah",
    subtitle: "Pusat Pendidikan, Pemukiman Adat & Pintu Akses Utama",
    headName: "Bapak Hendra Putra (Kepala Jorong)",
    population: 1480,
    elevation: "915 mdpl",
    focusArea: "Pendidikan, Pemukiman Adat, Sulaman & Akses Bukittinggi",
    description:
      "Jorong Guguak Randah merupakan gerbang awal Nagari Guguak Tabek Sarojo yang berbatasan langsung dengan jalur penghubung menuju Kota Bukittinggi. Kawasan ini menjadi pusat pendidikan nagari dengan keberadaan SD Negeri 13 Guguk Randah dan MA Swasta Terpadu Guguak Randah, sekaligus ruang hidup tradisi sulaman benang emas dan rumah adat Minangkabau.",
    highlights: [
      "Akses utama Jembatan Gantung menuju Kota Bukittinggi",
      "Klaster pendidikan dasar hingga madrasah aliyah terpadu",
      "Sentra rumah sulaman Bundo Kanduang dan jahit Baju Kuruang Basiba",
      "Kawasan permukiman adat yang terhubung dengan surau dan balai adat",
    ],
    keyLandmarks: [
      "SD Negeri 13 Guguk Randah",
      "MA Swasta Terpadu Guguak Randah",
      "Jembatan Gantung Guguak Tabek Sarojo – Bukittinggi",
      "Balai Adat & Rumah Sulaman Guguak Randah",
    ],
    lat: -0.3112,
    lng: 100.3622,
    imageUrl: "/images/jembatan-gantung.jpg",
  },
  {
    id: "jorong-guguak-tinggi",
    slug: "guguak-tinggi",
    name: "Jorong Guguak Tinggi",
    subtitle: "Dataran Tinggi, Pertanian Hortikultura & Sentra Perajin Emas",
    headName: "Bapak Syafrizal (Kepala Jorong)",
    population: 1324,
    elevation: "955 mdpl",
    focusArea: "Sentra Perajin Emas, Hortikultura & Panorama Gunung Singgalang",
    description:
      "Terletak di kontur perbukitan yang sejuk dengan hamparan sawah berundak menghadap megahnya Gunung Singgalang, Jorong Guguak Tinggi adalah jantung keahlian tukang emas tradisional yang diwariskan lintas generasi. Di sisi lain, lahan suburnya menopang komoditas hortikultura, kopi lereng Singgalang, serta jalur trekking alam yang menenangkan.",
    highlights: [
      "Bengkel perajin emas tradisional berteknik tempa & ukiran Minang",
      "Hamparan sawah terasering dengan latar langsung Gunung Singgalang",
      "Sentra kopi bubuk lereng Singgalang, aren, dan sayuran dataran tinggi",
      "Kawasan elevasi tinggi yang strategis sebagai titik evakuasi aman",
    ],
    keyLandmarks: [
      "Sentra Bengkel Perajin Emas Guguak Tinggi",
      "Jalur Trekking Sawah & Panorama Singgalang",
      "Kebun Kopi & Hortikultura Lereng Guguak",
      "Masjid Jami' Guguak Tinggi",
    ],
    lat: -0.3168,
    lng: 100.3562,
    imageUrl: "/images/wisata-sawah-singgalang.jpg",
  },
  {
    id: "jorong-pakan-sinayan",
    slug: "pakan-sinayan",
    name: "Jorong Pakan Sinayan",
    subtitle: "Pusat Pasar Nagari, Niaga Emas, Kuliner & Layanan Kesehatan",
    headName: "Bapak Zulkifli Dt. Rajo Endah (Kepala Jorong)",
    population: 1440,
    elevation: "925 mdpl",
    focusArea: "Pasar Rakyat, Perdagangan Emas, Kuliner Khas & UPTD Puskesmas IV Koto",
    description:
      "Jorong Pakan Sinayan merupakan urat nadi perekonomian dan pelayanan publik Kecamatan IV Koto di Nagari Guguak Tabek Sarojo. Selain dikenal dengan pasar rakyatnya yang ramai, kuliner legendaris dakak-dakak simpang, dan kios emas tradisional, jorong ini juga menjadi lokasi Kantor Wali Nagari, SD Negeri 08 Pakan Sinayan, serta UPTD Puskesmas IV Koto.",
    highlights: [
      "Pusat transaksi Pasar Pakan Sinayan dan etalase kerajinan emas",
      "Sentra kuliner khas dakak-dakak, keripik balado, dan jajanan nagari",
      "Lokasi UPTD Puskesmas IV Koto dengan layanan IGD 24 jam",
      "Kantor Wali Nagari dan pusat layanan administrasi warga",
    ],
    keyLandmarks: [
      "Pasar Rakyat Pakan Sinayan",
      "UPTD Puskesmas IV Koto",
      "SD Negeri 08 Pakan Sinayan",
      "Kantor Wali Nagari Guguak Tabek Sarojo",
    ],
    lat: -0.3138,
    lng: 100.3595,
    imageUrl: "/images/pakan-sinayan.jpg",
  },
];

export const SEED_UMKM_PRODUCTS: UmkmProductItem[] = [
  {
    id: "umkm-1",
    slug: "cincin-liontin-emas-ukiran-pucuak-rabuang",
    name: "Cincin & Liontin Emas Ukiran Pucuak Rabuang",
    category: "Perhiasan & Kerajinan Emas",
    price: 2850000,
    unit: "gram / custom desain",
    description:
      "Perhiasan emas kadar 22–24 karat hasil tempa tangan langsung perajin generasi ketiga Guguak Tabek Sarojo. Mengusung motif ukiran klasik Pucuak Rabuang dan Aka Cino khas Minangkabau, tersedia layanan pesanan khusus mahar pernikahan maupun perbaikan perhiasan dengan surat kadar resmi.",
    artisanName: "Bengkel Emas Sutan Marajo",
    jorong: "Jorong Guguak Tinggi",
    address: "Jl. Raya Guguak Tinggi No. 14, Nagari Guguak Tabek Sarojo",
    whatsapp: "6281267401101",
    lat: -0.3161,
    lng: 100.3568,
    imageUrl: "/images/perajin-emas.jpg",
    featured: true,
    status: "APPROVED",
    createdAt: "2026-10-01T08:00:00.000Z",
  },
  {
    id: "umkm-2",
    slug: "selendang-sulam-benang-emas-guguak",
    name: "Selendang Sulam Benang Emas Guguak",
    category: "Sulaman & Bordir Adat",
    price: 650000,
    unit: "helai",
    description:
      "Selendang adat Minangkabau yang disulam tangan menggunakan benang emas berkualitas tinggi di atas kain beludru dan sutra hijau zamrud serta merah marawa. Setiap helai dikerjakan teliti oleh ibu-ibu Bundo Kanduang selama 10–14 hari kerja untuk acara baralek dan seremoni adat.",
    artisanName: "Kelompok Sulaman Bundo Kanduang Sarojo",
    jorong: "Jorong Guguak Randah",
    address: "Korong Balai Adat, Jorong Guguak Randah",
    whatsapp: "6281374208812",
    lat: -0.3116,
    lng: 100.3614,
    imageUrl: "/images/sulaman-minang.jpg",
    featured: true,
    status: "APPROVED",
    createdAt: "2026-10-02T08:00:00.000Z",
  },
  {
    id: "umkm-3",
    slug: "dakak-dakak-simpang-pakan-sinayan",
    name: "Dakak-Dakak Simpang Pakan Sinayan",
    category: "Kuliner Khas & Oleh-Oleh",
    price: 25000,
    unit: "bungkus 250g",
    description:
      "Camilan renyah legendaris berbahan ubi kayu pilihan dataran tinggi Agam yang dipotong dadu halus dan dibumbui kunyit, bawang putih, serta daun seledri segar. Digoreng setiap pagi dengan minyak bersih sehingga gurih alami tanpa pengawet, cocok sebagai buah tangan khas IV Koto.",
    artisanName: "Dapur Dakak-Dakak Mak Etek",
    jorong: "Jorong Pakan Sinayan",
    address: "Simpang Pasar Pakan Sinayan, Guguak Tabek Sarojo",
    whatsapp: "6285274119023",
    lat: -0.3136,
    lng: 100.3599,
    imageUrl: "/images/kuliner-pakan-sinayan.jpg",
    featured: true,
    isAgroBased: true,
    status: "APPROVED",
    createdAt: "2026-10-03T08:00:00.000Z",
  },
  {
    id: "umkm-4",
    slug: "keripik-balado-pedas-manis-sarojo",
    name: "Keripik Balado Pedas Manis Bukik Sarojo",
    category: "Kuliner Khas & Oleh-Oleh",
    price: 32000,
    unit: "bungkus 300g",
    description:
      "Irisan tipis singkong mentega yang digoreng garing lalu dibalut sambal lado merah giling segar dengan sentuhan gula aren asli. Rasanya seimbang antara pedas hangat, manis gurih, dan aroma daun jeruk purut yang menggugah selera.",
    artisanName: "Kios Oleh-Oleh Uni Laila",
    jorong: "Jorong Pakan Sinayan",
    address: "Deretan Kios Pasar Pakan Sinayan Blok B No. 4",
    whatsapp: "6282170334510",
    lat: -0.3141,
    lng: 100.3591,
    imageUrl: "/images/kuliner-pakan-sinayan.jpg",
    featured: false,
    isAgroBased: true,
    status: "APPROVED",
    createdAt: "2026-10-04T08:00:00.000Z",
  },
  {
    id: "umkm-5",
    slug: "kopi-bubuk-lereng-singgalang",
    name: "Kopi Bubuk Lereng Singgalang (Medium-Dark)",
    category: "Pertanian & Olahan",
    price: 45000,
    unit: "kemasan 200g",
    description:
      "Biji kopi Arabika dan Robusta petik merah dari kebun rakyat ketinggian 950–1.100 mdpl di lereng Gunung Singgalang. Disangrai tradisional dalam skala kecil menghasilkan aroma cokelat gelap, rempah halus, dan keasaman lembut khas dataran tinggi Agam.",
    artisanName: "Kelompok Tani Kopi Guguak Tinggi",
    jorong: "Jorong Guguak Tinggi",
    address: "Jl. Sawah Baru, Jorong Guguak Tinggi",
    whatsapp: "6281266198234",
    lat: -0.3175,
    lng: 100.3555,
    imageUrl: "/images/wisata-sawah-singgalang.jpg",
    featured: true,
    isAgroBased: true,
    status: "APPROVED",
    createdAt: "2026-10-05T08:00:00.000Z",
  },
  {
    id: "umkm-6",
    slug: "baju-kuruang-basiba-bordir-halus",
    name: "Baju Kuruang Basiba Bordir Halus",
    category: "Sulaman & Bordir Adat",
    price: 485000,
    unit: "setel",
    description:
      "Busana tradisional perempuan Minangkabau berpotongan longgar elegan dengan detail kikiek dan siba yang rapi, dihiasi bordir motif kaluak paku dan bunga tabek di bagian ujung lengan serta bawah baju. Tersedia ukuran S hingga XXL serta layanan jahit sesuai ukuran.",
    artisanName: "Rumah Bordir & Jahit Sarojo",
    jorong: "Jorong Guguak Randah",
    address: "Dekat SDN 13 Guguk Randah, Guguak Tabek Sarojo",
    whatsapp: "6281363890045",
    lat: -0.3119,
    lng: 100.3627,
    imageUrl: "/images/baju-kuruang.jpg",
    featured: true,
    status: "APPROVED",
    createdAt: "2026-10-06T08:00:00.000Z",
  },
  {
    id: "umkm-7",
    slug: "gelang-subang-emas-tempa-minang",
    name: "Gelang Rantai & Subang Emas Tempa Minang",
    category: "Perhiasan & Kerajinan Emas",
    price: 4200000,
    unit: "pasang / custom",
    description:
      "Karya adiluhung perajin emas Pakan Sinayan berupa gelang rantai halus dan subang tradisional bermotif sirih gadang. Cocok untuk koleksi pusaka keluarga, seserahan, maupun cenderamata bernilai investasi tinggi dengan pengerjaan presisi manual.",
    artisanName: "Galeri Emas Dt. Bandaro",
    jorong: "Jorong Pakan Sinayan",
    address: "Jl. Utama Pakan Sinayan No. 9, Guguak Tabek Sarojo",
    whatsapp: "6281275049911",
    lat: -0.3133,
    lng: 100.3588,
    imageUrl: "/images/perajin-emas.jpg",
    featured: false,
    status: "APPROVED",
    createdAt: "2026-10-07T08:00:00.000Z",
  },
  {
    id: "umkm-8",
    slug: "gula-semut-aren-jahe-merah-sarojo",
    name: "Gula Semut Aren & Jahe Merah Instan",
    category: "Pertanian & Olahan",
    price: 38000,
    unit: "pouch 250g",
    description:
      "Minuman herbal hangat hasil olahan nira aren murni dan sari jahe merah petani Jorong Guguak Tinggi tanpa tambahan pemanis buatan. Praktis diseduh untuk menjaga stamina harian di udara sejuk pegunungan Bukik Barisan.",
    artisanName: "UMKM Tani Mandiri Guguak",
    jorong: "Jorong Guguak Tinggi",
    address: "Jl. Ladang Padi No. 3, Jorong Guguak Tinggi",
    whatsapp: "6285364123378",
    lat: -0.3169,
    lng: 100.3574,
    imageUrl: "/images/pakan-sinayan.jpg",
    featured: false,
    isAgroBased: true,
    status: "APPROVED",
    createdAt: "2026-10-08T08:00:00.000Z",
  },
  {
    id: "umkm-9",
    slug: "mukena-sulam-kerancang-khas-agam",
    name: "Mukena Sulam Kerancang Halus Guguak",
    category: "Sulaman & Bordir Adat",
    price: 780000,
    unit: "set lengkap tas",
    description:
      "Mukena katun sutra sejuk dengan pinggiran sulam kerancang berlubang rapi buatan tangan perajin perempuan Guguak Randah. Ringan dipakai, elegan untuk hantaran pernikahan maupun ibadah hari raya.",
    artisanName: "Sanggar Kerancang Uni Ros",
    jorong: "Jorong Guguak Randah",
    address: "Jl. Masjid Lama No. 11, Jorong Guguak Randah",
    whatsapp: "6281374982201",
    lat: -0.3108,
    lng: 100.3611,
    imageUrl: "/images/sulaman-minang.jpg",
    featured: false,
    status: "APPROVED",
    createdAt: "2026-10-09T08:00:00.000Z",
  },
  {
    id: "umkm-10",
    slug: "sambal-lado-hijau-sayur-organik-sarojo",
    name: "Sambal Lado Hijau & Sayur Organik Kemas Lereng Guguak",
    category: "Pertanian & Olahan",
    price: 35000,
    unit: "toples 200g",
    description:
      "Olahan cabai hijau keriting dan tomat segar hasil budidaya organik tanpa pestisida kimia di dataran tinggi Jorong Guguak Tinggi. Diproduksi higienis tanpa bahan pengawet sebagai hilirisasi panen petani nagari.",
    artisanName: "Kelompok Wanita Tani Harapan Guguak",
    jorong: "Jorong Guguak Tinggi",
    address: "Jl. Kebun Sayur No. 7, Jorong Guguak Tinggi",
    whatsapp: "6285364123378",
    lat: -0.3159,
    lng: 100.3548,
    imageUrl: "/images/pakan-sinayan.jpg",
    featured: false,
    isAgroBased: true,
    status: "APPROVED",
    createdAt: "2026-10-10T08:00:00.000Z",
  },
];

export const SEED_TOURISM_SPOTS: TourismSpotItem[] = [
  {
    id: "wisata-1",
    slug: "jembatan-gantung-guguak-tabek-sarojo-bukittinggi",
    name: "Jembatan Gantung Guguak Tabek Sarojo – Bukittinggi",
    category: "Wisata Alam & Panorama",
    jorong: "Jorong Guguak Randah",
    description:
      "Ikon penghubung strategis antara Nagari Guguak Tabek Sarojo dengan Kota Bukittinggi yang membentang di atas lembah hijau asri. Menjadi spot favorit menikmati kabut pagi, fotografi lanskap, dan pintu gerbang wisata menuju Kecamatan IV Koto.",
    fullStory:
      "Jembatan Gantung Guguak Tabek Sarojo bukan sekadar infrastruktur mobilitas harian warga menuju Bukittinggi, melainkan penanda geografis yang menyuguhkan panorama lembah tropis dan siluet perbukitan Agam dari ketinggian. Pada pagi hari antara pukul 06.30 hingga 09.00 WIB, cahaya matahari yang menembus kabut tipis menghadirkan suasana dramatis yang sangat digemari pejalan kaki, pesepeda, dan fotografer dokumenter.",
    openHours: "Terbuka 24 Jam (Terbaik 06.30 – 17.30 WIB)",
    ticketInfo: "Gratis · Parkir warga Rp 3.000 – Rp 5.000",
    address: "Perbatasan Jorong Guguak Randah – Akses Kota Bukittinggi",
    contactWhatsapp: "6281267401101",
    lat: -0.3097,
    lng: 100.3638,
    imageUrl: "/images/jembatan-gantung.jpg",
    facilities: [
      "Area parkir kendaraan roda dua",
      "Spot pandang lembah & fotografi pagi",
      "Warung kopi & jajanan warga sekitar",
      "Akses pejalan kaki menuju Kota Bukittinggi",
    ],
    highlights: [
      "Panorama lembah hijau & perbukitan Bukik Barisan",
      "Akses pintas pejalan kaki ke Bukittinggi",
      "Pengalaman golden hour terbaik di IV Koto",
    ],
    status: "APPROVED",
    createdAt: "2026-10-01T08:00:00.000Z",
  },
  {
    id: "wisata-2",
    slug: "wisata-edukasi-sentra-perajin-emas-sulaman-tradisional",
    name: "Wisata Edukasi Sentra Perajin Emas & Sulaman Tradisional",
    category: "Eduwisata Budaya & Kerajinan",
    jorong: "Jorong Guguak Tinggi",
    description:
      "Pengalaman belajar langsung di bengkel tukang emas tradisional dan sanggar sulaman benang emas Nagari Guguak Tabek Sarojo. Pengunjung dapat menyaksikan proses peleburan, penempaan ukiran Minang, hingga teknik menyulam kain adat.",
    fullStory:
      "Nagari Guguak Tabek Sarojo memiliki reputasi historis sebagai salah satu basis perajin emas terampil di Kabupaten Agam. Melalui paket eduwisata yang dikelola bersama Pokdarwis dan kelompok perajin, wisatawan, pelajar, dan peneliti budaya diajak menyusuri bengkel keluarga untuk mengenal alat tradisional seperti ububan, cetakan ukir, serta duduk bersama Bundo Kanduang mencoba jahitan sulam benang emas di pemidangan kayu.",
    openHours: "Senin – Sabtu, 09.00 – 16.30 WIB (Reservasi disarankan)",
    ticketInfo: "Paket Eduwisata mulai Rp 35.000/orang (termasuk suguhan kopi/teh)",
    address: "Korong Sentra Perajin, Jorong Guguak Tinggi & Guguak Randah",
    contactWhatsapp: "6281374208812",
    lat: -0.3162,
    lng: 100.3569,
    imageUrl: "/images/perajin-emas.jpg",
    facilities: [
      "Pemandu lokal Pokdarwis berbahasa Indonesia & Minang",
      "Demo langsung penempaan emas & sulam pemidangan",
      "Galeri belanja produk UMKM langsung dari perajin",
      "Mushola dan ruang istirahat tamu",
    ],
    highlights: [
      "Workshop mini sulam benang emas untuk pengunjung",
      "Kisah sejarah perajin emas Nagari Guguak Tabek Sarojo",
      "Belanja cenderamata otentik tanpa perantara",
    ],
    status: "APPROVED",
    createdAt: "2026-10-02T08:00:00.000Z",
  },
  {
    id: "wisata-3",
    slug: "jalur-trekking-sawah-panorama-gunung-singgalang",
    name: "Jalur Trekking Sawah & Panorama Gunung Singgalang",
    category: "Wisata Alam & Panorama",
    jorong: "Jorong Guguak Tinggi",
    description:
      "Rute jalan kaki santai sejauh ±3,2 km melintasi pematang sawah berundak, aliran irigasi jernih, kebun kopi rakyat, dan sudut pandang terbuka menuju gagahnya Gunung Singgalang serta Gunung Marapi di kejauhan.",
    fullStory:
      "Bagi pencinta wisata alam tenang dan fotografi pedesaan, Jalur Trekking Sawah Guguak Tinggi menawarkan udara sejuk 950 mdpl dengan lanskap agraris Minangkabau yang masih terjaga. Sepanjang jalur, pengunjung berinteraksi hangat dengan petani lokal, melintasi rumah gadang tua, dan beristirahat di pondok sawah sambil menikmati kopi tubruk Lereng Singgalang dan dakak-dakak hangat.",
    openHours: "Setiap Hari, 06.00 – 17.30 WIB",
    ticketInfo: "Gratis (Jasa pemandu Pokdarwis + snack lokal Rp 50.000/orang)",
    address: "Start Point Balai Jorong Guguak Tinggi menuju Area Persawahan Atas",
    contactWhatsapp: "6281266198234",
    lat: -0.3179,
    lng: 100.3548,
    imageUrl: "/images/wisata-sawah-singgalang.jpg",
    facilities: [
      "Jalur setapak pematang & jalan tani ramah pemula",
      "Pondok istirahat petani & spot foto panorama Singgalang",
      "Titik air minum & kopi seduh lokal",
      "Pendampingan pemandu lokal Pokdarwis",
    ],
    highlights: [
      "Pemandangan langsung Gunung Singgalang tanpa halangan",
      "Rute ramah keluarga & komunitas jalan pagi",
      "Singgah di kebun kopi dan pengolahan aren warga",
    ],
    status: "APPROVED",
    createdAt: "2026-10-03T08:00:00.000Z",
  },
  {
    id: "wisata-4",
    slug: "wisata-kuliner-pakan-sinayan",
    name: "Wisata Kuliner Pasar Pakan Sinayan",
    category: "Wisata Kuliner & Pasar",
    jorong: "Jorong Pakan Sinayan",
    description:
      "Destinasi jelajah rasa tradisional di jantung Pasar Pakan Sinayan. Nikmati dakak-dakak hangat baru diangkat dari kuali, katupek gulai paku, bubur kampiun, lopis ketan, hingga kopi kawa dan oleh-oleh keripik balado.",
    fullStory:
      "Denyut kehidupan masyarakat Guguak Tabek Sarojo terasa paling kental di Pakan Sinayan. Sejak pukul enam pagi, kepulan asap dapur kedai sarapan pagi dan aroma rempah khas Agam menyapa siapa saja yang melintas. Kawasan ini menjadi persinggahan wajib wisatawan sebelum melanjutkan perjalanan ke Ngarai Sianok, Koto Gadang, atau Maninjau.",
    openHours: "Setiap Hari, 06.30 – 18.00 WIB (Puncak keramaian hari pekan Senin)",
    ticketInfo: "Gratis masuk · Kuliner mulai Rp 5.000 – Rp 25.000",
    address: "Kompleks Pasar Rakyat & Simpang Pakan Sinayan",
    contactWhatsapp: "6285274119023",
    lat: -0.3139,
    lng: 100.3596,
    imageUrl: "/images/pakan-sinayan.jpg",
    facilities: [
      "Deretan kedai sarapan pagi & jajanan pasar",
      "Kios oleh-oleh UMKM khas Guguak Tabek Sarojo",
      "Area parkir pasar & akses angkutan nagari",
      "Dekat Masjid dan UPTD Puskesmas IV Koto",
    ],
    highlights: [
      "Mencicipi dakak-dakak & keripik balado langsung dari dapur",
      "Suasana hari pekan tradisional Minangkabau",
      "Harga ramah kantong dengan cita rasa otentik",
    ],
    status: "APPROVED",
    createdAt: "2026-10-04T08:00:00.000Z",
  },
  {
    id: "wisata-5",
    slug: "agrowisata-kebun-kopi-hortikultura-guguak-tinggi",
    name: "Agrowisata Kebun Kopi & Hortikultura Lereng Guguak Tinggi",
    category: "Agrowisata & Kebun Edukasi",
    jorong: "Jorong Guguak Tinggi",
    description:
      "Pengalaman memetik ceri kopi merah, mengenal budidaya sayuran organik ramah lingkungan, dan melihat langsung pengolahan Pupuk Organik Cair (POC) bersama petani lereng Gunung Singgalang.",
    fullStory:
      "Berada pada ketinggian 950–1.050 mdpl, kawasan kebun rakyat Jorong Guguak Tinggi memadukan wisata edukasi pertanian berkelanjutan dengan lanskap sejuk Gunung Singgalang. Pengunjung diajak memahami filosofi tanah andosol vulkanik, mencicipi seduhan kopi segar di pondok kayu, serta membawa pulang hasil panen dan olahan warga.",
    openHours: "Selasa – Minggu, 07.30 – 16.30 WIB",
    ticketInfo: "Paket Edukasi Kebun & Seduh Kopi Rp 45.000/orang",
    address: "Kawasan Lereng Atas, Jorong Guguak Tinggi",
    contactWhatsapp: "6281266198234",
    lat: -0.3178,
    lng: 100.3552,
    imageUrl: "/images/wisata-sawah-singgalang.jpg",
    facilities: [
      "Demplot edukasi Pupuk Organik Cair (POC)",
      "Pondok seduh kopi & istirahat tamu",
      "Pemandu petani lokal & tim Tani Lestari",
      "Paket petik sayuran segar musiman",
    ],
    highlights: [
      "Belajar pertanian berkelanjutan langsung di lahan vulkanik Singgalang",
      "Tersambung dengan Lab Simulasi Interaktif Tani Lestari",
      "Menikmati udara pegunungan dan panorama terbuka Agam",
    ],
    status: "APPROVED",
    createdAt: "2026-10-05T08:00:00.000Z",
  },
];

export const SEED_MAP_SUBMISSIONS: MapPinSubmissionItem[] = [
  {
    id: "sub-demo-1",
    title: "Kedai Kopi Kawa & Pisang Kapik Pematang Guguak",
    type: "WISATA",
    subCategory: "Wisata Kuliner & Pasar",
    jorong: "Jorong Guguak Tinggi",
    description:
      "Pondok kayu tradisional di tepi hamparan sawah Guguak Tinggi yang menyajikan kopi kawa daun asli dalam tempurung kelapa dan pisang kapik bakar kelapa muda dengan pemandangan langsung ke Gunung Singgalang.",
    address: "Jl. Sawah Pematang, 200m selatan Masjid Jami' Guguak Tinggi",
    whatsapp: "6281277004421",
    priceOrTicket: "Mulai Rp 10.000 / porsi",
    submitterName: "Uda Rahmat (Pemilik Kedai)",
    lat: -0.3172,
    lng: 100.3561,
    imageUrl: "/images/wisata-sawah-singgalang.jpg",
    status: "PENDING",
    reviewNote: null,
    linkedSlug: null,
    createdAt: "2026-12-10T09:30:00.000Z",
  },
  {
    id: "sub-demo-2",
    title: "Bengkel Ukiran Perak & Reparasi Emas Pak Eri",
    type: "UMKM",
    subCategory: "Perhiasan & Kerajinan Emas",
    jorong: "Jorong Pakan Sinayan",
    description:
      "Menerima pemesanan cincin kawin perak dan emas ukiran Minang, cuci kilap perhiasan pusaka, serta pembuatan bros suntiang mini untuk suvenir tamu.",
    address: "Belakang Pasar Pakan Sinayan, RT 02 Jorong Pakan Sinayan",
    whatsapp: "6285263117789",
    priceOrTicket: "Rp 350.000",
    submitterName: "Erianto (Perajin)",
    lat: -0.3144,
    lng: 100.3604,
    imageUrl: "/images/perajin-emas.jpg",
    status: "PENDING",
    reviewNote: null,
    linkedSlug: null,
    createdAt: "2026-12-11T14:15:00.000Z",
  },
];

export const SEED_PUBLIC_SERVICES: PublicServiceItem[] = [
  {
    id: "srv-sku",
    code: "SKU",
    name: "Surat Keterangan Usaha (SKU)",
    category: "Administrasi Surat",
    description:
      "Surat resmi dari Wali Nagari yang menerangkan kepemilikan dan keberlangsungan usaha UMKM/perajin untuk keperluan perbankan, KUR, legalitas NIB, atau pendaftaran koperasi.",
    requirements: [
      "Fotokopi KTP-el & Kartu Keluarga (KK) pemohon",
      "Surat pengantar dari Kepala Jorong setempat",
      "Foto lokasi/kegiatan usaha (1 lembar atau digital)",
      "Bukti lunas PBB tahun berjalan (bila ada)",
    ],
    processTime: "15 – 30 menit (Hari kerja)",
    fee: "Gratis (Rp 0)",
    locationName: "Kantor Wali Nagari Guguak Tabek Sarojo",
    jorong: "Jorong Pakan Sinayan",
    phone: "0752-625119",
    openHours: "Senin – Jumat, 08.00 – 15.30 WIB",
    lat: -0.3137,
    lng: 100.3594,
  },
  {
    id: "srv-domisili",
    code: "DOMISILI",
    name: "Surat Keterangan Domisili Warga / Lembaga",
    category: "Administrasi Surat",
    description:
      "Dokumen keterangan tempat tinggal resmi di wilayah Nagari Guguak Tabek Sarojo bagi warga tetap, pendatang, maupun organisasi/komunitas nagari.",
    requirements: [
      "Fotokopi KTP-el dan Kartu Keluarga (KK)",
      "Surat pengantar dari Kepala Jorong sesuai tempat tinggal",
      "Surat keterangan pindah (khusus warga pendatang baru)",
    ],
    processTime: "15 – 20 menit (Hari kerja)",
    fee: "Gratis (Rp 0)",
    locationName: "Kantor Wali Nagari Guguak Tabek Sarojo",
    jorong: "Jorong Pakan Sinayan",
    phone: "0752-625119",
    openHours: "Senin – Jumat, 08.00 – 15.30 WIB",
    lat: -0.3137,
    lng: 100.3594,
  },
  {
    id: "srv-nikah",
    code: "NIKAH",
    name: "Surat Pengantar Nikah (Model N1 – N4)",
    category: "Administrasi Surat",
    description:
      "Pengantar resmi pemerintahan nagari sebagai syarat pendaftaran pernikahan ke KUA Kecamatan IV Koto.",
    requirements: [
      "Pengantar Kepala Jorong & surat pernyataan belum menikah bermaterai",
      "Fotokopi KTP-el, KK, dan Akta Kelahiran calon pengantin",
      "Fotokopi KTP kedua orang tua / wali",
      "Pas foto latar biru ukuran 2x3 dan 3x4 (masing-masing 4 lembar)",
    ],
    processTime: "30 – 60 menit (Hari kerja)",
    fee: "Gratis (Rp 0)",
    locationName: "Kantor Wali Nagari Guguak Tabek Sarojo",
    jorong: "Jorong Pakan Sinayan",
    phone: "0752-625119",
    openHours: "Senin – Jumat, 08.00 – 15.30 WIB",
    lat: -0.3137,
    lng: 100.3594,
  },
  {
    id: "srv-dukcapil",
    code: "KEPENDUDUKAN",
    name: "Pengantar Administrasi Kependudukan (KTP, KK, Akta)",
    category: "Administrasi Surat",
    description:
      "Layanan penerbitan formulir dan rekomendasi nagari untuk pembuatan atau pembaruan KK, perekaman KTP-el, Akta Kelahiran, dan Akta Kematian ke Disdukcapil Kabupaten Agam.",
    requirements: [
      "KK asli / fotokopi dokumen lama yang akan diperbarui",
      "Surat keterangan lahir dari bidan/Puskesmas (untuk Akta Kelahiran)",
      "Surat pengantar Kepala Jorong setempat",
    ],
    processTime: "20 – 30 menit (Hari kerja)",
    fee: "Gratis (Rp 0)",
    locationName: "Kantor Wali Nagari Guguak Tabek Sarojo",
    jorong: "Jorong Pakan Sinayan",
    phone: "0752-625119",
    openHours: "Senin – Jumat, 08.00 – 15.30 WIB",
    lat: -0.3137,
    lng: 100.3594,
  },
  {
    id: "edu-sdn13",
    code: "SDN-13",
    name: "SD Negeri 13 Guguk Randah",
    category: "Pendidikan",
    description:
      "Sekolah dasar negeri yang melayani anak-anak usia sekolah di Jorong Guguak Randah dan sekitarnya dengan program literasi budaya Minangkabau dan pramuka aktif.",
    requirements: ["Usia minimal 6–7 tahun", "Fotokopi Akta Kelahiran & KK", "Zonasi Nagari Guguak Tabek Sarojo"],
    processTime: "PPDB Tahunan (Juni – Juli)",
    fee: "Gratis (Sekolah Negeri)",
    locationName: "SD Negeri 13 Guguk Randah",
    jorong: "Jorong Guguak Randah",
    phone: "0752-625119",
    openHours: "Senin – Sabtu, 07.15 – 13.00 WIB",
    lat: -0.3114,
    lng: 100.3621,
  },
  {
    id: "edu-sdn08",
    code: "SDN-08",
    name: "SD Negeri 08 Pakan Sinayan",
    category: "Pendidikan",
    description:
      "Institusi pendidikan dasar unggulan di pusat Jorong Pakan Sinayan dengan akses strategis dekat pusat nagari dan kegiatan ekstrakurikuler seni tradisi.",
    requirements: ["Usia minimal 6–7 tahun", "Fotokopi Akta Kelahiran & KK", "Zonasi Jorong Pakan Sinayan & sekitarnya"],
    processTime: "PPDB Tahunan (Juni – Juli)",
    fee: "Gratis (Sekolah Negeri)",
    locationName: "SD Negeri 08 Pakan Sinayan",
    jorong: "Jorong Pakan Sinayan",
    phone: "0752-625119",
    openHours: "Senin – Sabtu, 07.15 – 13.00 WIB",
    lat: -0.3134,
    lng: 100.3602,
  },
  {
    id: "edu-mas",
    code: "MAS-GUGUAK",
    name: "MA Swasta Terpadu Guguak Randah",
    category: "Pendidikan",
    description:
      "Madrasah Aliyah terpadu yang memadukan kurikulum sains modern, tahfidz Al-Qur'an, dan penguatan karakter Adat Basandi Syarak, Syarak Basandi Kitabullah (ABS-SBK).",
    requirements: ["Ijazah / SKL SMP atau MTs", "Fotokopi KK, Akta, dan NISN", "Mengikuti seleksi masuk madrasah"],
    processTime: "PPDB Gelombang I & II",
    fee: "Terjangkau (Tersedia beasiswa prestasi & zakat nagari)",
    locationName: "MA Swasta Terpadu Guguak Randah",
    jorong: "Jorong Guguak Randah",
    phone: "0752-625119",
    openHours: "Senin – Sabtu, 07.15 – 14.30 WIB",
    lat: -0.3106,
    lng: 100.3618,
  },
  {
    id: "kes-puskesmas",
    code: "PUSKESMAS-IV-KOTO",
    name: "UPTD Puskesmas IV Koto",
    category: "Kesehatan",
    description:
      "Pusat layanan kesehatan rujukan tingkat pertama Kecamatan IV Koto yang berlokasi langsung di Nagari Guguak Tabek Sarojo. Dilengkapi layanan IGD 24 Jam, Poli Umum, Poli Gigi, KIA/KB, Laboratorium Dasar, Imunisasi, dan koordinasi Posyandu di seluruh jorong.",
    requirements: [
      "Membawa KTP-el / KK",
      "Kartu BPJS Kesehatan / KIS (untuk layanan JKN)",
      "Buku KIA (khusus ibu hamil & balita)",
    ],
    processTime: "IGD 24 Jam · Poli Pagi 08.00 – 13.00 WIB",
    fee: "Gratis dengan BPJS/KIS · Sesuai Perda untuk umum",
    locationName: "UPTD Puskesmas IV Koto, Pakan Sinayan",
    jorong: "Jorong Pakan Sinayan",
    phone: "0752-625119",
    openHours: "IGD 24 Jam · Rawat Jalan Senin–Sabtu 08.00 – 14.00 WIB",
    lat: -0.3143,
    lng: 100.3586,
  },
];

export const SEED_EVACUATION_POINTS: EvacuationPointItem[] = [
  {
    id: "evac-1",
    name: "Lapangan & Halaman SD Negeri 13 Guguk Randah",
    jorong: "Jorong Guguak Randah",
    hazardTypes: ["Gempa Bumi", "Cuaca Ekstrem"],
    capacity: 450,
    elevation: "918 mdpl",
    facilities: ["Area terbuka bebas bangunan tinggi", "Akses ambulans & jalur keluar ke jalan provinsi", "Sumber air bersih & WC darurat"],
    accessRoute: "Ikuti papan penunjuk hijau dari Simpang Guguak Randah sejauh 150 meter ke arah barat menuju halaman terbuka SDN 13.",
    contactPerson: "Bapak Hendra Putra (Kepala Jorong Guguak Randah)",
    lat: -0.3114,
    lng: 100.3621,
    status: "SIAGA",
  },
  {
    id: "evac-2",
    name: "Dataran Tinggi Halaman Masjid Jami' & Balai Jorong Guguak Tinggi",
    jorong: "Jorong Guguak Tinggi",
    hazardTypes: ["Gempa Bumi", "Jalur Aman Galodo", "Cuaca Ekstrem"],
    capacity: 600,
    elevation: "960 mdpl",
    facilities: ["Elevasi tinggi aman dari aliran lahar dingin/galodo", "Dapur umum & posko logistik KSB", "Penerangan darurat & pengeras suara masjid"],
    accessRoute: "Bergerak naik menjauhi bantaran sungai/ngarai melalui Jalan Utama Guguak Tinggi menuju kompleks Masjid Jami'.",
    contactPerson: "Bapak Syafrizal (Kepala Jorong Guguak Tinggi)",
    lat: -0.3166,
    lng: 100.3558,
    status: "SIAGA",
  },
  {
    id: "evac-3",
    name: "Halaman Kantor Wali Nagari & Posko Medis UPTD Puskesmas IV Koto",
    jorong: "Jorong Pakan Sinayan",
    hazardTypes: ["Gempa Bumi", "Cuaca Ekstrem", "Jalur Aman Galodo"],
    capacity: 500,
    elevation: "926 mdpl",
    facilities: ["Posko komando Wali Nagari", "Triage & pertolongan pertama UPTD Puskesmas IV Koto (0752-625119)", "Jalur evakuasi cepat kendaraan roda empat"],
    accessRoute: "Dari kawasan Pasar Pakan Sinayan arahkan keluarga menuju halaman depan Kantor Wali Nagari dan area parkir Puskesmas.",
    contactPerson: "Sekretariat KSB Nagari & UPTD Puskesmas IV Koto",
    lat: -0.3137,
    lng: 100.3592,
    status: "SIAGA",
  },
  {
    id: "evac-4",
    name: "Lapangan Terbuka MA Swasta Terpadu Guguak Randah",
    jorong: "Jorong Guguak Randah",
    hazardTypes: ["Gempa Bumi", "Jalur Aman Galodo"],
    capacity: 350,
    elevation: "922 mdpl",
    facilities: ["Lapangan olahraga luas", "Ruang aula untuk tenda pengungsian darurat", "Akses dekat jalur perbatasan Bukittinggi"],
    accessRoute: "Masuk melalui jalan lingkungan Guguak Randah arah utara 200m dari simpang balai adat.",
    contactPerson: "Tim Siaga Sekolah & KSB Guguak Randah",
    lat: -0.3105,
    lng: 100.3616,
    status: "SIAGA",
  },
];

export const SEED_CITIZEN_REPORTS: CitizenReportItem[] = [
  {
    id: "rep-1",
    reporterName: "Bapak Arman",
    phone: "081267890123",
    jorong: "Jorong Guguak Tinggi",
    category: "Drainase & Saluran Air",
    locationDetail: "Selokan sisi utara jalan tani dekat sawah atas Guguak Tinggi",
    description:
      "Sedimen pasir dan ranting menyumbat gorong-gorong pasca hujan lebat dua hari lalu. Perlu gotong royong pembersihan agar air tidak melimpas ke badan jalan.",
    imageUrl: null,
    lat: -0.3171,
    lng: 100.3559,
    status: "DITINJAU",
    createdAt: "2026-12-09T10:15:00.000Z",
  },
];
