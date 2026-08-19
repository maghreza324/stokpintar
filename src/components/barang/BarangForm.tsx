"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface BarangFormValues {
  nama: string;
  kategori: string;
  satuan: string;
  harga: number;
  stokAwal: number;
  stokSaatIni: number;
}

const EMPTY_FORM: BarangFormValues = {
  nama: "",
  kategori: "",
  satuan: "pcs",
  harga: 0,
  stokAwal: 0,
  stokSaatIni: 0,
};

export function BarangForm({
  barangId,
  initialValues,
}: {
  barangId?: string;
  initialValues?: BarangFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState<BarangFormValues>(initialValues ?? EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isEdit = Boolean(barangId);

  function update<K extends keyof BarangFormValues>(key: K, value: BarangFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch(isEdit ? `/api/barang/${barangId}` : "/api/barang", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal menyimpan barang");
      return;
    }

    router.push("/barang");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-300">Nama Barang</label>
        <Input
          value={values.nama}
          onChange={(e) => update("nama", e.target.value)}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-300">Kategori</label>
          <Input
            value={values.kategori}
            onChange={(e) => update("kategori", e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-300">Satuan</label>
          <Input
            value={values.satuan}
            onChange={(e) => update("satuan", e.target.value)}
            placeholder="pcs / kg / box"
            required
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-300">Harga Jual (Rp)</label>
        <Input
          type="number"
          min={0}
          step="any"
          value={values.harga}
          onChange={(e) => update("harga", Number(e.target.value))}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-300">Stok Awal</label>
          <Input
            type="number"
            min={0}
            step="any"
            value={values.stokAwal}
            onChange={(e) => update("stokAwal", Number(e.target.value))}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-300">Stok Saat Ini</label>
          <Input
            type="number"
            min={0}
            step="any"
            value={values.stokSaatIni}
            onChange={(e) => update("stokSaatIni", Number(e.target.value))}
          />
        </div>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Barang"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.push("/barang")}>
          Batal
        </Button>
      </div>
    </form>
  );
}
