import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { barangSchema } from "@/lib/validators";

export async function GET() {
  const barang = await db.barang.findMany({ orderBy: { nama: "asc" } });
  return NextResponse.json(barang);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = barangSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
      { status: 400 },
    );
  }

  const barang = await db.barang.create({ data: parsed.data });
  return NextResponse.json(barang, { status: 201 });
}
