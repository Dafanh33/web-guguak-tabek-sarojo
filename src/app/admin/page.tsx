import type { Metadata } from "next";
import { getAdminSession } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Panel Admin Wali Nagari & Moderasi",
  description:
    "Panel moderasi pengajuan titik lokasi, UMKM, destinasi wisata, dan laporan warga Nagari Guguak Tabek Sarojo.",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <AdminDashboardClient
        initialAuthenticated={Boolean(session)}
        initialUser={
          session ? { email: session.email, name: session.name } : null
        }
      />
    </div>
  );
}
