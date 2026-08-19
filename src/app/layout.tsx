import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StokPintar",
  description: "Sistem prediksi permintaan & stok barang toko",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
