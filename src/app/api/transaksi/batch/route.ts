import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { transaksiBatchSchema } from "@/lib/validators";

// Catat beberapa transaksi sekaligus (tanggal berbeda-beda) untuk satu barang,
// supaya pengguna bisa mengejar data yang belum sempat diinput harian.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = transaksiBatchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
      { status: 400 },
    );
  }

  const { barangId, hargaJualSaatTransaksi, rows } = parsed.data;

  const barang = await db.barang.findUnique({ where: { id: barangId } });
  if (!barang) {
    return NextResponse.json({ error: "Barang tidak ditemukan" }, { status: 404 });
  }

  const totalJumlah = rows.reduce((sum, r) => sum + r.jumlahTerjual, 0);

  await db.$transaction([
    ...rows.map((r) =>
      db.transaksi.create({
        data: {
          barangId,
          tanggal: r.tanggal,
          jumlahTerjual: r.jumlahTerjual,
          hargaJualSaatTransaksi,
        },
      }),
    ),
    db.barang.update({
      where: { id: barangId },
      data: { stokSaatIni: { decrement: totalJumlah } },
    }),
  ]);

  return NextResponse.json({ jumlahTersimpan: rows.length }, { status: 201 });
}
