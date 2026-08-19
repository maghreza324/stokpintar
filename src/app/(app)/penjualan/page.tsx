import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { PenjualanForm } from "@/components/penjualan/PenjualanForm";
import { PenjualanTable } from "@/components/penjualan/PenjualanTable";

export default async function PenjualanPage() {
  const [barangList, transaksi] = await Promise.all([
    db.barang.findMany({
      orderBy: { nama: "asc" },
      select: { id: true, nama: true, satuan: true, harga: true },
    }),
    db.transaksi.findMany({
      orderBy: { tanggal: "desc" },
      take: 50,
      include: { barang: { select: { nama: true, satuan: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Input Penjualan</h1>
        <p className="mt-1 text-sm text-slate-500">
          Catat transaksi penjualan harian. Semakin rutin diisi, semakin akurat prediksinya.
        </p>
      </div>

      <Card>
        <PenjualanForm barangList={barangList} />
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-medium text-slate-100">Transaksi Terbaru</h2>
        <PenjualanTable
          transaksi={transaksi.map((t) => ({ ...t, tanggal: t.tanggal.toISOString() }))}
        />
      </div>
    </div>
  );
}
