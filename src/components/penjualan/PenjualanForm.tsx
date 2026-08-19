"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";

export interface BarangOption {
  id: string;
  nama: string;
  satuan: string;
  harga: number;
}

interface Baris {
  key: string;
  tanggal: string;
  jumlahTerjual: number;
}

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function barisBaru(): Baris {
  return { key: crypto.randomUUID(), tanggal: todayInputValue(), jumlahTerjual: 1 };
}

function formatTanggalIndonesia(value: string) {
  if (!value) return "";
  const tanggal = new Date(`${value}T00:00:00`);
  if (Number.isNaN(tanggal.getTime())) return "";
  return format(tanggal, "EEEE, d MMMM yyyy", { locale: id });
}

export function PenjualanForm({ barangList }: { barangList: BarangOption[] }) {
  const router = useRouter();
  const [barangId, setBarangId] = useState(barangList[0]?.id ?? "");
  const [hargaJual, setHargaJual] = useState<number>(barangList[0]?.harga ?? 0);
  const [baris, setBaris] = useState<Baris[]>([barisBaru()]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleBarangChange(id: string) {
    setBarangId(id);
    const barang = barangList.find((b) => b.id === id);
    if (barang) setHargaJual(barang.harga);
  }

  function updateBaris(key: string, patch: Partial<Baris>) {
    setBaris((prev) => prev.map((b) => (b.key === key ? { ...b, ...patch } : b)));
  }

  function tambahBaris() {
    setBaris((prev) => [...prev, baisBerikutnya(prev)]);
  }

  function baisBerikutnya(prev: Baris[]): Baris {
    const terakhir = prev[prev.length - 1];
    return { key: crypto.randomUUID(), tanggal: terakhir?.tanggal ?? todayInputValue(), jumlahTerjual: 1 };
  }

  function hapusBaris(key: string) {
    setBaris((prev) => (prev.length > 1 ? prev.filter((b) => b.key !== key) : prev));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!barangId) {
      setError("Tambahkan data barang terlebih dahulu sebelum mencatat penjualan.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/transaksi/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        barangId,
        hargaJualSaatTransaksi: hargaJual,
        rows: baris.map((b) => ({ tanggal: b.tanggal, jumlahTerjual: b.jumlahTerjual })),
      }),
    });
    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal menyimpan transaksi");
      return;
    }

    const data = await res.json();
    setSuccess(`${data.jumlahTersimpan} transaksi tersimpan.`);
    setBaris([baisBerikutnya(baris)]);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-300">Barang</label>
          <Select value={barangId} onChange={(e) => handleBarangChange(e.target.value)} required>
            {barangList.length === 0 && <option value="">Belum ada barang</option>}
            {barangList.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nama} ({b.satuan})
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-300">Harga Jual (Rp)</label>
          <Input
            type="number"
            min={0}
            step="any"
            value={hargaJual}
            onChange={(e) => setHargaJual(Number(e.target.value))}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium text-slate-300">
            Tanggal &amp; Jumlah Terjual
          </label>
          <button
            type="button"
            onClick={tambahBaris}
            className="text-sm font-medium text-brand-400 hover:underline"
          >
            + Tambah Baris
          </button>
        </div>

        {baris.map((b) => (
          <div key={b.key} className="flex flex-wrap items-start gap-3 rounded-lg border border-slate-800 p-3">
            <div className="min-w-[10rem]">
              <Input
                type="date"
                value={b.tanggal}
                onChange={(e) => updateBaris(b.key, { tanggal: e.target.value })}
                required
              />
              <p className="mt-1 text-xs text-slate-500">
                {formatTanggalIndonesia(b.tanggal) || "Pilih tanggal"}
              </p>
            </div>

            <div className="w-32">
              <Input
                type="number"
                min={1}
                step="any"
                placeholder="Jumlah"
                value={b.jumlahTerjual}
                onChange={(e) => updateBaris(b.key, { jumlahTerjual: Number(e.target.value) })}
                required
              />
            </div>

            <button
              type="button"
              onClick={() => hapusBaris(b.key)}
              disabled={baris.length === 1}
              className="mt-2 text-sm text-red-400 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
            >
              Hapus
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center">
        <Button type="submit" disabled={loading || barangList.length === 0}>
          {loading ? "Menyimpan..." : `Catat ${baris.length > 1 ? `${baris.length} Transaksi` : "Penjualan"}`}
        </Button>
        {error && <p className="ml-4 text-sm text-red-400">{error}</p>}
        {success && <p className="ml-4 text-sm text-emerald-400">{success}</p>}
      </div>
    </form>
  );
}
