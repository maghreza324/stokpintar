import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { transaksiSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const barangId = request.nextUrl.searchParams.get("barangId") ?? undefined;

  const transaksi = await db.transaksi.findMany({
    where: barangId ? { barangId } : undefined,
    include: { barang: true },
    orderBy: { tanggal: "desc" },
    take: 100,
  });

  return NextResponse.json(transaksi);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = transaksiSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
      { status: 400 },
    );
  }

  const { barangId, tanggal, jumlahTerjual, hargaJualSaatTransaksi } = parsed.data;

  const barang = await db.barang.findUnique({ where: { id: barangId } });
  if (!barang) {
    return NextResponse.json({ error: "Barang tidak ditemukan" }, { status: 404 });
  }

  // Catat transaksi sekaligus kurangi stok saat ini, dalam satu transaksi DB.
  const [transaksi] = await db.$transaction([
    db.transaksi.create({
      data: { barangId, tanggal, jumlahTerjual, hargaJualSaatTransaksi },
    }),
    db.barang.update({
      where: { id: barangId },
      data: { stokSaatIni: { decrement: jumlahTerjual } },
    }),
  ]);

  return NextResponse.json(transaksi, { status: 201 });
}
