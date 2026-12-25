"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  ShieldCheck,
  LogOut,
  CheckCircle2,
  XCircle,
  MapPin,
  Store,
  Mountain,
  AlertTriangle,
  Plus,
  Trash2,
  Loader2,
  Navigation,
  Save,
  Clock,
  Layers,
  Pencil,
} from "lucide-react";
import { AdminPillarsManager } from "./AdminPillarsManager";
import {
  JORONG_LIST,
  NAGARI_COORDS,
  TOURISM_CATEGORIES,
  UMKM_CATEGORIES,
  type CitizenReportItem,
  type MapPinSubmissionItem,
  type ReportStatus,
  type TourismSpotItem,
  type UmkmProductItem,
} from "@/lib/seed-data";
import {
  buildGoogleMapsDirectionsUrl,
  formatDateId,
  formatRupiah,
} from "@/lib/utils";
import { ImageUploader } from "./ImageUploader";

const LeafletMiniPicker = dynamic(() => import("./LeafletMiniPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-52 rounded-xl bg-stone-200/70 animate-pulse flex items-center justify-center text-xs text-stone-500">
      Memuat peta verifikasi…
    </div>
  ),
});

type AdminTab = "moderasi" | "umkm" | "wisata" | "laporan" | "pilar";

export function AdminDashboardClient({
  initialAuthenticated,
  initialUser,
}: {
  initialAuthenticated: boolean;
  initialUser: { email: string; name: string } | null;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [user, setUser] = useState(initialUser);

  // Login form state
  const [email, setEmail] = useState("admin@guguaktabeksarojo.id");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Admin Data
  const [activeTab, setActiveTab] = useState<AdminTab>("moderasi");
  const [submissions, setSubmissions] = useState<MapPinSubmissionItem[]>([]);
  const [umkmList, setUmkmList] = useState<UmkmProductItem[]>([]);
  const [wisataList, setWisataList] = useState<TourismSpotItem[]>([]);
  const [reports, setReports] = useState<CitizenReportItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Coordinate editing map per submission ID
  const [coordEdits, setCoordEdits] = useState<
    Record<string, { lat: number; lng: number }>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Direct Admin Create / Edit UMKM form
  const [showAddUmkm, setShowAddUmkm] = useState(false);
  const [editingUmkmId, setEditingUmkmId] = useState<string | null>(null);
  const [newUmkm, setNewUmkm] = useState({
    name: "",
    category: UMKM_CATEGORIES[0] as string,
    price: "50000",
    unit: "pcs",
    artisanName: "",
    jorong: JORONG_LIST[2] as string,
    address: "",
    whatsapp: "6281267401101",
    description: "",
    imageUrl: "",
    lat: NAGARI_COORDS.lat,
    lng: NAGARI_COORDS.lng,
    isAgroBased: false,
  });

  // Direct Admin Create / Edit Wisata form
  const [showAddWisata, setShowAddWisata] = useState(false);
  const [editingWisataId, setEditingWisataId] = useState<string | null>(null);
  const [newWisata, setNewWisata] = useState({
    name: "",
    category: TOURISM_CATEGORIES[0] as string,
    jorong: JORONG_LIST[0] as string,
    openHours: "Setiap Hari, 07.00 – 17.30 WIB",
    ticketInfo: "Gratis / Parkir Rp 3.000",
    address: "",
    contactWhatsapp: "6281267401101",
    description: "",
    imageUrl: "",
    lat: NAGARI_COORDS.lat,
    lng: NAGARI_COORDS.lng,
  });

  function showNotice(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  const fetchAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [subRes, umkmRes, wisataRes, repRes] = await Promise.all([
        fetch("/api/submissions"),
        fetch("/api/umkm?all=1"),
        fetch("/api/wisata?all=1"),
        fetch("/api/reports"),
      ]);
      const [subData, umkmData, wisataData, repData] = await Promise.all([
        subRes.json(),
        umkmRes.json(),
        wisataRes.json(),
        repRes.json(),
      ]);
      const subs: MapPinSubmissionItem[] = subData.submissions || [];
      setSubmissions(subs);
      setUmkmList(umkmData.products || []);
      setWisataList(wisataData.spots || []);
      setReports(repData.reports || []);

      const nextCoords: Record<string, { lat: number; lng: number }> = {};
      subs.forEach((s) => {
        nextCoords[s.id] = { lat: s.lat, lng: s.lng };
      });
      setCoordEdits(nextCoords);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      fetchAllAdminData();
    }
  }, [authenticated, fetchAllAdminData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login gagal.");
      setAuthenticated(true);
      setUser(data.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login gagal.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setUser(null);
    setPassword("");
  }

  async function handleModerate(
    id: string,
    action: "APPROVE" | "REJECT" | "UPDATE_COORDS"
  ) {
    setBusyId(id);
    try {
      const coords = coordEdits[id];
      const res = await fetch(`/api/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          lat: coords?.lat,
          lng: coords?.lng,
        }),
      });
      if (!res.ok) throw new Error("Gagal memproses moderasi.");
      await fetchAllAdminData();
      if (action === "APPROVE") {
        showNotice("Lokasi disetujui & otomatis ditayangkan di Peta Publik dan katalog!");
      } else if (action === "REJECT") {
        showNotice("Pengajuan ditolak dan diarsipkan.");
      } else {
        showNotice("Perubahan koordinat berhasil disimpan.");
      }
    } finally {
      setBusyId(null);
    }
  }

  function resetUmkmForm() {
    setEditingUmkmId(null);
    setShowAddUmkm(false);
    setNewUmkm({
      name: "",
      category: UMKM_CATEGORIES[0],
      price: "50000",
      unit: "pcs",
      artisanName: "",
      jorong: JORONG_LIST[2],
      address: "",
      whatsapp: "6281267401101",
      description: "",
      imageUrl: "",
      lat: NAGARI_COORDS.lat,
      lng: NAGARI_COORDS.lng,
      isAgroBased: false,
    });
  }

  function startEditUmkm(u: UmkmProductItem) {
    setEditingUmkmId(u.id);
    setNewUmkm({
      name: u.name,
      category: u.category,
      price: String(u.price),
      unit: u.unit,
      artisanName: u.artisanName,
      jorong: u.jorong,
      address: u.address,
      whatsapp: u.whatsapp,
      description: u.description,
      imageUrl: u.imageUrl,
      lat: u.lat,
      lng: u.lng,
      isAgroBased: Boolean(u.isAgroBased),
    });
    setShowAddUmkm(true);
  }

  async function handleCreateUmkm(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create-umkm");
    try {
      const endpoint = editingUmkmId ? `/api/umkm/${editingUmkmId}` : "/api/umkm";
      const method = editingUmkmId ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newUmkm,
          price: Number(newUmkm.price) || 0,
        }),
      });
      if (!res.ok) throw new Error("Gagal menyimpan data UMKM.");
      const wasEditing = Boolean(editingUmkmId);
      resetUmkmForm();
      await fetchAllAdminData();
      showNotice(
        wasEditing
          ? "Perubahan informasi produk UMKM berhasil disimpan."
          : "Produk UMKM baru berhasil ditambahkan dan langsung tayang!"
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteUmkm(id: string) {
    if (!confirm("Hapus produk UMKM ini dari portal?")) return;
    setBusyId(id);
    try {
      await fetch(`/api/umkm/${id}`, { method: "DELETE" });
      await fetchAllAdminData();
      showNotice("Produk UMKM dihapus.");
    } finally {
      setBusyId(null);
    }
  }

  function resetWisataForm() {
    setEditingWisataId(null);
    setShowAddWisata(false);
    setNewWisata({
      name: "",
      category: TOURISM_CATEGORIES[0],
      jorong: JORONG_LIST[0],
      openHours: "Setiap Hari, 07.00 – 17.30 WIB",
      ticketInfo: "Gratis / Parkir Rp 3.000",
      address: "",
      contactWhatsapp: "6281267401101",
      description: "",
      imageUrl: "",
      lat: NAGARI_COORDS.lat,
      lng: NAGARI_COORDS.lng,
    });
  }

  function startEditWisata(w: TourismSpotItem) {
    setEditingWisataId(w.id);
    setNewWisata({
      name: w.name,
      category: w.category,
      jorong: w.jorong,
      openHours: w.openHours,
      ticketInfo: w.ticketInfo,
      address: w.address,
      contactWhatsapp: w.contactWhatsapp,
      description: w.description,
      imageUrl: w.imageUrl,
      lat: w.lat,
      lng: w.lng,
    });
    setShowAddWisata(true);
  }

  async function handleCreateWisata(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create-wisata");
    try {
      const endpoint = editingWisataId
        ? `/api/wisata/${editingWisataId}`
        : "/api/wisata";
      const method = editingWisataId ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newWisata),
      });
      if (!res.ok) throw new Error("Gagal menyimpan destinasi wisata.");
      const wasEditing = Boolean(editingWisataId);
      resetWisataForm();
      await fetchAllAdminData();
      showNotice(
        wasEditing
          ? "Perubahan informasi destinasi wisata berhasil disimpan."
          : "Destinasi wisata baru berhasil ditambahkan!"
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteWisata(id: string) {
    if (!confirm("Hapus destinasi wisata ini?")) return;
    setBusyId(id);
    try {
      await fetch(`/api/wisata/${id}`, { method: "DELETE" });
      await fetchAllAdminData();
      showNotice("Destinasi wisata dihapus.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReportStatus(id: string, status: ReportStatus) {
    setBusyId(id);
    try {
      await fetch(`/api/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      await fetchAllAdminData();
      showNotice(`Status laporan diperbarui menjadi ${status}.`);
    } finally {
      setBusyId(null);
    }
  }

  // LOGIN SCREEN
  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-emeraldNagari text-white px-6 py-6 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-amber-400/20 border border-amber-300/50 mx-auto flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-amber-300" />
          </div>
          <h1 className="font-serif text-2xl font-bold">Panel Admin Nagari</h1>
          <p className="text-xs text-emerald-100">
            Kantor Wali Nagari Guguak Tabek Sarojo &amp; Tim KKN-PPM UGM Tapak Koto
          </p>
        </div>

        <form onSubmit={handleLogin} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-paper-ink mb-1">
              Email Resmi Admin
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-paper-ink mb-1">
              Kata Sandi
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi admin"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
            />
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-marawa-light border border-red-200 text-xs text-marawa font-medium">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white font-semibold text-sm disabled:opacity-60"
          >
            {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            Masuk ke Panel Moderasi
          </button>

          <div className="p-3 rounded-lg bg-paper-warm border border-stone-200 text-[11px] text-paper-muted text-center">
            Akses Demo Wali Nagari / KKN: <strong>admin@guguaktabeksarojo.id</strong> · Sandi:{" "}
            <strong>sarojo2027</strong>
          </div>
        </form>
      </div>
    );
  }

  const pendingCount = submissions.filter((s) => s.status === "PENDING").length;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-emeraldNagari text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-amber-300 font-semibold">
            Dasbor Moderasi &amp; Tata Kelola Konten
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-0.5">
            Panel Admin Nagari Guguak Tabek Sarojo
          </h1>
          <p className="text-xs text-emerald-100 mt-1">
            Masuk sebagai <strong>{user?.name || "Admin Nagari"}</strong> ({user?.email})
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emeraldNagari-dark hover:bg-marawa text-white text-xs sm:text-sm font-semibold border border-emerald-700 transition-colors self-start sm:self-center"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-emeraldNagari-soft border border-emerald-300 text-emeraldNagari text-sm font-semibold">
          {toast}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("moderasi")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === "moderasi"
              ? "bg-emeraldNagari text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <MapPin className="w-4 h-4" />
          Moderasi Pengajuan Lokasi &amp; UMKM/Wisata Warga
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-400 text-paper-ink text-xs font-bold">
              {pendingCount} Pending
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("umkm")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === "umkm"
              ? "bg-emeraldNagari text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Store className="w-4 h-4" />
          Kelola UMKM ({umkmList.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("wisata")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === "wisata"
              ? "bg-emeraldNagari text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Mountain className="w-4 h-4" />
          Kelola Wisata ({wisataList.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("laporan")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === "laporan"
              ? "bg-emeraldNagari text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Laporan Warga ({reports.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("pilar")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === "pilar"
              ? "bg-tanahLiek text-white"
              : "bg-tanahLiek-soft border border-songket/40 text-tanahLiek hover:bg-amber-100"
          }`}
        >
          <Layers className="w-4 h-4" />
          Kelola Program 4 Pilar &amp; Drone 3D
        </button>
      </div>

      {loadingData && (
        <div className="py-10 text-center text-sm text-paper-muted flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-emeraldNagari" />
          Memuat data nagari…
        </div>
      )}

      {/* TAB 1: MODERASI PENGAJUAN WARGA */}
      {!loadingData && activeTab === "moderasi" && (
        <div className="space-y-5">
          {submissions.length === 0 ? (
            <div className="p-10 text-center bg-white border border-stone-200 rounded-2xl text-paper-muted text-sm">
              Belum ada pengajuan titik lokasi dari warga.
            </div>
          ) : (
            submissions.map((sub) => {
              const currentCoord = coordEdits[sub.id] || {
                lat: sub.lat,
                lng: sub.lng,
              };
              const isBusy = busyId === sub.id;

              return (
                <div
                  key={sub.id}
                  className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  {/* Preview Foto & Detail */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold ${
                          sub.status === "PENDING"
                            ? "bg-songket-light text-songket"
                            : sub.status === "APPROVED"
                            ? "bg-emeraldNagari-soft text-emeraldNagari"
                            : "bg-marawa-light text-marawa"
                        }`}
                      >
                        {sub.status}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-stone-100 text-stone-700 font-semibold">
                        {sub.type} · {sub.subCategory}
                      </span>
                      <span className="text-paper-muted inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDateId(sub.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4">
                      <img
                        src={sub.imageUrl}
                        alt={sub.title}
                        className="w-full sm:w-40 h-36 rounded-xl object-cover border border-stone-200 shrink-0"
                      />
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-xl font-bold text-paper-ink">
                          {sub.title}
                        </h3>
                        <div className="text-xs text-paper-muted">
                          <strong>{sub.jorong}</strong> · {sub.address}
                        </div>
                        <div className="text-xs text-stone-700">
                          Pengaju: <strong>{sub.submitterName}</strong> · WA:{" "}
                          <strong>{sub.whatsapp}</strong>
                        </div>
                        {sub.priceOrTicket && (
                          <div className="text-xs font-semibold text-songket">
                            Harga / Tiket: {sub.priceOrTicket}
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-stone-700 leading-relaxed bg-paper-warm p-3.5 rounded-xl border border-stone-200">
                      {sub.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy || sub.status === "APPROVED"}
                        onClick={() => handleModerate(sub.id, "APPROVE")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs sm:text-sm font-semibold disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {sub.status === "APPROVED"
                          ? "Sudah Disetujui & Tayang"
                          : "Setujui & Tayangkan"}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy || sub.status === "REJECTED"}
                        onClick={() => handleModerate(sub.id, "REJECT")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-marawa text-marawa hover:bg-marawa hover:text-white text-xs sm:text-sm font-semibold disabled:opacity-50 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        Tolak
                      </button>

                      <a
                        href={buildGoogleMapsDirectionsUrl(
                          currentCoord.lat,
                          currentCoord.lng
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-paper text-xs font-semibold hover:bg-stone-100"
                      >
                        <Navigation className="w-3.5 h-3.5 text-songket" />
                        Cek Google Maps
                      </a>
                    </div>
                  </div>

                  {/* Peta Mini Verifikasi & Koreksi Koordinat */}
                  <div className="lg:col-span-6 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-emeraldNagari">
                        Verifikasi &amp; Edit Titik Pin di Peta
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(sub.id, "UPDATE_COORDS")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-paper-ink"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Simpan Koordinat
                      </button>
                    </div>

                    <LeafletMiniPicker
                      lat={currentCoord.lat}
                      lng={currentCoord.lng}
                      heightClass="h-48"
                      onChange={(nextLat, nextLng) =>
                        setCoordEdits((prev) => ({
                          ...prev,
                          [sub.id]: { lat: nextLat, lng: nextLng },
                        }))
                      }
                    />

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <input
                        type="number"
                        step="0.000001"
                        value={currentCoord.lat}
                        onChange={(e) =>
                          setCoordEdits((prev) => ({
                            ...prev,
                            [sub.id]: {
                              ...currentCoord,
                              lat: Number(e.target.value),
                            },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-md border border-stone-300 bg-paper font-mono"
                      />
                      <input
                        type="number"
                        step="0.000001"
                        value={currentCoord.lng}
                        onChange={(e) =>
                          setCoordEdits((prev) => ({
                            ...prev,
                            [sub.id]: {
                              ...currentCoord,
                              lng: Number(e.target.value),
                            },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-md border border-stone-300 bg-paper font-mono"
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: KELOLA UMKM */}
      {!loadingData && activeTab === "umkm" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-serif text-xl font-bold text-paper-ink">
              Daftar Produk UMKM Terpublikasi ({umkmList.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                if (showAddUmkm) {
                  resetUmkmForm();
                } else {
                  setEditingUmkmId(null);
                  setShowAddUmkm(true);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-songket hover:bg-songket-gold text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              {showAddUmkm ? "Tutup Formulir" : "Tambah Produk UMKM Langsung"}
            </button>
          </div>

          {showAddUmkm && (
            <form
              onSubmit={handleCreateUmkm}
              className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4 shadow-sm"
            >
              <h3 className="font-serif text-lg font-bold text-emeraldNagari">
                {editingUmkmId
                  ? "Perbarui Informasi Produk UMKM"
                  : "Tambah Produk UMKM Baru (Langsung Tayang)"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Nama Produk *"
                  value={newUmkm.name}
                  onChange={(e) => setNewUmkm({ ...newUmkm, name: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
                <input
                  required
                  placeholder="Nama Perajin / Toko *"
                  value={newUmkm.artisanName}
                  onChange={(e) =>
                    setNewUmkm({ ...newUmkm, artisanName: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
                <select
                  value={newUmkm.category}
                  onChange={(e) =>
                    setNewUmkm({ ...newUmkm, category: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                >
                  {UMKM_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  placeholder="Harga (Rp)"
                  value={newUmkm.price}
                  onChange={(e) => setNewUmkm({ ...newUmkm, price: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
                <input
                  placeholder="Satuan (pcs / gram / bungkus)"
                  value={newUmkm.unit}
                  onChange={(e) => setNewUmkm({ ...newUmkm, unit: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
                <select
                  value={newUmkm.jorong}
                  onChange={(e) => setNewUmkm({ ...newUmkm, jorong: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                >
                  {JORONG_LIST.map((j) => (
                    <option key={j}>{j}</option>
                  ))}
                </select>
                <input
                  placeholder="Alamat Lengkap"
                  value={newUmkm.address}
                  onChange={(e) => setNewUmkm({ ...newUmkm, address: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper sm:col-span-2"
                />
                <input
                  placeholder="No. WhatsApp (628...)"
                  value={newUmkm.whatsapp}
                  onChange={(e) =>
                    setNewUmkm({ ...newUmkm, whatsapp: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
              </div>

              <textarea
                rows={3}
                required
                placeholder="Deskripsi lengkap produk *"
                value={newUmkm.description}
                onChange={(e) =>
                  setNewUmkm({ ...newUmkm, description: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ImageUploader
                  value={newUmkm.imageUrl}
                  onChange={(url) => setNewUmkm({ ...newUmkm, imageUrl: url })}
                />
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold">Titik Lokasi Usaha di Peta</div>
                  <LeafletMiniPicker
                    lat={newUmkm.lat}
                    lng={newUmkm.lng}
                    heightClass="h-48"
                    onChange={(lat, lng) => setNewUmkm({ ...newUmkm, lat, lng })}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-tanahLiek">
                <input
                  type="checkbox"
                  checked={newUmkm.isAgroBased}
                  onChange={(e) =>
                    setNewUmkm({ ...newUmkm, isAgroBased: e.target.checked })
                  }
                  className="accent-emeraldNagari w-4 h-4"
                />
                Termasuk produk hilirisasi pertanian nagari (tampil di filter Tani / Hilirisasi)
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={busyId === "create-umkm"}
                  className="px-5 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold"
                >
                  {editingUmkmId ? "Simpan Perubahan" : "Simpan & Publikasikan UMKM"}
                </button>
                {editingUmkmId && (
                  <button
                    type="button"
                    onClick={resetUmkmForm}
                    className="px-4 py-2.5 rounded-lg border border-stone-300 bg-paper text-sm font-semibold text-paper-ink"
                  >
                    Batal Ubah
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {umkmList.map((u) => (
              <div
                key={u.id}
                className="bg-white border border-stone-200 rounded-xl p-4 flex gap-4 items-center"
              >
                <img
                  src={u.imageUrl}
                  alt={u.name}
                  className="w-20 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-semibold text-emeraldNagari">
                    {u.category} · {u.jorong}
                  </div>
                  <div className="font-serif font-bold text-base text-paper-ink truncate">
                    {u.name}
                  </div>
                  <div className="text-xs text-paper-muted">{u.artisanName}</div>
                  <div className="text-xs font-bold text-songket mt-1">
                    {formatRupiah(u.price)} / {u.unit}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditUmkm(u)}
                    className="p-2 rounded-lg text-stone-500 hover:text-emeraldNagari hover:bg-emeraldNagari-soft transition-colors"
                    title="Perbarui Informasi"
                    aria-label="Perbarui Informasi UMKM"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => handleDeleteUmkm(u.id)}
                    className="p-2 rounded-lg text-stone-400 hover:text-marawa hover:bg-marawa-light transition-colors"
                    title="Hapus"
                    aria-label="Hapus UMKM"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: KELOLA WISATA */}
      {!loadingData && activeTab === "wisata" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-serif text-xl font-bold text-paper-ink">
              Daftar Destinasi Wisata &amp; Eduwisata ({wisataList.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                if (showAddWisata) {
                  resetWisataForm();
                } else {
                  setEditingWisataId(null);
                  setShowAddWisata(true);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              {showAddWisata ? "Tutup Formulir" : "Tambah Destinasi Wisata"}
            </button>
          </div>

          {showAddWisata && (
            <form
              onSubmit={handleCreateWisata}
              className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4 shadow-sm"
            >
              <h3 className="font-serif text-lg font-bold text-emeraldNagari">
                {editingWisataId
                  ? "Perbarui Informasi Destinasi Wisata"
                  : "Tambah Destinasi Wisata Baru (Langsung Tayang)"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Nama Destinasi Wisata *"
                  value={newWisata.name}
                  onChange={(e) =>
                    setNewWisata({ ...newWisata, name: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
                <select
                  value={newWisata.category}
                  onChange={(e) =>
                    setNewWisata({ ...newWisata, category: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                >
                  {TOURISM_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={newWisata.jorong}
                  onChange={(e) =>
                    setNewWisata({ ...newWisata, jorong: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                >
                  {JORONG_LIST.map((j) => (
                    <option key={j}>{j}</option>
                  ))}
                </select>
                <input
                  placeholder="Jam Buka"
                  value={newWisata.openHours}
                  onChange={(e) =>
                    setNewWisata({ ...newWisata, openHours: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
                <input
                  placeholder="Estimasi Biaya / Tiket"
                  value={newWisata.ticketInfo}
                  onChange={(e) =>
                    setNewWisata({ ...newWisata, ticketInfo: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
                <input
                  placeholder="WA Pengelola / Pokdarwis"
                  value={newWisata.contactWhatsapp}
                  onChange={(e) =>
                    setNewWisata({
                      ...newWisata,
                      contactWhatsapp: e.target.value,
                    })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
                <input
                  placeholder="Alamat / Patokan Lokasi"
                  value={newWisata.address}
                  onChange={(e) =>
                    setNewWisata({ ...newWisata, address: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper sm:col-span-3"
                />
              </div>

              <textarea
                rows={3}
                required
                placeholder="Deskripsi daya tarik wisata *"
                value={newWisata.description}
                onChange={(e) =>
                  setNewWisata({ ...newWisata, description: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ImageUploader
                  value={newWisata.imageUrl}
                  onChange={(url) =>
                    setNewWisata({ ...newWisata, imageUrl: url })
                  }
                />
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold">Titik Destinasi di Peta</div>
                  <LeafletMiniPicker
                    lat={newWisata.lat}
                    lng={newWisata.lng}
                    heightClass="h-48"
                    onChange={(lat, lng) =>
                      setNewWisata({ ...newWisata, lat, lng })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={busyId === "create-wisata"}
                  className="px-5 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold"
                >
                  {editingWisataId
                    ? "Simpan Perubahan"
                    : "Simpan & Publikasikan Destinasi"}
                </button>
                {editingWisataId && (
                  <button
                    type="button"
                    onClick={resetWisataForm}
                    className="px-4 py-2.5 rounded-lg border border-stone-300 bg-paper text-sm font-semibold text-paper-ink"
                  >
                    Batal Ubah
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {wisataList.map((w) => (
              <div
                key={w.id}
                className="bg-white border border-stone-200 rounded-xl p-4 flex gap-4 items-center"
              >
                <img
                  src={w.imageUrl}
                  alt={w.name}
                  className="w-24 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-semibold text-songket">
                    {w.category} · {w.jorong}
                  </div>
                  <div className="font-serif font-bold text-base text-paper-ink truncate">
                    {w.name}
                  </div>
                  <div className="text-xs text-paper-muted truncate">
                    {w.openHours} · {w.ticketInfo}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditWisata(w)}
                    className="p-2 rounded-lg text-stone-500 hover:text-emeraldNagari hover:bg-emeraldNagari-soft transition-colors"
                    title="Perbarui Informasi"
                    aria-label="Perbarui Informasi Wisata"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === w.id}
                    onClick={() => handleDeleteWisata(w.id)}
                    className="p-2 rounded-lg text-stone-400 hover:text-marawa hover:bg-marawa-light transition-colors"
                    title="Hapus"
                    aria-label="Hapus Wisata"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: LAPORAN INFRASTRUKTUR WARGA */}
      {!loadingData && activeTab === "laporan" && (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-emeraldNagari">{rep.jorong}</span>
                  <span className="text-stone-400">·</span>
                  <span className="font-semibold text-songket">{rep.category}</span>
                  <span className="text-stone-400">·</span>
                  <span className="text-paper-muted">{formatDateId(rep.createdAt)}</span>
                </div>
                <div className="font-serif font-bold text-lg text-paper-ink">
                  {rep.locationDetail}
                </div>
                <p className="text-sm text-stone-700">{rep.description}</p>
                <div className="text-xs text-paper-muted">
                  Pelapor: <strong>{rep.reporterName}</strong> ({rep.phone})
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(["BARU", "DITINJAU", "SELESAI"] as ReportStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={busyId === rep.id}
                    onClick={() => handleReportStatus(rep.id, st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      rep.status === st
                        ? "bg-emeraldNagari text-white border-emeraldNagari"
                        : "bg-paper text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {/* TAB 5: KELOLA PROGRAM 4 PILAR & DRONE 3D */}
      {!loadingData && activeTab === "pilar" && (
        <AdminPillarsManager onNotice={showNotice} />
      )}
    </div>
  );
}
