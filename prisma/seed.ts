import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@stokpintar.local";
  const password = process.env.ADMIN_PASSWORD ?? "ubah-password-ini";

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash, role: "admin" },
  });
  console.log(`Admin siap: ${admin.email}`);

  // Beberapa barang contoh supaya dashboard & prediksi langsung ada isinya.
  const contohBarang = [
    { nama: "Beras Premium 5kg", kategori: "Sembako", satuan: "pcs", harga: 68000, stokAwal: 50, stokSaatIni: 50 },
    { nama: "Minyak Goreng 2L", kategori: "Sembako", satuan: "pcs", harga: 34000, stokAwal: 40, stokSaatIni: 40 },
    { nama: "Gula Pasir 1kg", kategori: "Sembako", satuan: "pcs", harga: 15000, stokAwal: 60, stokSaatIni: 60 },
  ];

  for (const data of contohBarang) {
    const existing = await prisma.barang.findFirst({ where: { nama: data.nama } });
    if (!existing) {
      const barang = await prisma.barang.create({ data });

      // Buat riwayat penjualan mingguan dummy selama 10 minggu terakhir
      // agar mesin prediksi (butuh minimal data historis) langsung bisa dites.
      const now = new Date();
      for (let i = 10; i >= 1; i--) {
        const tanggal = new Date(now);
        tanggal.setDate(tanggal.getDate() - i * 7);
        const jumlah = Math.max(1, Math.round(5 + Math.random() * 10));
        await prisma.transaksi.create({
          data: {
            barangId: barang.id,
            tanggal,
            jumlahTerjual: jumlah,
            hargaJualSaatTransaksi: data.harga,
          },
        });
      }
      console.log(`Barang contoh dibuat: ${barang.nama}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
