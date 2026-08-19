"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/barang", label: "Data Barang" },
  { href: "/penjualan", label: "Input Penjualan" },
  { href: "/prediksi", label: "Prediksi & Tren" },
];

export function Sidebar({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900">
      <div className="border-b border-slate-800 px-6 py-5">
        <span className="text-lg font-semibold text-brand-400">StokPintar</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "block rounded-lg px-3 py-2 text-sm font-medium transition",
                active
                  ? "bg-brand-500/15 text-brand-400"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-100",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 px-4 py-4">
        <p className="truncate text-xs text-slate-500">{email}</p>
        <button
          onClick={handleLogout}
          className="mt-2 text-sm font-medium text-slate-500 hover:text-red-400"
        >
          Keluar
        </button>
      </div>
    </aside>
  );
}
