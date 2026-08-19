import Link from "next/link";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { TrendChart, TrendPoint } from "@/components/charts/TrendChart";
import { agregasiMingguan } from "@/lib/prediction";

const STOK_MENIPIS_THRESHOLD = 5;

export default async function DashboardPage() {
  const [totalBarang, semuaTransaksi, barangMenipis, terlarisRaw] = await Promise.all([
    db.barang.count(),
    db.transaksi.findMany({ select: { tanggal: true, jumlahTerjual: true } }),
    db.barang.findMany({
      where: { stokSaatIni: { lte: STOK_MENIPIS_THRESHOLD } },
      orderBy: { stokSaatIni: "asc" },
      select: { id: true, nama: true, satuan: true, stokSaatIni: true },
    }),
    db.transaksi.groupBy({
      by: ["barangId"],
      _sum: { jumlahTerjual: true },
      orderBy: { _sum: { jumlahTerjual: "desc" } },
      take: 5,
    }),
  ]);

  const barangDetail = await db.barang.findMany({
    where: { id: { in: terlarisRaw.map((t) => t.barangId) } },
    select: { id: true, nama: true, satuan: true },
  });

  const barangTerlaris = terlarisRaw.map((t) => {
    const barang = barangDetail.find((b) => b.id === t.barangId);
    return {
      nama: barang?.nama ?? "-",
      satuan: barang?.satuan ?? "",
      total: t._sum.jumlahTerjual ?? 0,
    };
  });

  const mingguan = agregasiMingguan(semuaTransaksi);
  const chartData: TrendPoint[] = mingguan.map((m) => ({
    periode: format(m.periodeMulai, "d MMM", { locale: id }),
    aktual: m.totalTerjual,
    prediksi: null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Ringkasan performa toko Anda.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs uppercase text-slate-500">Total Barang</p>
          <p className="mt-1 text-3xl font-semibold text-slate-100">{totalBarang}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase text-slate-500">Barang Terlaris</p>
          <p className="mt-1 truncate text-lg font-semibold text-slate-100">
            {barangTerlaris[0]?.nama ?? "-"}
          </p>
          {barangTerlaris[0] && (
            <p className="text-xs text-slate-500">
              {barangTerlaris[0].total} {barangTerlaris[0].satuan} terjual
            </p>
          )}
        </Card>
        <Card>
          <p className="text-xs uppercase text-slate-500">Stok Menipis</p>
          <p className="mt-1 text-3xl font-semibold text-amber-400">{barangMenipis.length}</p>
          <p className="text-xs text-slate-500">barang perlu di-restock</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-sm font-medium text-slate-300">
            Tren Penjualan Keseluruhan (mingguan)
          </h2>
          {chartData.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada data transaksi.</p>
          ) : (
            <TrendChart data={chartData} />
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-sm font-medium text-slate-300">Barang Perlu Direstock</h2>
          {barangMenipis.length === 0 ? (
            <p className="text-sm text-slate-500">Semua stok masih aman.</p>
          ) : (
            <ul className="space-y-2">
              {barangMenipis.map((b) => (
                <li key={b.id} className="flex items-center justify-between text-sm">
                  <Link href={`/barang/${b.id}`} className="text-slate-300 hover:text-brand-400">
                    {b.nama}
                  </Link>
                  <span className="font-medium text-amber-400">
                    {b.stokSaatIni} {b.satuan}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-medium text-slate-100">5 Barang Terlaris</h2>
        <Card>
          {barangTerlaris.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada transaksi penjualan.</p>
          ) : (
            <ol className="space-y-2">
              {barangTerlaris.map((b, i) => (
                <li key={i} className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">
                    {i + 1}. {b.nama}
                  </span>
                  <span className="font-medium text-slate-100">
                    {b.total} {b.satuan}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
