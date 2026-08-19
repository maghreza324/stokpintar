import Link from "next/link";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/Button";
import { BarangTable } from "@/components/barang/BarangTable";

export default async function BarangPage() {
  const barang = await db.barang.findMany({
    orderBy: { nama: "asc" },
    select: { id: true, nama: true, kategori: true, satuan: true, harga: true, stokSaatIni: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Data Barang</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola daftar barang beserta kategori, satuan, harga, dan stok saat ini.
          </p>
        </div>
        <Link href="/barang/baru">
          <Button>+ Tambah Barang</Button>
        </Link>
      </div>

      <BarangTable barang={barang} />
    </div>
  );
}
