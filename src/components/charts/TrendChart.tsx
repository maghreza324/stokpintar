"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export interface TrendPoint {
  periode: string;
  aktual: number | null;
  prediksi: number | null;
}

export function TrendChart({ data }: { data: TrendPoint[] }) {
  // Kalau titiknya banyak (horizon prediksi sampai 1 tahun = puluhan minggu),
  // tipiskan label sumbu-X dan sembunyikan dot per-titik supaya tetap terbaca.
  const banyakTitik = data.length > 20;
  const tickInterval = banyakTitik ? Math.ceil(data.length / 15) : 0;

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 32, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="periode" tick={{ fontSize: 12, fill: "#94a3b8" }} interval={tickInterval} />
          <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} allowDecimals={false} />
          <Tooltip
            contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
            labelStyle={{ color: "#e2e8f0" }}
            itemStyle={{ color: "#e2e8f0" }}
          />
          <Legend wrapperStyle={{ color: "#cbd5e1" }} />
          <Line
            type="monotone"
            dataKey="aktual"
            name="Penjualan Aktual"
            stroke="#60a5fa"
            strokeWidth={2}
            dot={false}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="prediksi"
            name="Prediksi"
            stroke="#fbbf24"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={banyakTitik ? false : { r: 5, strokeWidth: 2, stroke: "#1e293b" }}
            activeDot={{ r: 7 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
