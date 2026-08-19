import { PrismaClient } from "@prisma/client";

// Hindari membuat banyak instance PrismaClient saat hot-reload di dev (Next.js).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
