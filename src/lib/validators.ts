import { z } from "zod";

export const barangSchema = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi"),
  kategori: z.string().trim().min(1, "Kategori wajib diisi"),
  satuan: z.string().trim().min(1, "Satuan wajib diisi"),
  harga: z.coerce.number().positive("Harga harus lebih dari 0"),
  stokAwal: z.coerce.number().min(0, "Stok tidak boleh negatif").default(0),
  stokSaatIni: z.coerce.number().min(0, "Stok tidak boleh negatif").default(0),
});
export type BarangInput = z.infer<typeof barangSchema>;

export const transaksiSchema = z.object({
  barangId: z.string().min(1, "Barang wajib dipilih"),
  tanggal: z.coerce.date(),
  jumlahTerjual: z.coerce.number().positive("Jumlah terjual harus lebih dari 0"),
  hargaJualSaatTransaksi: z.coerce.number().positive("Harga jual harus lebih dari 0"),
});
export type TransaksiInput = z.infer<typeof transaksiSchema>;

// Untuk input beberapa transaksi sekaligus (tanggal berbeda-beda, barang & harga sama).
export const transaksiBatchSchema = z.object({
  barangId: z.string().min(1, "Barang wajib dipilih"),
  hargaJualSaatTransaksi: z.coerce.number().positive("Harga jual harus lebih dari 0"),
  rows: z
    .array(
      z.object({
        tanggal: z.coerce.date(),
        jumlahTerjual: z.coerce.number().positive("Jumlah terjual harus lebih dari 0"),
      }),
    )
    .min(1, "Minimal 1 baris transaksi"),
});
export type TransaksiBatchInput = z.infer<typeof transaksiBatchSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});
export type LoginInput = z.infer<typeof loginSchema>;
