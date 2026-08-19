import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { BarangForm } from "@/components/barang/BarangForm";

export default async function EditBarangPage({ params }: { params: { id: string } }) {
  const barang = await db.barang.findUnique({ where: { id: params.id } });
  if (!barang) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Edit Barang</h1>
        <p className="mt-1 text-sm text-slate-500">{barang.nama}</p>
      </div>
      <BarangForm
        barangId={barang.id}
        initialValues={{
          nama: barang.nama,
          kategori: barang.kategori,
          satuan: barang.satuan,
          harga: barang.harga,
          stokAwal: barang.stokAwal,
          stokSaatIni: barang.stokSaatIni,
        }}
      />
    </div>
  );
}
