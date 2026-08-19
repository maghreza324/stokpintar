import { db } from "@/lib/db";
import { PrediksiView } from "@/components/prediksi/PrediksiView";

export default async function PrediksiPage() {
  const barangList = await db.barang.findMany({
    orderBy: { nama: "asc" },
    select: { id: true, nama: true, satuan: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Prediksi &amp; Tren</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pilih barang untuk melihat tren penjualan aktual dan prediksi permintaan periode
          berikutnya.
        </p>
      </div>

      {barangList.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">
          Belum ada barang. Tambahkan barang di menu Data Barang terlebih dahulu.
        </p>
      ) : (
        <PrediksiView barangList={barangList} />
      )}
    </div>
  );
}
