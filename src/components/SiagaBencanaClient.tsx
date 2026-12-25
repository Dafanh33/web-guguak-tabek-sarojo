"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  PhoneCall,
  ShieldAlert,
  Navigation,
  Users,
  Mountain,
  CheckCircle2,
  Send,
  Loader2,
  AlertTriangle,
  MessageSquare,
} from "lucide-react";
import {
  JORONG_LIST,
  type CitizenReportItem,
  type CommunityDialogItem,
  type EvacuationPointItem,
  type HazardZoneItem,
} from "@/lib/seed-data";
import { buildGoogleMapsDirectionsUrl, formatDateId } from "@/lib/utils";
import { ImageUploader } from "./ImageUploader";
import { SongketSectionDivider } from "./MinangHeritageOrnaments";

const EvacuationMap = dynamic(() => import("./EvacuationMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] rounded-2xl bg-paper-warm border border-stone-200 flex items-center justify-center text-sm text-paper-muted">
      Memuat Peta Titik Kumpul Aman 3 Jorong…
    </div>
  ),
});

const HAZARD_FILTERS = [
  "Semua Ancaman",
  "Gempa Bumi",
  "Cuaca Ekstrem",
  "Jalur Aman Galodo",
] as const;

const EMERGENCY_CONTACTS = [
  {
    name: "BPBD Kabupaten Agam",
    role: "Pusdalops Penanggulangan Bencana 24 Jam",
    phone: "0752-76395",
    tel: "075276395",
  },
  {
    name: "UPTD Puskesmas IV Koto",
    role: "IGD 24 Jam & Ambulans Guguak Tabek Sarojo",
    phone: "0752-625119",
    tel: "0752625119",
  },
  {
    name: "Polsek IV Koto",
    role: "Pengamanan, Lalu Lintas & Evakuasi Darurat",
    phone: "0752-625110",
    tel: "0752625110",
  },
];

export function SiagaBencanaClient({
  evacuationPoints,
  initialReports,
  hazardZones,
  initialDialogs,
}: {
  evacuationPoints: EvacuationPointItem[];
  initialReports: CitizenReportItem[];
  hazardZones: HazardZoneItem[];
  initialDialogs: CommunityDialogItem[];
}) {
  const [hazardFilter, setHazardFilter] = useState<string>("Semua Ancaman");
  const [reports, setReports] = useState<CitizenReportItem[]>(initialReports);
  const [dialogs, setDialogs] = useState<CommunityDialogItem[]>(initialDialogs);

  // Forum Dialog Warga Form
  const [dlgTopic, setDlgTopic] = useState("");
  const [dlgAuthor, setDlgAuthor] = useState("");
  const [dlgRole, setDlgRole] = useState("Warga Nagari");
  const [dlgJorong, setDlgJorong] = useState<string>(JORONG_LIST[2]);
  const [dlgMessage, setDlgMessage] = useState("");
  const [dlgSubmitting, setDlgSubmitting] = useState(false);
  const [dlgFeedback, setDlgFeedback] = useState<string | null>(null);

  // Citizen Report Form
  const [reporterName, setReporterName] = useState("");
  const [phone, setPhone] = useState("");
  const [jorong, setJorong] = useState<string>(JORONG_LIST[0]);
  const [category, setCategory] = useState("Drainase & Saluran Air");
  const [locationDetail, setLocationDetail] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredPoints = evacuationPoints.filter((pt) =>
    hazardFilter === "Semua Ancaman"
      ? true
      : pt.hazardTypes.includes(hazardFilter)
  );

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reporterName,
          phone,
          jorong,
          category,
          locationDetail,
          description,
          imageUrl: imageUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengirim laporan.");
      setReports((prev) => [data.report, ...prev]);
      setReporterName("");
      setPhone("");
      setLocationDetail("");
      setDescription("");
      setImageUrl("");
      setFeedback(data.message);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-14">
      {/* 1. Tombol Panggilan Darurat 1-Klik */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {EMERGENCY_CONTACTS.map((c) => (
          <a
            key={c.tel}
            href={`tel:${c.tel}`}
            className="group p-5 rounded-2xl bg-marawa hover:bg-red-900 text-white shadow-sm transition-colors flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-[11px] uppercase tracking-wider text-amber-200 font-semibold">
                Panggilan Darurat 1-Klik
              </div>
              <div className="font-serif text-lg font-bold mt-0.5">{c.name}</div>
              <div className="text-xs text-red-100/85 mt-0.5">{c.role}</div>
              <div className="text-xl font-bold text-amber-300 mt-2 tracking-wide">
                {c.phone}
              </div>
            </div>
            <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <PhoneCall className="w-6 h-6 text-amber-200" />
            </div>
          </a>
        ))}
      </section>

      {/* 2. Peta & Direktori Titik Kumpul Aman 3 Jorong */}
      <section className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-emeraldNagari font-bold">
              Peta Evakuasi 3 Jorong
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-paper-ink mt-1">
              Titik Kumpul Aman Evakuasi
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {HAZARD_FILTERS.map((hz) => (
              <button
                key={hz}
                type="button"
                onClick={() => setHazardFilter(hz)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
                  hazardFilter === hz
                    ? "bg-marawa text-white border-marawa"
                    : "bg-white text-stone-700 border-stone-200 hover:border-marawa/50"
                }`}
              >
                {hz}
              </button>
            ))}
          </div>
        </div>

        <EvacuationMap points={filteredPoints} hazardZones={hazardZones} />

        {/* Daftar Zona Rawan Bencana */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {hazardZones.map((hz) => (
            <div
              key={hz.id}
              className={`rounded-2xl border p-4 space-y-2 ${
                hz.riskLevel === "TINGGI"
                  ? "bg-marawa-light/60 border-marawa/40"
                  : hz.riskLevel === "SEDANG"
                  ? "bg-tanahLiek-soft/70 border-songket/40"
                  : "bg-songket-light/50 border-amber-300"
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase text-marawa">
                  Risiko {hz.riskLevel}
                </span>
                <span className="text-paper-muted">{hz.jorong}</span>
              </div>
              <h3 className="font-serif font-bold text-base text-paper-ink leading-snug">
                {hz.name}
              </h3>
              <p className="text-xs text-stone-700 leading-relaxed">{hz.mitigationGuide}</p>
              <div className="text-[11px] font-semibold text-emeraldNagari pt-1">
                Garis Evakuasi → {hz.targetEvacName}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPoints.map((pt) => (
            <div
              key={pt.id}
              className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-emeraldNagari text-white text-xs font-bold">
                    {pt.jorong}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {pt.hazardTypes.map((h) => (
                      <span
                        key={h}
                        className="px-2 py-0.5 rounded-full bg-marawa-light text-marawa text-[11px] font-semibold border border-red-200"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>

                <h3 className="font-serif text-xl font-bold text-paper-ink">
                  {pt.name}
                </h3>

                <div className="flex flex-wrap gap-4 text-xs text-paper-muted">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emeraldNagari" />
                    Kapasitas: <strong className="text-paper-ink">±{pt.capacity} jiwa</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Mountain className="w-3.5 h-3.5 text-songket" />
                    Elevasi: <strong className="text-paper-ink">{pt.elevation}</strong>
                  </span>
                </div>

                <p className="text-sm text-stone-700 leading-relaxed">
                  <strong>Rute Akses:</strong> {pt.accessRoute}
                </p>

                <ul className="space-y-1.5 text-xs text-stone-600">
                  {pt.facilities.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emeraldNagari shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-paper-muted">PIC: {pt.contactPerson}</span>
                <a
                  href={buildGoogleMapsDirectionsUrl(pt.lat, pt.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs font-semibold"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Arahkan via Google Maps
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Rambu-Rambu Evakuasi Standar Nasional (BNPB / ISO) */}
      <section className="bg-paper-warm border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
            Edukasi Mitigasi Standar Nasional
          </div>
          <h2 className="font-serif text-2xl font-bold text-paper-ink mt-1">
            Panduan Rambu Evakuasi &amp; Tindakan Cepat
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Rambu 1 */}
          <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
            <div className="w-16 h-16 rounded-lg bg-[#047857] text-white flex flex-col items-center justify-center font-bold border-2 border-white shadow">
              <span className="text-lg">↗</span>
              <span className="text-[9px] tracking-wider">EVAKUASI</span>
            </div>
            <h3 className="font-serif font-bold text-base text-paper-ink">
              Jalur Evakuasi Resmi
            </h3>
            <p className="text-xs text-paper-muted leading-relaxed">
              Ikuti tanda panah hijau putih menuju ruang terbuka atau dataran lebih tinggi. Jangan
              kembali ke rumah sebelum dinyatakan aman oleh BPBD/Wali Nagari.
            </p>
          </div>

          {/* Rambu 2 */}
          <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
            <div className="w-16 h-16 rounded-lg bg-[#065F46] text-white flex flex-col items-center justify-center font-bold border-2 border-white shadow">
              <Users className="w-6 h-6" />
              <span className="text-[8px] tracking-wider mt-0.5">KUMPUL</span>
            </div>
            <h3 className="font-serif font-bold text-base text-paper-ink">
              Titik Kumpul Aman
            </h3>
            <p className="text-xs text-paper-muted leading-relaxed">
              Lapangan terbuka bebas tiang listrik &amp; pohon besar tempat pendataan keluarga,
              pertolongan medis awal, dan distribusi informasi resmi posko nagari.
            </p>
          </div>

          {/* Rambu 3 */}
          <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
            <div className="w-16 h-16 rounded-lg bg-[#D97706] text-paper-ink flex flex-col items-center justify-center font-extrabold border-2 border-paper-ink shadow">
              <AlertTriangle className="w-6 h-6" />
              <span className="text-[8px] tracking-wider mt-0.5">GALODO</span>
            </div>
            <h3 className="font-serif font-bold text-base text-paper-ink">
              Waspada Hujan Hulu &amp; Galodo
            </h3>
            <p className="text-xs text-paper-muted leading-relaxed">
              Saat hujan lebat berkepanjangan di puncak Gunung Singgalang/Marapi, jauhi alur sungai
              dan segera naik menuju titik aman elevasi tinggi di Jorong Guguak Tinggi.
            </p>
          </div>

          {/* Rambu 4 */}
          <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
            <div className="w-16 h-16 rounded-lg bg-[#7F1D1D] text-white flex flex-col items-center justify-center font-bold border-2 border-white shadow">
              <ShieldAlert className="w-6 h-6" />
              <span className="text-[8px] tracking-wider mt-0.5">GEMPA</span>
            </div>
            <h3 className="font-serif font-bold text-base text-paper-ink">
              Lindungi Kepala (Drop-Cover-Hold)
            </h3>
            <p className="text-xs text-paper-muted leading-relaxed">
              Saat guncangan gempa: merunduk, lindungi kepala di bawah meja kokoh, jauhi kaca, lalu
              keluar teratur ke halaman terbuka setelah guncangan mereda.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Form Laporan Kondisi Infrastruktur Warga */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
              Partisipasi Rehabilitasi Pascabencana
            </div>
            <h2 className="font-serif text-2xl font-bold text-paper-ink mt-1">
              Laporkan Kondisi Infrastruktur &amp; Lingkungan Warga
            </h2>
            <p className="text-sm text-paper-muted mt-1">
              Laporkan jalan rusak, saluran drainase tersumbat, pohon rawan tumbang, atau kerusakan
              fasilitas umum agar segera ditindaklanjuti Kantor Wali Nagari dan KSB.
            </p>
          </div>

          <form onSubmit={handleReportSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-paper-ink mb-1">
                  Nama Pelapor *
                </label>
                <input
                  type="text"
                  required
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Nama lengkap warga"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-paper"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-paper-ink mb-1">
                  No. HP / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-paper"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-paper-ink mb-1">
                  Wilayah Jorong
                </label>
                <select
                  value={jorong}
                  onChange={(e) => setJorong(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-paper"
                >
                  {JORONG_LIST.map((j) => (
                    <option key={j} value={j}>
                      {j}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-paper-ink mb-1">
                  Kategori Laporan
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-paper"
                >
                  <option>Drainase &amp; Saluran Air</option>
                  <option>Infrastruktur Jalan &amp; Jembatan</option>
                  <option>Tebing / Pohon Rawan Tumbang</option>
                  <option>Penerangan &amp; Rambu Evakuasi</option>
                  <option>Lainnya</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-paper-ink mb-1">
                Patokan Lokasi Kejadian *
              </label>
              <input
                type="text"
                required
                value={locationDetail}
                onChange={(e) => setLocationDetail(e.target.value)}
                placeholder="Contoh: Tikungan jalan dekat SDN 13 Guguk Randah"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-paper"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-paper-ink mb-1">
                Uraian Kondisi Lapangan *
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan tingkat kerusakan, potensi bahaya, atau kebutuhan penanganan…"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-paper"
              />
            </div>

            <ImageUploader
              value={imageUrl}
              onChange={setImageUrl}
              label="Foto Kondisi Lapangan (Opsional)"
            />

            {feedback && (
              <div className="p-3 rounded-lg bg-emeraldNagari-soft border border-emerald-200 text-sm text-emeraldNagari font-medium">
                {feedback}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Kirim Laporan Kondisi Warga
            </button>
          </form>
        </div>

        {/* Recent Citizen Reports Log */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="font-serif text-xl font-bold text-paper-ink">
            Pantauan Laporan Warga Terkini ({reports.length})
          </h3>
          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="p-4 rounded-xl bg-paper-warm border border-stone-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emeraldNagari">{rep.jorong}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      rep.status === "SELESAI"
                        ? "bg-emeraldNagari-soft text-emeraldNagari"
                        : rep.status === "DITINJAU"
                        ? "bg-songket-light text-songket"
                        : "bg-marawa-light text-marawa"
                    }`}
                  >
                    {rep.status}
                  </span>
                </div>
                <div className="font-semibold text-sm text-paper-ink">
                  {rep.category} · {rep.locationDetail}
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">{rep.description}</p>
                {rep.imageUrl && (
                  <img
                    src={rep.imageUrl}
                    alt="Lampiran laporan warga"
                    className="w-full h-32 object-cover rounded-lg border border-stone-200"
                  />
                )}
                <div className="text-[11px] text-paper-muted">
                  Pelapor: {rep.reporterName} · {formatDateId(rep.createdAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <SongketSectionDivider label="Forum Dialog Pascabencana" />

      {/* 5. Forum Post-Disaster Community Dialog */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-tanahLiek inline-flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-songket" />
              Musyawarah Pemulihan Nagari
            </div>
            <h2 className="font-serif text-2xl font-bold text-paper-ink mt-1">
              Sampaikan Masukan Dialog Warga
            </h2>
            <p className="text-xs text-paper-muted mt-1">
              Ruang diskusi terbuka pascabencana bersama Wali Nagari, KAN, Bamus, dan KSB.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setDlgSubmitting(true);
              setDlgFeedback(null);
              try {
                const res = await fetch("/api/dialogs", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    topic: dlgTopic,
                    authorName: dlgAuthor,
                    authorRole: dlgRole,
                    jorong: dlgJorong,
                    message: dlgMessage,
                  }),
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || "Gagal mengirim masukan.");
                setDialogs((prev) => [data.dialog, ...prev]);
                setDlgTopic("");
                setDlgAuthor("");
                setDlgMessage("");
                setDlgFeedback(data.message);
              } catch (err) {
                setDlgFeedback(err instanceof Error ? err.message : "Terjadi kendala.");
              } finally {
                setDlgSubmitting(false);
              }
            }}
            className="space-y-3"
          >
            <input
              required
              value={dlgTopic}
              onChange={(e) => setDlgTopic(e.target.value)}
              placeholder="Topik musyawarah / usulan *"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={dlgAuthor}
                onChange={(e) => setDlgAuthor(e.target.value)}
                placeholder="Nama lengkap *"
                className="px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                value={dlgRole}
                onChange={(e) => setDlgRole(e.target.value)}
                placeholder="Peran (Warga / Bundo Kanduang / Pemuda)"
                className="px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
            </div>
            <select
              value={dlgJorong}
              onChange={(e) => setDlgJorong(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
            >
              {JORONG_LIST.map((j) => (
                <option key={j}>{j}</option>
              ))}
            </select>
            <textarea
              required
              rows={3}
              value={dlgMessage}
              onChange={(e) => setDlgMessage(e.target.value)}
              placeholder="Tuliskan saran pemulihan, kebutuhan rambu, atau catatan lapangan…"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
            />

            {dlgFeedback && (
              <div className="p-2.5 rounded-lg bg-emeraldNagari-soft border border-emerald-200 text-xs text-emeraldNagari font-medium">
                {dlgFeedback}
              </div>
            )}

            <button
              type="submit"
              disabled={dlgSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-tanahLiek hover:bg-songket text-white text-sm font-semibold disabled:opacity-60"
            >
              {dlgSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Kirim ke Forum Dialog Warga
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-serif text-xl font-bold text-paper-ink">
            Catatan Musyawarah &amp; Tindak Lanjut ({dialogs.length})
          </h3>
          {dialogs.map((d) => (
            <div
              key={d.id}
              className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emeraldNagari">
                  {d.authorName} · {d.authorRole} ({d.jorong})
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    d.status === "TERLAKSANA"
                      ? "bg-emeraldNagari-soft text-emeraldNagari"
                      : d.status === "DITINDAKLANJUTI"
                      ? "bg-songket-light text-songket"
                      : "bg-tanahLiek-soft text-tanahLiek"
                  }`}
                >
                  {d.status}
                </span>
              </div>
              <h4 className="font-serif font-bold text-lg text-paper-ink leading-snug">
                {d.topic}
              </h4>
              <p className="text-sm text-stone-700 leading-relaxed">{d.message}</p>
              {d.officialResponse && (
                <div className="p-3.5 rounded-xl bg-emeraldNagari-soft/70 border border-emerald-200 text-xs text-stone-800 space-y-1">
                  <div className="font-bold text-emeraldNagari">
                    Tanggapan Pemerintah Nagari &amp; KSB:
                  </div>
                  <p className="leading-relaxed">{d.officialResponse}</p>
                </div>
              )}
              <div className="text-[11px] text-paper-muted">{formatDateId(d.createdAt)}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
