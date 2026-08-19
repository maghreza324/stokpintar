import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { barangSchema } from "@/lib/validators";

interface Params {
  params: { id: string };
}

export async function GET(_request: NextRequest, { params }: Params) {
  const barang = await db.barang.findUnique({ where: { id: params.id } });
  if (!barang) {
    return NextResponse.json({ error: "Barang tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json(barang);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const body = await request.json().catch(() => null);
  const parsed = barangSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
      { status: 400 },
    );
  }

  const barang = await db.barang.update({ where: { id: params.id }, data: parsed.data });
  return NextResponse.json(barang);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  await db.barang.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
