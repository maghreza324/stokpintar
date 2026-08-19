"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export interface TransaksiRow {
  id: string;
  tanggal: string;
  jumlahTerjual: number;
  hargaJualSaatTransaksi: number;
  barang: { nama: string; satuan: string };
}

export function PenjualanTable({ transaksi }: { transaksi: TransaksiRow[] }) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    if (!confirm("Hapus transaksi ini? Stok barang akan dikembalikan.")) return;

    setDeletingId(id);
    const res = await fetch(`/api/transaksi/${id}`, { method: "DELETE" });
    setDeletingId(null);

    if (res.ok) {
      router.refresh();
    } else {
      alert("Gagal menghapus transaksi");
    }
  }

  if (transaksi.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">
        Belum ada transaksi penjualan yang tercatat.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-800">
      <table className="w-full text-sm">
        <thead className="bg-slate-900 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Tanggal</th>
            <th className="px-4 py-3">Barang</th>
            <th className="px-4 py-3 text-right">Jumlah</th>
            <th className="px-4 py-3 text-right">Harga Jual</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {transaksi.map((t) => (
            <tr key={t.id}>
              <td className="px-4 py-3 text-slate-400">
                {new Date(t.tanggal).toLocaleDateString("id-ID")}
              </td>
              <td className="px-4 py-3 font-medium text-slate-100">
                {t.barang.nama} <span className="text-slate-400">({t.barang.satuan})</span>
              </td>
              <td className="px-4 py-3 text-right text-slate-400">{t.jumlahTerjual}</td>
              <td className="px-4 py-3 text-right text-slate-400">
                Rp{t.hargaJualSaatTransaksi.toLocaleString("id-ID")}
              </td>
              <td className="px-4 py-3 text-right">
                <button
                  onClick={() => handleDelete(t.id)}
                  disabled={deletingId === t.id}
                  className="text-red-400 hover:underline disabled:opacity-50"
                >
                  Hapus
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
