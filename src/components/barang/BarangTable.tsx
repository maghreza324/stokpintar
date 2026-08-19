"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export interface BarangRow {
  id: string;
  nama: string;
  kategori: string;
  satuan: string;
  harga: number;
  stokSaatIni: number;
}

export function BarangTable({ barang }: { barang: BarangRow[] }) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(id: string, nama: string) {
    if (!confirm(`Hapus barang "${nama}"? Riwayat transaksinya juga akan terhapus.`)) return;

    setDeletingId(id);
    const res = await fetch(`/api/barang/${id}`, { method: "DELETE" });
    setDeletingId(null);

    if (res.ok) {
      router.refresh();
    } else {
      alert("Gagal menghapus barang");
    }
  }

  if (barang.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">
        Belum ada barang. Tambahkan barang pertama Anda.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-800">
      <table className="w-full text-sm">
        <thead className="bg-slate-900 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Nama</th>
            <th className="px-4 py-3">Kategori</th>
            <th className="px-4 py-3">Satuan</th>
            <th className="px-4 py-3 text-right">Harga</th>
            <th className="px-4 py-3 text-right">Stok Saat Ini</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {barang.map((b) => (
            <tr key={b.id} className={b.stokSaatIni <= 5 ? "bg-amber-500/10" : undefined}>
              <td className="px-4 py-3 font-medium text-slate-100">{b.nama}</td>
              <td className="px-4 py-3 text-slate-400">{b.kategori}</td>
              <td className="px-4 py-3 text-slate-400">{b.satuan}</td>
              <td className="px-4 py-3 text-right text-slate-400">
                Rp{b.harga.toLocaleString("id-ID")}
              </td>
              <td className="px-4 py-3 text-right">
                <span className={b.stokSaatIni <= 5 ? "font-semibold text-amber-400" : "text-slate-400"}>
                  {b.stokSaatIni}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-3">
                  <Link href={`/barang/${b.id}`} className="text-brand-400 hover:underline">
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(b.id, b.nama)}
                    disabled={deletingId === b.id}
                    className="text-red-400 hover:underline disabled:opacity-50"
                  >
                    Hapus
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
