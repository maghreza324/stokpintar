import { BarangForm } from "@/components/barang/BarangForm";

export default function BarangBaruPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Tambah Barang</h1>
        <p className="mt-1 text-sm text-slate-500">Isi data barang baru di bawah ini.</p>
      </div>
      <BarangForm />
    </div>
  );
}
