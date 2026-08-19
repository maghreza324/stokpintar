"use client";

import { useEffect, useState } from "react";
import { format, subWeeks, subYears } from "date-fns";
import { id } from "date-fns/locale";
import clsx from "clsx";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { TrendChart, TrendPoint } from "@/components/charts/TrendChart";
import { METODE_INFO, MetodePrediksi } from "@/lib/prediction";

export interface BarangOption {
  id: string;
  nama: string;
  satuan: string;
}

interface PeriodePrediksiJson {
  periodeMulai: string;
  periodeAkhir: string;
  nilai: number;
}

interface PrediksiResponse {
  cukupData: boolean;
  jumlahMingguData: number;
  prediksi: number | null;
  periodeMulai: string;
  periodeAkhir: string;
  metode: MetodePrediksi;
  mingguan: { periodeMulai: string; totalTerjual: number }[];
  prediksiSeri: PeriodePrediksiJson[];
}

const METODE_OPTIONS = Object.entries(METODE_INFO) as [MetodePrediksi, (typeof METODE_INFO)[MetodePrediksi]][];

const HORIZON_OPTIONS = [
  { value: 1, label: "1 Minggu" },
  { value: 4, label: "1 Bulan (4 minggu)" },
  { value: 12, label: "3 Bulan (12 minggu)" },
  { value: 26, label: "6 Bulan (26 minggu)" },
  { value: 52, label: "1 Tahun (52 minggu)" },
];

function toDateInputValue(d: Date) {
  return d.toISOString().slice(0, 10);
}

const RENTANG_PRESET = [
  { key: "4w", label: "4 Minggu", dari: () => subWeeks(new Date(), 4) },
  { key: "12w", label: "12 Minggu", dari: () => subWeeks(new Date(), 12) },
  { key: "1y", label: "1 Tahun", dari: () => subYears(new Date(), 1) },
] as const;

export function PrediksiView({ barangList }: { barangList: BarangOption[] }) {
  const [barangId, setBarangId] = useState(barangList[0]?.id ?? "");
  const [metode, setMetode] = useState<MetodePrediksi>("seasonal_naive");
  const [horizon, setHorizon] = useState(1);
  const [dariTanggal, setDariTanggal] = useState("");
  const [sampaiTanggal, setSampaiTanggal] = useState("");
  const [presetAktif, setPresetAktif] = useState<string | null>("all");
  const [data, setData] = useState<PrediksiResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const [analisa, setAnalisa] = useState<string | null>(null);
  const [analisaLoading, setAnalisaLoading] = useState(false);
  const [analisaError, setAnalisaError] = useState<string | null>(null);

  const queryString = (() => {
    const params = new URLSearchParams({ metode, horizon: String(horizon) });
    if (dariTanggal) params.set("dari", dariTanggal);
    if (sampaiTanggal) params.set("sampai", sampaiTanggal);
    return params.toString();
  })();

  useEffect(() => {
    if (!barangId) return;
    setLoading(true);
    // Ganti filter/metode/horizon = hasil analisa sebelumnya sudah tidak relevan lagi.
    setAnalisa(null);
    setAnalisaError(null);

    fetch(`/api/prediksi/${barangId}?${queryString}`)
      .then((res) => res.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barangId, queryString]);

  async function buatAnalisa() {
    if (!barangId) return;
    setAnalisaLoading(true);
    setAnalisaError(null);
    try {
      const res = await fetch(`/api/prediksi/${barangId}/analisa?${queryString}`);
      const json = await res.json();
      if (!res.ok) {
        setAnalisaError(json.error ?? "Gagal membuat analisa.");
        return;
      }
      setAnalisa(json.analisa);
    } catch {
      setAnalisaError("Gagal menghubungi server. Coba lagi.");
    } finally {
      setAnalisaLoading(false);
    }
  }

  const adaFilterTanggal = Boolean(dariTanggal || sampaiTanggal);
  function resetFilterTanggal() {
    setDariTanggal("");
    setSampaiTanggal("");
    setPresetAktif("all");
  }
  function terapkanPreset(preset: (typeof RENTANG_PRESET)[number]) {
    setDariTanggal(toDateInputValue(preset.dari()));
    setSampaiTanggal("");
    setPresetAktif(preset.key);
  }
  function handleTanggalManual(patch: { dari?: string; sampai?: string }) {
    if (patch.dari !== undefined) setDariTanggal(patch.dari);
    if (patch.sampai !== undefined) setSampaiTanggal(patch.sampai);
    setPresetAktif(null);
  }

  const barangTerpilih = barangList.find((b) => b.id === barangId);

  const adaPrediksi = Boolean(data?.cukupData && data.prediksiSeri.length > 0);

  const chartData: TrendPoint[] = data
    ? [
        ...data.mingguan.map((m, idx) => {
          const isTitikTerakhir = idx === data.mingguan.length - 1;
          return {
            periode: format(new Date(m.periodeMulai), "d MMM", { locale: id }),
            aktual: m.totalTerjual,
            // Titik aktual terakhir juga diisi di seri prediksi (nilai sama) supaya
            // garis putus-putus prediksi tersambung visual dari tren aktual,
            // bukan cuma satu titik lepas di ujung grafik yang nyaris tak terlihat.
            prediksi: isTitikTerakhir && adaPrediksi ? m.totalTerjual : null,
          };
        }),
        ...(adaPrediksi
          ? data!.prediksiSeri.map((p) => ({
              periode: format(new Date(p.periodeMulai), "d MMM", { locale: id }),
              aktual: null,
              prediksi: p.nilai,
            }))
          : []),
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4">
        <div className="max-w-xs flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-300">Pilih Barang</label>
          <Select value={barangId} onChange={(e) => setBarangId(e.target.value)}>
            {barangList.length === 0 && <option value="">Belum ada barang</option>}
            {barangList.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nama}
              </option>
            ))}
          </Select>
        </div>

        <div className="max-w-xs flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-300">Metode Prediksi</label>
          <Select value={metode} onChange={(e) => setMetode(e.target.value as MetodePrediksi)}>
            {METODE_OPTIONS.map(([key, info]) => (
              <option key={key} value={key}>
                {info.label}
              </option>
            ))}
          </Select>
          <p className="mt-1 text-xs text-slate-500">{METODE_INFO[metode].deskripsi}</p>
        </div>

        <div className="max-w-xs flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-300">Horizon Prediksi</label>
          <Select value={horizon} onChange={(e) => setHorizon(Number(e.target.value))}>
            {HORIZON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <p className="mt-1 text-xs text-slate-500">Seberapa jauh prediksi ditampilkan ke depan.</p>
        </div>

        <div className="max-w-xs flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-300">Dari Tanggal</label>
          <Input type="date" value={dariTanggal} onChange={(e) => handleTanggalManual({ dari: e.target.value })} />
        </div>

        <div className="max-w-xs flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-300">Sampai Tanggal</label>
          <Input
            type="date"
            value={sampaiTanggal}
            onChange={(e) => handleTanggalManual({ sampai: e.target.value })}
          />
          {adaFilterTanggal && (
            <button
              type="button"
              onClick={resetFilterTanggal}
              className="mt-1 text-xs font-medium text-brand-400 hover:underline"
            >
              Reset rentang tanggal
            </button>
          )}
        </div>

        <div className="w-full">
          <label className="mb-1 block text-sm font-medium text-slate-300">Rentang Cepat (data historis)</label>
          <div className="flex flex-wrap gap-2">
            {RENTANG_PRESET.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => terapkanPreset(preset)}
                className={clsx(
                  "rounded-full border px-3 py-1 text-xs font-medium transition",
                  presetAktif === preset.key
                    ? "border-brand-500 bg-brand-500/15 text-brand-400"
                    : "border-slate-700 text-slate-400 hover:bg-slate-800",
                )}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilterTanggal}
              className={clsx(
                "rounded-full border px-3 py-1 text-xs font-medium transition",
                presetAktif === "all"
                  ? "border-brand-500 bg-brand-500/15 text-brand-400"
                  : "border-slate-700 text-slate-400 hover:bg-slate-800",
              )}
            >
              Semua Data
            </button>
          </div>
        </div>
      </div>

      {loading && <p className="text-sm text-slate-500">Memuat prediksi...</p>}

      {!loading && data && (
        <>
          {!data.cukupData ? (
            <Card className="border border-amber-500/30 bg-amber-500/10">
              <p className="text-sm text-amber-300">
                Data historis barang ini baru {data.jumlahMingguData} minggu. Prediksi baru
                dihitung setelah minimal 8 minggu data transaksi tersedia (lihat NFR "Ketersediaan
                data minimum" di PRD).
              </p>
            </Card>
          ) : (
            <Card className="flex flex-wrap items-center gap-8">
              <div>
                <p className="text-xs uppercase text-slate-500">Prediksi Periode Berikutnya</p>
                <p className="text-2xl font-semibold text-slate-100">
                  {data.prediksi} {barangTerpilih?.satuan}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">Rentang Prediksi</p>
                <p className="text-sm text-slate-300">
                  {format(new Date(data.periodeMulai), "d MMM yyyy", { locale: id })} –{" "}
                  {format(
                    new Date(data.prediksiSeri[data.prediksiSeri.length - 1]?.periodeAkhir ?? data.periodeAkhir),
                    "d MMM yyyy",
                    { locale: id },
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">Metode</p>
                <p className="text-sm text-slate-300">
                  {METODE_INFO[data.metode]?.label ?? data.metode} ({data.jumlahMingguData} minggu data)
                </p>
              </div>
            </Card>
          )}

          <Card>
            <h2 className="mb-4 text-sm font-medium text-slate-300">
              Tren Penjualan Aktual vs. Prediksi (mingguan)
            </h2>
            {chartData.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data transaksi untuk barang ini.</p>
            ) : (
              <TrendChart data={chartData} />
            )}
          </Card>

          {data.cukupData && (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-medium text-slate-300">Analisa Otomatis</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Ringkasan tren, insight, dan rekomendasi stok yang dihitung otomatis dari data di atas
                    (tanpa AI/LLM, gratis & instan).
                  </p>
                </div>
                <Button type="button" onClick={buatAnalisa} disabled={analisaLoading}>
                  {analisaLoading ? "Menganalisa..." : analisa ? "Buat Ulang Analisa" : "Buat Analisa"}
                </Button>
              </div>

              {analisaError && <p className="mt-3 text-sm text-red-400">{analisaError}</p>}

              {analisa && (
                <div className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-900 p-4 text-sm text-slate-300">
                  {analisa}
                </div>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
