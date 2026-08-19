import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Sidebar } from "@/components/layout/Sidebar";

// Layout ini menaungi semua halaman terproteksi (dashboard, barang,
// penjualan, prediksi). middleware.ts sudah memblokir akses tanpa session,
// pengecekan di sini untuk mendapatkan data user yang sedang login.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar email={session.email} />
      <main className="flex-1 overflow-y-auto px-8 py-8">{children}</main>
    </div>
  );
}
