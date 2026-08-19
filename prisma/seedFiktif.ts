import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Skrip terpisah (bukan bagian dari `npm run seed`) untuk membuat 1 barang fiktif
// dengan riwayat penjualan mingguan selama ~1 tahun ke belakang. Tujuannya supaya
// fitur horizon prediksi (sampai 1 tahun) dan Analisa AI bisa langsung dicoba
// dengan data yang cukup panjang, tanpa harus input manual satu-satu.
// Jalankan: npx tsx prisma/seedFiktif.ts

const NAMA_BARANG = "Es Krim Cup 500ml (Demo AI 1 Tahun)";

async function main() {
  const existing = await prisma.barang.findFirst({ where: { nama: NAMA_BARANG } });
  if (existing) {
    console.log(`Barang demo "${NAMA_BARANG}" sudah ada, hapus dulu kalau mau generate ulang.`);
    return;
  }

  const harga = 12000;
  const barang = await prisma.barang.create({
    data: {
      nama: NAMA_BARANG,
      kategori: "Demo",
      satuan: "cup",
      harga,
      stokAwal: 200,
      stokSaatIni: 200,
    },
  });

  const jumlahMinggu = 52;
  const now = new Date();

  for (let i = jumlahMinggu; i >= 1; i--) {
    const tanggal = new Date(now);
    tanggal.setDate(tanggal.getDate() - i * 7);

    // Pola: tren naik pelan sepanjang tahun + siklus musiman 4 mingguan
    // (mis. lebih laku pas gajian/akhir bulan) + noise acak, dibulatkan ke atas min. 1.
    const mingguKe = jumlahMinggu - i; // 0..51, makin besar makin baru
    const tren = 15 + mingguKe * 0.25;
    const musiman = 6 * Math.sin((2 * Math.PI * mingguKe) / 4);
    const noise = (Math.random() - 0.5) * 6;
    const jumlah = Math.max(1, Math.round(tren + musiman + noise));

    await prisma.transaksi.create({
      data: {
        barangId: barang.id,
        tanggal,
        jumlahTerjual: jumlah,
        hargaJualSaatTransaksi: harga,
      },
    });
  }

  console.log(`Barang demo dibuat: ${barang.nama} (${jumlahMinggu} minggu data historis).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
