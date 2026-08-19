import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

interface Params {
  params: { id: string };
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const transaksi = await db.transaksi.findUnique({ where: { id: params.id } });
  if (!transaksi) {
    return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
  }

  // Hapus transaksi sekaligus kembalikan stok yang sempat terpotong.
  await db.$transaction([
    db.transaksi.delete({ where: { id: params.id } }),
    db.barang.update({
      where: { id: transaksi.barangId },
      data: { stokSaatIni: { increment: transaksi.jumlahTerjual } },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
