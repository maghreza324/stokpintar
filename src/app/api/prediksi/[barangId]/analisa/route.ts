import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hitungPrediksi, MAX_HORIZON_MINGGU, METODE_INFO, MetodePrediksi } from "@/lib/prediction";
import { buatAnalisaOtomatis } from "@/lib/analisaOtomatis";

interface Params {
  params: { barangId: string };
}

function parseMetode(value: string | null): MetodePrediksi {
  if (value && value in METODE_INFO) return value as MetodePrediksi;
  return "moving_average";
}

function parseHorizon(value: string | null): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(Math.round(n), MAX_HORIZON_MINGGU);
}

// Buat analisa & rekomendasi stok dari data prediksi yang sedang ditampilkan.
// Dihitung langsung dari data (statistik sederhana), bukan model AI/LLM —
// gratis, instan, tidak butuh API key eksternal.
export async function GET(request: NextRequest, { params }: Params) {
  const barang = await db.barang.findUnique({ where: { id: params.barangId } });
  if (!barang) {
    return NextResponse.json({ error: "Barang tidak ditemukan" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const metode = parseMetode(searchParams.get("metode"));
  const horizon = parseHorizon(searchParams.get("horizon"));
  const dariParam = searchParams.get("dari");
  const sampaiParam = searchParams.get("sampai");

  const rentangTanggal: { gte?: Date; lte?: Date } = {};
  if (dariParam) rentangTanggal.gte = new Date(`${dariParam}T00:00:00`);
  if (sampaiParam) rentangTanggal.lte = new Date(`${sampaiParam}T23:59:59.999`);

  const transaksi = await db.transaksi.findMany({
    where: {
      barangId: params.barangId,
      ...(rentangTanggal.gte || rentangTanggal.lte ? { tanggal: rentangTanggal } : {}),
    },
    orderBy: { tanggal: "asc" },
    select: { tanggal: true, jumlahTerjual: true },
  });

  const hasil = hitungPrediksi(transaksi, metode, horizon);

  if (!hasil.cukupData) {
    return NextResponse.json(
      { error: "Data historis belum cukup (minimal 8 minggu) untuk dianalisa." },
      { status: 400 },
    );
  }

  const analisa = buatAnalisaOtomatis({
    namaBarang: barang.nama,
    satuan: barang.satuan,
    stokSaatIni: barang.stokSaatIni,
    metodeLabel: METODE_INFO[metode].label,
    hasil,
  });

  return NextResponse.json({ analisa });
}
