-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'admin',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Barang" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nama" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "satuan" TEXT NOT NULL,
    "harga" REAL NOT NULL,
    "stokAwal" REAL NOT NULL DEFAULT 0,
    "stokSaatIni" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Transaksi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "barangId" TEXT NOT NULL,
    "tanggal" DATETIME NOT NULL,
    "jumlahTerjual" REAL NOT NULL,
    "hargaJualSaatTransaksi" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Transaksi_barangId_fkey" FOREIGN KEY ("barangId") REFERENCES "Barang" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Prediksi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "barangId" TEXT NOT NULL,
    "periodeMulai" DATETIME NOT NULL,
    "periodeAkhir" DATETIME NOT NULL,
    "jumlahPrediksi" REAL NOT NULL,
    "metode" TEXT NOT NULL,
    "jumlahMingguData" INTEGER NOT NULL,
    "tanggalDihitung" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Prediksi_barangId_fkey" FOREIGN KEY ("barangId") REFERENCES "Barang" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Barang_kategori_idx" ON "Barang"("kategori");

-- CreateIndex
CREATE INDEX "Transaksi_barangId_tanggal_idx" ON "Transaksi"("barangId", "tanggal");

-- CreateIndex
CREATE INDEX "Prediksi_barangId_tanggalDihitung_idx" ON "Prediksi"("barangId", "tanggalDihitung");
