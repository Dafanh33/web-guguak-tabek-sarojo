"use client";

import { useState, useCallback, useEffect } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Handshake,
  Users,
  Sprout,
  Radar,
  ShieldAlert,
  MessageSquare,
  Save,
  Loader2,
} from "lucide-react";
import {
  DRONE_CATEGORY_META,
  JORONG_LIST,
  type AgroZoneItem,
  type CommunityDialogItem,
  type DialogStatus,
  type DroneCategory,
  type DroneMapPointItem,
  type HazardZoneItem,
  type RiskLevel,
  type TourismStakeholderItem,
  type UmkmPartnershipItem,
} from "@/lib/seed-data";
import { formatDateId } from "@/lib/utils";

type PillarSection = "stakeholders" | "partnerships" | "agro" | "drone" | "bencana";

const EMPTY_STK = {
  name: "",
  role: "",
  organizationType: "Pokdarwis",
  jorong: JORONG_LIST[2] as string,
  collaborationWith: "Pokdarwis Sarojo Maju",
  whatsapp: "6281267401101",
  description: "",
};

const EMPTY_PRT = {
  umkmName: "",
  sector: "Hilirisasi Pertanian",
  jorong: JORONG_LIST[2] as string,
  supplierName: "",
  supplierRole: "Pemasok bahan baku lokal",
  marketPartner: "",
  marketRole: "Mitra pemasaran",
  valueChainSummary: "",
  whatsapp: "6281267401101",
};

const EMPTY_AGRO = {
  name: "",
  commodity: "",
  jorong: JORONG_LIST[1] as string,
  elevationMin: "930",
  elevationMax: "980",
  areaHectares: "6",
  soilPh: "5.8",
  description: "",
};

const EMPTY_HAZ = {
  name: "",
  hazardType: "Tanah Longsor",
  riskLevel: "SEDANG" as RiskLevel,
  jorong: JORONG_LIST[1] as string,
  mitigationGuide: "",
  targetEvacName: "Dataran Tinggi Halaman Masjid Jami' & Balai Jorong Guguak Tinggi",
};

export function AdminPillarsManager({ onNotice }: { onNotice: (msg: string) => void }) {
  const [section, setSection] = useState<PillarSection>("stakeholders");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [stakeholders, setStakeholders] = useState<TourismStakeholderItem[]>([]);
  const [partnerships, setPartnerships] = useState<UmkmPartnershipItem[]>([]);
  const [agroZones, setAgroZones] = useState<AgroZoneItem[]>([]);
  const [dronePoints, setDronePoints] = useState<DroneMapPointItem[]>([]);
  const [hazardZones, setHazardZones] = useState<HazardZoneItem[]>([]);
  const [dialogs, setDialogs] = useState<CommunityDialogItem[]>([]);

  // Form states + edit IDs
  const [newStk, setNewStk] = useState(EMPTY_STK);
  const [editStkId, setEditStkId] = useState<string | null>(null);

  const [newPrt, setNewPrt] = useState(EMPTY_PRT);
  const [editPrtId, setEditPrtId] = useState<string | null>(null);

  const [newAgro, setNewAgro] = useState(EMPTY_AGRO);
  const [editAgroId, setEditAgroId] = useState<string | null>(null);

  const [newHaz, setNewHaz] = useState(EMPTY_HAZ);
  const [editHazId, setEditHazId] = useState<string | null>(null);

  const [editDroneId, setEditDroneId] = useState<string | null>(null);
  const [editDrone, setEditDrone] = useState({
    title: "",
    category: "AGROWISATA" as DroneCategory,
    jorong: JORONG_LIST[1] as string,
    elevation: "930",
    description: "",
  });

  const [dialogReplies, setDialogReplies] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, pRes, aRes, dRes, hRes, dlgRes] = await Promise.all([
        fetch("/api/stakeholders"),
        fetch("/api/partnerships"),
        fetch("/api/agro-zones"),
        fetch("/api/drone-points"),
        fetch("/api/hazard-zones"),
        fetch("/api/dialogs"),
      ]);
      const [sD, pD, aD, dD, hD, dlgD] = await Promise.all([
        sRes.json(),
        pRes.json(),
        aRes.json(),
        dRes.json(),
        hRes.json(),
        dlgRes.json(),
      ]);
      setStakeholders(sD.stakeholders || []);
      setPartnerships(pD.partnerships || []);
      setAgroZones(aD.zones || []);
      setDronePoints(dD.points || []);
      setHazardZones(hD.zones || []);
      const dlgs: CommunityDialogItem[] = dlgD.dialogs || [];
      setDialogs(dlgs);
      const replyMap: Record<string, string> = {};
      dlgs.forEach((d) => {
        replyMap[d.id] = d.officialResponse || "";
      });
      setDialogReplies(replyMap);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function removeItem(url: string, label: string) {
    if (!confirm(`Hapus ${label} ini dari portal?`)) return;
    setSaving(true);
    try {
      const res = await fetch(url, { method: "DELETE" });
      if (res.ok) {
        onNotice(`${label} berhasil dihapus.`);
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation for 4 Pillars */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["stakeholders", "Jejaring Wisata", Users],
            ["partnerships", "Kemitraan UMKM", Handshake],
            ["agro", "Zona Potensi Agro", Sprout],
            ["drone", "Titik Drone 3D", Radar],
            ["bencana", "Zona Rawan & Dialog", ShieldAlert],
          ] as Array<[PillarSection, string, typeof Users]>
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSection(key)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
              section === key
                ? "bg-tanahLiek text-white border-tanahLiek"
                : "bg-white text-stone-700 border-stone-200 hover:border-songket"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="py-8 text-center text-sm text-paper-muted inline-flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-emeraldNagari" />
          Memuat data program 4 pilar…
        </div>
      )}

      {/* JEJARING PENGELOLA WISATA */}
      {!loading && section === "stakeholders" && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                const res = await fetch(
                  editStkId ? `/api/stakeholders/${editStkId}` : "/api/stakeholders",
                  {
                    method: editStkId ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(newStk),
                  }
                );
                if (res.ok) {
                  const wasEdit = Boolean(editStkId);
                  setEditStkId(null);
                  setNewStk(EMPTY_STK);
                  onNotice(
                    wasEdit
                      ? "Perubahan informasi pengelola wisata berhasil disimpan."
                      : "Data pengelola wisata baru berhasil ditambahkan."
                  );
                  await loadAll();
                }
              } finally {
                setSaving(false);
              }
            }}
            className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
          >
            <h3 className="font-serif text-lg font-bold text-emeraldNagari flex items-center gap-1.5">
              {editStkId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editStkId
                ? "Perbarui Informasi Pengelola Wisata"
                : "Tambah Jejaring Pengelola Wisata"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                required
                placeholder="Nama kelompok / pengelola *"
                value={newStk.name}
                onChange={(e) => setNewStk({ ...newStk, name: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                required
                placeholder="Peran dalam pariwisata *"
                value={newStk.role}
                onChange={(e) => setNewStk({ ...newStk, role: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <select
                value={newStk.jorong}
                onChange={(e) => setNewStk({ ...newStk, jorong: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              >
                {JORONG_LIST.map((j) => (
                  <option key={j}>{j}</option>
                ))}
              </select>
              <input
                placeholder="Jenis lembaga (Pokdarwis / Sanggar)"
                value={newStk.organizationType}
                onChange={(e) => setNewStk({ ...newStk, organizationType: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                placeholder="Mitra kolaborasi"
                value={newStk.collaborationWith}
                onChange={(e) => setNewStk({ ...newStk, collaborationWith: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                placeholder="No. WhatsApp"
                value={newStk.whatsapp}
                onChange={(e) => setNewStk({ ...newStk, whatsapp: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Deskripsi singkat peran & layanan"
              value={newStk.description}
              onChange={(e) => setNewStk({ ...newStk, description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs sm:text-sm font-semibold"
              >
                {editStkId ? "Simpan Perubahan" : "Simpan Data Pengelola"}
              </button>
              {editStkId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditStkId(null);
                    setNewStk(EMPTY_STK);
                  }}
                  className="px-4 py-2 rounded-lg border border-stone-300 bg-paper text-xs sm:text-sm font-semibold text-paper-ink"
                >
                  Batal Ubah
                </button>
              )}
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stakeholders.map((s) => (
              <div
                key={s.id}
                className="bg-white border border-stone-200 rounded-xl p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-songket">
                    {s.organizationType} · {s.jorong}
                  </div>
                  <div className="font-serif font-bold text-base text-paper-ink">{s.name}</div>
                  <div className="text-xs text-stone-700">{s.role}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditStkId(s.id);
                      setNewStk({
                        name: s.name,
                        role: s.role,
                        organizationType: s.organizationType,
                        jorong: s.jorong,
                        collaborationWith: s.collaborationWith,
                        whatsapp: s.whatsapp,
                        description: s.description,
                      });
                    }}
                    className="p-2 rounded-lg text-stone-500 hover:text-emeraldNagari hover:bg-emeraldNagari-soft"
                    title="Perbarui Informasi"
                    aria-label="Perbarui Informasi pengelola"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(`/api/stakeholders/${s.id}`, "Data pengelola wisata")}
                    className="p-2 rounded-lg text-stone-400 hover:text-marawa hover:bg-marawa-light"
                    title="Hapus"
                    aria-label="Hapus pengelola"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KEMITRAAN UMKM */}
      {!loading && section === "partnerships" && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                const res = await fetch(
                  editPrtId ? `/api/partnerships/${editPrtId}` : "/api/partnerships",
                  {
                    method: editPrtId ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(newPrt),
                  }
                );
                if (res.ok) {
                  const wasEdit = Boolean(editPrtId);
                  setEditPrtId(null);
                  setNewPrt(EMPTY_PRT);
                  onNotice(
                    wasEdit
                      ? "Perubahan informasi kemitraan UMKM berhasil disimpan."
                      : "Data kemitraan UMKM berhasil ditambahkan."
                  );
                  await loadAll();
                }
              } finally {
                setSaving(false);
              }
            }}
            className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
          >
            <h3 className="font-serif text-lg font-bold text-songket flex items-center gap-1.5">
              {editPrtId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editPrtId
                ? "Perbarui Informasi Kemitraan UMKM"
                : "Tambah Pemetaan Kemitraan UMKM"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                required
                placeholder="Nama UMKM / Kelompok *"
                value={newPrt.umkmName}
                onChange={(e) => setNewPrt({ ...newPrt, umkmName: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                required
                placeholder="Pemasok bahan baku *"
                value={newPrt.supplierName}
                onChange={(e) => setNewPrt({ ...newPrt, supplierName: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                required
                placeholder="Mitra pasar / distribusi *"
                value={newPrt.marketPartner}
                onChange={(e) => setNewPrt({ ...newPrt, marketPartner: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                placeholder="Sektor usaha"
                value={newPrt.sector}
                onChange={(e) => setNewPrt({ ...newPrt, sector: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <select
                value={newPrt.jorong}
                onChange={(e) => setNewPrt({ ...newPrt, jorong: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              >
                {JORONG_LIST.map((j) => (
                  <option key={j}>{j}</option>
                ))}
              </select>
              <input
                placeholder="No. WhatsApp"
                value={newPrt.whatsapp}
                onChange={(e) => setNewPrt({ ...newPrt, whatsapp: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Ringkasan rantai pasok & nilai tambah"
              value={newPrt.valueChainSummary}
              onChange={(e) => setNewPrt({ ...newPrt, valueChainSummary: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-songket hover:bg-tanahLiek text-white text-xs sm:text-sm font-semibold"
              >
                {editPrtId ? "Simpan Perubahan" : "Simpan Data Kemitraan"}
              </button>
              {editPrtId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditPrtId(null);
                    setNewPrt(EMPTY_PRT);
                  }}
                  className="px-4 py-2 rounded-lg border border-stone-300 bg-paper text-xs sm:text-sm font-semibold text-paper-ink"
                >
                  Batal Ubah
                </button>
              )}
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partnerships.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-stone-200 rounded-xl p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-emeraldNagari">
                    {p.sector} · {p.jorong}
                  </div>
                  <div className="font-serif font-bold text-base text-paper-ink">{p.umkmName}</div>
                  <div className="text-xs text-stone-600">
                    {p.supplierName} → <strong>{p.marketPartner}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditPrtId(p.id);
                      setNewPrt({
                        umkmName: p.umkmName,
                        sector: p.sector,
                        jorong: p.jorong,
                        supplierName: p.supplierName,
                        supplierRole: p.supplierRole,
                        marketPartner: p.marketPartner,
                        marketRole: p.marketRole,
                        valueChainSummary: p.valueChainSummary,
                        whatsapp: p.whatsapp,
                      });
                    }}
                    className="p-2 rounded-lg text-stone-500 hover:text-emeraldNagari hover:bg-emeraldNagari-soft"
                    title="Perbarui Informasi"
                    aria-label="Perbarui Informasi kemitraan"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(`/api/partnerships/${p.id}`, "Data kemitraan UMKM")}
                    className="p-2 rounded-lg text-stone-400 hover:text-marawa hover:bg-marawa-light"
                    title="Hapus"
                    aria-label="Hapus kemitraan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ZONA POTENSI AGRO */}
      {!loading && section === "agro" && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                const res = await fetch(
                  editAgroId ? `/api/agro-zones/${editAgroId}` : "/api/agro-zones",
                  {
                    method: editAgroId ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      ...newAgro,
                      elevationMin: Number(newAgro.elevationMin),
                      elevationMax: Number(newAgro.elevationMax),
                      areaHectares: Number(newAgro.areaHectares),
                      soilPh: Number(newAgro.soilPh),
                    }),
                  }
                );
                if (res.ok) {
                  const wasEdit = Boolean(editAgroId);
                  setEditAgroId(null);
                  setNewAgro(EMPTY_AGRO);
                  onNotice(
                    wasEdit
                      ? "Perubahan informasi zona potensi agro berhasil disimpan."
                      : "Zona potensi agro baru berhasil ditambahkan."
                  );
                  await loadAll();
                }
              } finally {
                setSaving(false);
              }
            }}
            className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
          >
            <h3 className="font-serif text-lg font-bold text-emeraldNagari flex items-center gap-1.5">
              {editAgroId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editAgroId
                ? "Perbarui Informasi Zona Potensi Agro"
                : "Tambah Zona Potensi Agro (Tani Lestari)"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                required
                placeholder="Nama zona lahan *"
                value={newAgro.name}
                onChange={(e) => setNewAgro({ ...newAgro, name: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                required
                placeholder="Komoditas unggulan *"
                value={newAgro.commodity}
                onChange={(e) => setNewAgro({ ...newAgro, commodity: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <select
                value={newAgro.jorong}
                onChange={(e) => setNewAgro({ ...newAgro, jorong: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              >
                {JORONG_LIST.map((j) => (
                  <option key={j}>{j}</option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Elevasi Min (mdpl)"
                value={newAgro.elevationMin}
                onChange={(e) => setNewAgro({ ...newAgro, elevationMin: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                type="number"
                placeholder="Elevasi Maks (mdpl)"
                value={newAgro.elevationMax}
                onChange={(e) => setNewAgro({ ...newAgro, elevationMax: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                type="number"
                step="0.1"
                placeholder="pH Tanah"
                value={newAgro.soilPh}
                onChange={(e) => setNewAgro({ ...newAgro, soilPh: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Deskripsi kecocokan tanah & iklim"
              value={newAgro.description}
              onChange={(e) => setNewAgro({ ...newAgro, description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs sm:text-sm font-semibold"
              >
                {editAgroId ? "Simpan Perubahan" : "Simpan Zona Agro"}
              </button>
              {editAgroId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditAgroId(null);
                    setNewAgro(EMPTY_AGRO);
                  }}
                  className="px-4 py-2 rounded-lg border border-stone-300 bg-paper text-xs sm:text-sm font-semibold text-paper-ink"
                >
                  Batal Ubah
                </button>
              )}
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agroZones.map((az) => (
              <div
                key={az.id}
                className="bg-white border border-stone-200 rounded-xl p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-songket">
                    {az.jorong} · {az.elevationMin}–{az.elevationMax} mdpl · pH {az.soilPh}
                  </div>
                  <div className="font-serif font-bold text-base text-paper-ink">{az.name}</div>
                  <div className="text-xs text-stone-700">{az.commodity}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditAgroId(az.id);
                      setNewAgro({
                        name: az.name,
                        commodity: az.commodity,
                        jorong: az.jorong,
                        elevationMin: String(az.elevationMin),
                        elevationMax: String(az.elevationMax),
                        areaHectares: String(az.areaHectares),
                        soilPh: String(az.soilPh),
                        description: az.description,
                      });
                    }}
                    className="p-2 rounded-lg text-stone-500 hover:text-emeraldNagari hover:bg-emeraldNagari-soft"
                    title="Perbarui Informasi"
                    aria-label="Perbarui Informasi zona agro"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(`/api/agro-zones/${az.id}`, "Zona potensi agro")}
                    className="p-2 rounded-lg text-stone-400 hover:text-marawa hover:bg-marawa-light"
                    title="Hapus"
                    aria-label="Hapus zona agro"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TITIK DRONE 3D */}
      {!loading && section === "drone" && (
        <div className="space-y-4">
          {editDroneId && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                try {
                  const res = await fetch(`/api/drone-points/${editDroneId}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      title: editDrone.title,
                      category: editDrone.category,
                      jorong: editDrone.jorong,
                      elevation: Number(editDrone.elevation) || 930,
                      description: editDrone.description,
                    }),
                  });
                  if (res.ok) {
                    setEditDroneId(null);
                    onNotice("Perubahan informasi titik pemetaan udara berhasil disimpan.");
                    await loadAll();
                  }
                } finally {
                  setSaving(false);
                }
              }}
              className="bg-white border border-songket/40 rounded-2xl p-5 space-y-3"
            >
              <h3 className="font-serif text-lg font-bold text-tanahLiek flex items-center gap-1.5">
                <Pencil className="w-4 h-4" />
                Perbarui Informasi Titik Pemetaan Udara
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  required
                  placeholder="Nama titik *"
                  value={editDrone.title}
                  onChange={(e) => setEditDrone({ ...editDrone, title: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper sm:col-span-2"
                />
                <select
                  value={editDrone.category}
                  onChange={(e) =>
                    setEditDrone({ ...editDrone, category: e.target.value as DroneCategory })
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                >
                  {(Object.keys(DRONE_CATEGORY_META) as DroneCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {DRONE_CATEGORY_META[cat].shortLabel}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Elevasi (mdpl)"
                  value={editDrone.elevation}
                  onChange={(e) => setEditDrone({ ...editDrone, elevation: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Keterangan titik"
                value={editDrone.description}
                onChange={(e) => setEditDrone({ ...editDrone, description: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-tanahLiek hover:bg-songket text-white text-xs font-semibold"
                >
                  Simpan Perubahan
                </button>
                <button
                  type="button"
                  onClick={() => setEditDroneId(null)}
                  className="px-4 py-2 rounded-lg border border-stone-300 bg-paper text-xs font-semibold"
                >
                  Batal Ubah
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dronePoints.map((pt) => {
              const meta = DRONE_CATEGORY_META[pt.category];
              return (
                <div
                  key={pt.id}
                  className="bg-white border border-stone-200 rounded-xl p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold" style={{ color: meta.color }}>
                      {meta.shortLabel} · {Math.round(pt.elevation)} mdpl · {pt.jorong}
                    </div>
                    <div className="font-serif font-bold text-base text-paper-ink">{pt.title}</div>
                    <p className="text-xs text-stone-600 line-clamp-2">{pt.description}</p>
                    <div className="text-[11px] text-paper-muted font-mono">
                      {pt.lat.toFixed(5)}, {pt.lng.toFixed(5)} · {pt.reporterName}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditDroneId(pt.id);
                        setEditDrone({
                          title: pt.title,
                          category: pt.category,
                          jorong: pt.jorong,
                          elevation: String(Math.round(pt.elevation)),
                          description: pt.description,
                        });
                      }}
                      className="p-2 rounded-lg text-stone-500 hover:text-emeraldNagari hover:bg-emeraldNagari-soft"
                      title="Perbarui Informasi"
                      aria-label="Perbarui Informasi titik drone"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(`/api/drone-points/${pt.id}`, "Titik pemetaan udara")}
                      className="p-2 rounded-lg text-stone-400 hover:text-marawa hover:bg-marawa-light"
                      title="Hapus"
                      aria-label="Hapus titik drone"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ZONA RAWAN & FORUM DIALOG WARGA */}
      {!loading && section === "bencana" && (
        <div className="space-y-8">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                const res = await fetch(
                  editHazId ? `/api/hazard-zones/${editHazId}` : "/api/hazard-zones",
                  {
                    method: editHazId ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(newHaz),
                  }
                );
                if (res.ok) {
                  const wasEdit = Boolean(editHazId);
                  setEditHazId(null);
                  setNewHaz(EMPTY_HAZ);
                  onNotice(
                    wasEdit
                      ? "Perubahan informasi zona rawan bencana berhasil disimpan."
                      : "Zona rawan bencana baru berhasil disimpan."
                  );
                  await loadAll();
                }
              } finally {
                setSaving(false);
              }
            }}
            className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
          >
            <h3 className="font-serif text-lg font-bold text-marawa flex items-center gap-1.5">
              {editHazId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editHazId ? "Perbarui Informasi Zona Rawan Bencana" : "Tambah Zona Rawan Bencana"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                required
                placeholder="Nama zona rawan *"
                value={newHaz.name}
                onChange={(e) => setNewHaz({ ...newHaz, name: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <input
                placeholder="Jenis ancaman"
                value={newHaz.hazardType}
                onChange={(e) => setNewHaz({ ...newHaz, hazardType: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              />
              <select
                value={newHaz.riskLevel}
                onChange={(e) => setNewHaz({ ...newHaz, riskLevel: e.target.value as RiskLevel })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              >
                <option value="TINGGI">Risiko Tinggi</option>
                <option value="SEDANG">Risiko Sedang</option>
                <option value="WASPADA">Waspada</option>
              </select>
              <select
                value={newHaz.jorong}
                onChange={(e) => setNewHaz({ ...newHaz, jorong: e.target.value })}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
              >
                {JORONG_LIST.map((j) => (
                  <option key={j}>{j}</option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Panduan mitigasi & arah evakuasi warga"
              value={newHaz.mitigationGuide}
              onChange={(e) => setNewHaz({ ...newHaz, mitigationGuide: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-marawa hover:bg-red-900 text-white text-xs sm:text-sm font-semibold"
              >
                {editHazId ? "Simpan Perubahan" : "Simpan Zona Rawan"}
              </button>
              {editHazId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditHazId(null);
                    setNewHaz(EMPTY_HAZ);
                  }}
                  className="px-4 py-2 rounded-lg border border-stone-300 bg-paper text-xs sm:text-sm font-semibold text-paper-ink"
                >
                  Batal Ubah
                </button>
              )}
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {hazardZones.map((hz) => (
              <div
                key={hz.id}
                className="bg-white border border-stone-200 rounded-xl p-4 flex items-start justify-between gap-2"
              >
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-marawa">
                    Risiko {hz.riskLevel} · {hz.jorong}
                  </span>
                  <div className="font-serif font-bold text-sm text-paper-ink">{hz.name}</div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditHazId(hz.id);
                      setNewHaz({
                        name: hz.name,
                        hazardType: hz.hazardType,
                        riskLevel: hz.riskLevel,
                        jorong: hz.jorong,
                        mitigationGuide: hz.mitigationGuide,
                        targetEvacName: hz.targetEvacName,
                      });
                    }}
                    className="p-1.5 rounded-lg text-stone-500 hover:text-emeraldNagari"
                    title="Perbarui Informasi"
                    aria-label="Perbarui Informasi zona rawan"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(`/api/hazard-zones/${hz.id}`, "Zona rawan bencana")}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-marawa"
                    title="Hapus"
                    aria-label="Hapus zona rawan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Tanggapi Forum Dialog Warga */}
          <div className="space-y-4">
            <h3 className="font-serif text-xl font-bold text-paper-ink inline-flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emeraldNagari" />
              Kelola Forum Dialog Warga Pascabencana ({dialogs.length})
            </h3>

            {dialogs.map((d) => (
              <div
                key={d.id}
                className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-emeraldNagari">
                      {d.authorName} ({d.authorRole}) · {d.jorong} · {formatDateId(d.createdAt)}
                    </div>
                    <h4 className="font-serif font-bold text-lg text-paper-ink">{d.topic}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {(["TERBUKA", "DITINDAKLANJUTI", "TERLAKSANA"] as DialogStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/dialogs/${d.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status: st }),
                            });
                            onNotice(`Status dialog diperbarui menjadi ${st}.`);
                            await loadAll();
                          }}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                            d.status === st
                              ? "bg-emeraldNagari text-white border-emeraldNagari"
                              : "bg-paper text-stone-600 border-stone-200"
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(`/api/dialogs/${d.id}`, "Entri dialog warga")}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-marawa"
                      title="Hapus"
                      aria-label="Hapus dialog"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-stone-700">{d.message}</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={dialogReplies[d.id] ?? ""}
                    onChange={(e) =>
                      setDialogReplies((prev) => ({ ...prev, [d.id]: e.target.value }))
                    }
                    placeholder="Tulis tanggapan resmi Pemerintah Nagari / KSB…"
                    className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-lg border border-stone-300 bg-paper"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/dialogs/${d.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          officialResponse: dialogReplies[d.id] || "",
                        }),
                      });
                      onNotice("Tanggapan resmi berhasil disimpan.");
                      await loadAll();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emeraldNagari text-white text-xs font-semibold shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Simpan Tanggapan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
