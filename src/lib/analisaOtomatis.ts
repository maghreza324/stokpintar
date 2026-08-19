import { format } from "date-fns";
import { id } from "date-fns/locale";
import { HasilPrediksi } from "./prediction";

// Analisa & rekomendasi stok dihitung langsung dari data (bukan model AI/LLM),
// lalu disusun jadi narasi Bahasa Indonesia. Gratis & instan — tidak perlu
// API key atau koneksi ke layanan luar.

function mean(xs: number[]): number {
  return xs.reduce((s, v) => s + v, 0) / xs.length;
}

interface BuatAnalisaParams {
  namaBarang: string;
  satuan: string;
  stokSaatIni: number;
  metodeLabel: string;
  hasil: HasilPrediksi;
}

export function buatAnalisaOtomatis({ namaBarang, satuan, stokSaatIni, metodeLabel, hasil }: BuatAnalisaParams): string {
  const nilaiAktual = hasil.mingguan.map((m) => m.totalTerjual);
  const n = nilaiAktual.length;

  // Tren: bandingkan rata-rata separuh awal vs separuh akhir data historis.
  const tengah = Math.floor(n / 2);
  const rataAwal = mean(nilaiAktual.slice(0, Math.max(tengah, 1)));
  const rataAkhir = mean(nilaiAktual.slice(tengah));
  const perubahanPersen = rataAwal === 0 ? 0 : ((rataAkhir - rataAwal) / rataAwal) * 100;
  const arahTren: "naik" | "turun" | "stabil" = perubahanPersen > 8 ? "naik" : perubahanPersen < -8 ? "turun" : "stabil";

  // Volatilitas: koefisien variasi (stdev / rata-rata).
  const rataKeseluruhan = mean(nilaiAktual);
  const stdev = Math.sqrt(mean(nilaiAktual.map((v) => (v - rataKeseluruhan) ** 2)));
  const koefVariasi = rataKeseluruhan === 0 ? 0 : stdev / rataKeseluruhan;
  const levelVolatilitas =
    koefVariasi > 0.4 ? "cukup fluktuatif" : koefVariasi > 0.2 ? "sedikit naik-turun" : "relatif stabil";

  // Titik tertinggi & terendah.
  const idxTertinggi = nilaiAktual.indexOf(Math.max(...nilaiAktual));
  const idxTerendah = nilaiAktual.indexOf(Math.min(...nilaiAktual));
  const mingguTertinggi = hasil.mingguan[idxTertinggi];
  const mingguTerendah = hasil.mingguan[idxTerendah];

  // Ringkasan prediksi.
  const totalPrediksi = hasil.prediksiSeri.reduce((s, p) => s + p.nilai, 0);
  const horizonMinggu = hasil.prediksiSeri.length;
  const rataPrediksi = horizonMinggu > 0 ? totalPrediksi / horizonMinggu : 0;
  const perubahanVsAktual = rataKeseluruhan === 0 ? 0 : ((rataPrediksi - rataKeseluruhan) / rataKeseluruhan) * 100;

  const fmt = (d: Date) => format(d, "d MMM yyyy", { locale: id });

  const ringkasan =
    `Penjualan ${namaBarang} menunjukkan tren ${arahTren} dibanding awal periode data ` +
    `(${perubahanPersen >= 0 ? "+" : ""}${perubahanPersen.toFixed(1)}%), dengan pola mingguan yang ${levelVolatilitas}. ` +
    `Prediksi metode ${metodeLabel} untuk ${horizonMinggu} minggu ke depan memperkirakan rata-rata ` +
    `${rataPrediksi.toFixed(1)} ${satuan}/minggu (${perubahanVsAktual >= 0 ? "naik" : "turun"} ` +
    `${Math.abs(perubahanVsAktual).toFixed(1)}% dibanding rata-rata historis).`;

  const insight = [
    `Penjualan tertinggi tercatat di minggu ${fmt(mingguTertinggi.periodeMulai)}: ${mingguTertinggi.totalTerjual} ${satuan}.`,
    `Penjualan terendah tercatat di minggu ${fmt(mingguTerendah.periodeMulai)}: ${mingguTerendah.totalTerjual} ${satuan}.`,
    `Rata-rata penjualan mingguan sepanjang data historis: ${rataKeseluruhan.toFixed(1)} ${satuan}.`,
  ];

  const rekomendasi: string[] = [];
  if (arahTren === "naik") {
    rekomendasi.push(
      "Tren penjualan naik — pertimbangkan menambah jumlah pembelian/stok secara bertahap supaya tidak kehabisan.",
    );
  } else if (arahTren === "turun") {
    rekomendasi.push("Tren penjualan turun — kurangi jumlah pembelian rutin dan hindari menumpuk stok berlebih.");
  } else {
    rekomendasi.push("Tren relatif stabil — jumlah pembelian rutin saat ini kemungkinan masih sesuai.");
  }

  if (levelVolatilitas === "cukup fluktuatif") {
    rekomendasi.push(
      "Penjualan cukup fluktuatif antar minggu — siapkan stok pengaman (safety stock) supaya tidak kehabisan saat lonjakan mendadak.",
    );
  }

  if (stokSaatIni > 0 && rataPrediksi > 0) {
    const mingguStokCukup = stokSaatIni / rataPrediksi;
    if (mingguStokCukup < horizonMinggu) {
      rekomendasi.push(
        `Dengan stok saat ini (${stokSaatIni} ${satuan}), diperkirakan habis dalam ~${mingguStokCukup.toFixed(1)} ` +
          `minggu — lebih cepat dari horizon prediksi (${horizonMinggu} minggu). Pertimbangkan restock lebih awal.`,
      );
    } else {
      rekomendasi.push(
        `Stok saat ini (${stokSaatIni} ${satuan}) diperkirakan cukup untuk ~${mingguStokCukup.toFixed(1)} minggu ke depan.`,
      );
    }
  }

  return [
    "Ringkasan Tren",
    ringkasan,
    "",
    "Insight Penting",
    ...insight.map((t) => `- ${t}`),
    "",
    "Rekomendasi Aksi",
    ...rekomendasi.map((t) => `- ${t}`),
  ].join("\n");
}
