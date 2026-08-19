import { startOfWeek, endOfWeek, addWeeks, isBefore } from "date-fns";

// Mesin prediksi StokPintar (lihat PRD §8).
// Semua metode di bawah ini adalah implementasi JS-native yang disederhanakan
// (tanpa dependensi Python/ML eksternal), agar tetap bisa jalan di runtime
// Next.js tanpa service tambahan. SARIMA, XGBoost, dan LSTM di sini BUKAN
// implementasi library aslinya (statsmodels/xgboost/tensorflow) — masing-masing
// adalah pendekatan ringan yang meniru ide intinya:
//   - SARIMA   -> Holt-Winters seasonal exponential smoothing
//   - XGBoost  -> gradient boosting sederhana atas decision stump (lag features)
//   - LSTM     -> recurrent unit tunggal (Elman RNN, aktivasi tanh) dilatih via BPTT
// Cukup akurat untuk MVP, tapi jangan disamakan dengan library aslinya.
//
// Prediksi bisa dihitung untuk beberapa minggu ke depan sekaligus (horizon).
// SARIMA & Seasonal Naive dihitung langsung (formula multi-step bawaan),
// sedangkan XGBoost & LSTM dihitung rekursif: hasil prediksi minggu ke-N
// dipakai sebagai input untuk memprediksi minggu ke-(N+1), sehingga error
// bisa terakumulasi makin jauh ke depan — wajar untuk pendekatan sederhana.

export interface TransaksiPoint {
  tanggal: Date;
  jumlahTerjual: number;
}

export interface WeeklyBucket {
  periodeMulai: Date;
  periodeAkhir: Date;
  totalTerjual: number;
}

export interface PeriodePrediksi {
  periodeMulai: Date;
  periodeAkhir: Date;
  nilai: number;
}

// Sesuai NFR §7: prediksi baru dihitung setelah data historis minimal 8 minggu.
export const MIN_MINGGU_DATA = 8;
// Horizon prediksi maksimum: 1 tahun ke depan.
export const MAX_HORIZON_MINGGU = 52;
const DEFAULT_WINDOW = 4;
const DEFAULT_SEASON = 4; // panjang siklus musiman (minggu) untuk seasonal naive & SARIMA

export type MetodePrediksi = "moving_average" | "seasonal_naive" | "sarima" | "xgboost" | "lstm";

export const METODE_INFO: Record<MetodePrediksi, { label: string; deskripsi: string }> = {
  moving_average: {
    label: "Moving Average",
    deskripsi: "Rata-rata 4 minggu terakhir.",
  },
  seasonal_naive: {
    label: "Seasonal Naive",
    deskripsi: "Menyalin nilai dari periode yang sama di siklus musiman sebelumnya.",
  },
  sarima: {
    label: "SARIMA",
    deskripsi: "Pendekatan seasonal exponential smoothing (Holt-Winters), bukan SARIMA penuh.",
  },
  xgboost: {
    label: "XGBoost",
    deskripsi: "Pendekatan gradient boosting sederhana atas fitur lag mingguan.",
  },
  lstm: {
    label: "LSTM",
    deskripsi: "Pendekatan recurrent neural network sederhana (1 unit), bukan LSTM penuh.",
  },
};

export function agregasiMingguan(transaksi: TransaksiPoint[]): WeeklyBucket[] {
  if (transaksi.length === 0) return [];

  const sorted = [...transaksi].sort((a, b) => a.tanggal.getTime() - b.tanggal.getTime());
  const awal = startOfWeek(sorted[0].tanggal, { weekStartsOn: 1 });
  const akhir = startOfWeek(sorted[sorted.length - 1].tanggal, { weekStartsOn: 1 });

  const buckets: WeeklyBucket[] = [];
  let cursor = awal;
  while (!isBefore(akhir, cursor)) {
    buckets.push({
      periodeMulai: cursor,
      periodeAkhir: endOfWeek(cursor, { weekStartsOn: 1 }),
      totalTerjual: 0,
    });
    cursor = addWeeks(cursor, 1);
  }

  for (const t of sorted) {
    const mingguMulai = startOfWeek(t.tanggal, { weekStartsOn: 1 }).getTime();
    const bucket = buckets.find((b) => b.periodeMulai.getTime() === mingguMulai);
    if (bucket) bucket.totalTerjual += t.jumlahTerjual;
  }

  return buckets;
}

export interface HasilPrediksi {
  cukupData: boolean;
  jumlahMingguData: number;
  /** Prediksi periode berikutnya saja (kompatibel dengan versi sebelumnya). */
  prediksi: number | null;
  periodeMulai: Date;
  periodeAkhir: Date;
  metode: MetodePrediksi;
  mingguan: WeeklyBucket[];
  /** Seluruh titik prediksi sepanjang horizon yang diminta (1..N minggu). */
  prediksiSeri: PeriodePrediksi[];
}

// ---- util numerik dasar ----

function mean(xs: number[]): number {
  return xs.reduce((s, v) => s + v, 0) / xs.length;
}

// ---- Moving Average ----
// Multi-step: rekursif, nilai prediksi ikut masuk ke window untuk step berikutnya.

function movingAverageForecast(nilai: number[], window = DEFAULT_WINDOW): number {
  const w = nilai.slice(-window);
  return mean(w);
}

function movingAverageForecastSeries(nilai: number[], horizon: number, window = DEFAULT_WINDOW): number[] {
  const seri = [...nilai];
  const hasil: number[] = [];
  for (let h = 0; h < horizon; h++) {
    const next = movingAverageForecast(seri, window);
    hasil.push(next);
    seri.push(next);
  }
  return hasil;
}

// ---- Seasonal Naive ----
// y_hat(next) = y(next - season), yaitu nilai di periode yang sama pada siklus sebelumnya.
// Multi-step: mengulang pola siklus terakhir ke depan (langsung, tidak rekursif).

function seasonalNaiveForecast(nilai: number[], season = DEFAULT_SEASON): number {
  if (nilai.length < season) return movingAverageForecast(nilai, nilai.length);
  return nilai[nilai.length - season];
}

function seasonalNaiveForecastSeries(nilai: number[], horizon: number, season = DEFAULT_SEASON): number[] {
  const hasil: number[] = [];
  for (let h = 1; h <= horizon; h++) {
    if (nilai.length < season) {
      hasil.push(movingAverageForecast(nilai, nilai.length));
      continue;
    }
    const idx = nilai.length - season + ((h - 1) % season);
    hasil.push(nilai[idx]);
  }
  return hasil;
}

// ---- SARIMA (disederhanakan: Holt-Winters additive seasonal exponential smoothing) ----
// Multi-step: formula bawaan Holt-Winters -> forecast(h) = level + h*trend + seasonal[...]

interface HoltWintersFit {
  level: number;
  trend: number;
  seasonal: number[];
  posisiSelanjutnya: number;
}

function fitHoltWinters(
  nilai: number[],
  season: number,
  alpha: number,
  beta: number,
  gamma: number,
): HoltWintersFit {
  const numCycles = Math.floor(nilai.length / season);
  const dataTerpakai = nilai.slice(0, numCycles * season);
  const rataKeseluruhan = mean(dataTerpakai);

  const seasonal: number[] = new Array(season).fill(0);
  for (let i = 0; i < season; i++) {
    const nilaiPosisi: number[] = [];
    for (let c = 0; c < numCycles; c++) nilaiPosisi.push(dataTerpakai[c * season + i]);
    seasonal[i] = mean(nilaiPosisi) - rataKeseluruhan;
  }

  const firstCycle = nilai.slice(0, season);
  const secondCycle = nilai.slice(season, season * 2);
  let level = mean(firstCycle);
  let trend = (mean(secondCycle) - mean(firstCycle)) / season;

  const s = [...seasonal];
  for (let t = season; t < nilai.length; t++) {
    const idx = t % season;
    const levelSebelumnya = level;
    level = alpha * (nilai[t] - s[idx]) + (1 - alpha) * (levelSebelumnya + trend);
    trend = beta * (level - levelSebelumnya) + (1 - beta) * trend;
    s[idx] = gamma * (nilai[t] - level) + (1 - gamma) * s[idx];
  }

  return { level, trend, seasonal: s, posisiSelanjutnya: nilai.length };
}

function holtWintersForecastSeries(
  nilai: number[],
  horizon: number,
  season = DEFAULT_SEASON,
  alpha = 0.3,
  beta = 0.1,
  gamma = 0.2,
): number[] {
  if (nilai.length < season * 2) {
    // Belum cukup untuk dua siklus penuh -> fallback ke seasonal naive.
    return seasonalNaiveForecastSeries(nilai, horizon, season);
  }

  const fit = fitHoltWinters(nilai, season, alpha, beta, gamma);
  const hasil: number[] = [];
  for (let h = 1; h <= horizon; h++) {
    const idx = (fit.posisiSelanjutnya + h - 1) % season;
    hasil.push(fit.level + h * fit.trend + fit.seasonal[idx]);
  }
  return hasil;
}

// ---- XGBoost (disederhanakan: gradient boosting atas decision stump 1-level, fitur lag) ----
// Multi-step: model dilatih sekali dari data historis, lalu dipakai rekursif.

interface Stump {
  featureIdx: number;
  threshold: number;
  leftValue: number;
  rightValue: number;
}

function buildLagFeatures(nilai: number[], lag: number): { X: number[][]; y: number[] } {
  const X: number[][] = [];
  const y: number[] = [];
  for (let t = lag; t < nilai.length; t++) {
    const fitur: number[] = [];
    for (let l = 1; l <= lag; l++) fitur.push(nilai[t - l]);
    X.push(fitur);
    y.push(nilai[t]);
  }
  return { X, y };
}

function fitStump(X: number[][], residual: number[]): Stump {
  let best: Stump | null = null;
  let bestSse = Infinity;
  const nFitur = X[0].length;

  for (let f = 0; f < nFitur; f++) {
    const nilaiUnik = Array.from(new Set(X.map((row) => row[f]))).sort((a, b) => a - b);
    for (let i = 0; i < nilaiUnik.length - 1; i++) {
      const threshold = (nilaiUnik[i] + nilaiUnik[i + 1]) / 2;
      const kiri: number[] = [];
      const kanan: number[] = [];
      X.forEach((row, idx) => {
        if (row[f] <= threshold) kiri.push(idx);
        else kanan.push(idx);
      });
      if (kiri.length === 0 || kanan.length === 0) continue;

      const leftValue = mean(kiri.map((idx) => residual[idx]));
      const rightValue = mean(kanan.map((idx) => residual[idx]));
      const sse =
        kiri.reduce((s, idx) => s + (residual[idx] - leftValue) ** 2, 0) +
        kanan.reduce((s, idx) => s + (residual[idx] - rightValue) ** 2, 0);

      if (sse < bestSse) {
        bestSse = sse;
        best = { featureIdx: f, threshold, leftValue, rightValue };
      }
    }
  }

  return best ?? { featureIdx: 0, threshold: 0, leftValue: mean(residual), rightValue: mean(residual) };
}

function predictStump(stump: Stump, x: number[]): number {
  return x[stump.featureIdx] <= stump.threshold ? stump.leftValue : stump.rightValue;
}

function trainXgboost(nilai: number[], lag: number, rounds: number, learningRate: number) {
  const { X, y } = buildLagFeatures(nilai, lag);
  const basePred = mean(y);
  let prediksi = y.map(() => basePred);
  const stumps: Stump[] = [];

  for (let r = 0; r < rounds; r++) {
    const residual = y.map((v, i) => v - prediksi[i]);
    const stump = fitStump(X, residual);
    stumps.push(stump);
    prediksi = prediksi.map((p, i) => p + learningRate * predictStump(stump, X[i]));
  }

  return { basePred, stumps };
}

function predictXgboost(model: { basePred: number; stumps: Stump[] }, fitur: number[], learningRate: number): number {
  let hasil = model.basePred;
  for (const stump of model.stumps) hasil += learningRate * predictStump(stump, fitur);
  return Math.max(0, hasil);
}

function xgboostForecastSeries(nilai: number[], horizon: number, lag = 3, rounds = 20, learningRate = 0.3): number[] {
  if (nilai.length <= lag + 1) {
    const v = movingAverageForecast(nilai, nilai.length);
    return new Array(horizon).fill(v);
  }

  const model = trainXgboost(nilai, lag, rounds, learningRate);
  const seri = [...nilai];
  const hasil: number[] = [];

  for (let h = 0; h < horizon; h++) {
    const fitur: number[] = [];
    for (let l = 1; l <= lag; l++) fitur.push(seri[seri.length - l]);
    const pred = predictXgboost(model, fitur, learningRate);
    hasil.push(pred);
    seri.push(pred);
  }

  return hasil;
}

// ---- LSTM (disederhanakan: Elman RNN 1-unit, dilatih via backpropagation through time) ----
// Multi-step: bobot dilatih sekali, lalu hidden state dijalankan rekursif dengan
// hasil prediksi step sebelumnya sebagai input step berikutnya.

interface RnnWeights {
  wx: number;
  wh: number;
  bh: number;
  wy: number;
  by: number;
  maxVal: number;
  norm: number[];
}

function trainRnnWeights(nilai: number[], epochs = 300, lr = 0.05): RnnWeights {
  const maxVal = Math.max(...nilai, 1);
  const norm = nilai.map((v) => v / maxVal);

  let wx = 0.5;
  let wh = 0.5;
  let bh = 0;
  let wy = 0.5;
  let by = 0;

  for (let epoch = 0; epoch < epochs; epoch++) {
    let h = 0;
    const hs: number[] = [0];
    const preds: number[] = [];

    for (let t = 0; t < norm.length - 1; t++) {
      const z = wx * norm[t] + wh * h + bh;
      h = Math.tanh(z);
      hs.push(h);
      preds.push(wy * h + by);
    }

    let dWx = 0;
    let dWh = 0;
    let dBh = 0;
    let dWy = 0;
    let dBy = 0;
    let dhNext = 0;

    for (let t = norm.length - 2; t >= 0; t--) {
      const target = norm[t + 1];
      const dPred = 2 * (preds[t] - target);
      dWy += dPred * hs[t + 1];
      dBy += dPred;

      const dh = dPred * wy + dhNext;
      const dz = dh * (1 - hs[t + 1] * hs[t + 1]);
      dWx += dz * norm[t];
      dWh += dz * hs[t];
      dBh += dz;
      dhNext = dz * wh;
    }

    const n = Math.max(norm.length - 1, 1);
    wx -= (lr * dWx) / n;
    wh -= (lr * dWh) / n;
    bh -= (lr * dBh) / n;
    wy -= (lr * dWy) / n;
    by -= (lr * dBy) / n;
  }

  return { wx, wh, bh, wy, by, maxVal, norm };
}

function lstmForecastSeries(nilai: number[], horizon: number): number[] {
  if (nilai.length < 4) {
    const v = movingAverageForecast(nilai, nilai.length);
    return new Array(horizon).fill(v);
  }

  const { wx, wh, bh, wy, by, maxVal, norm } = trainRnnWeights(nilai);

  let h = 0;
  for (const v of norm) h = Math.tanh(wx * v + wh * h + bh);

  const hasil: number[] = [];
  for (let step = 0; step < horizon; step++) {
    const predNorm = wy * h + by;
    const predActual = Math.max(0, predNorm * maxVal);
    hasil.push(predActual);

    const inputNorm = predActual / maxVal;
    h = Math.tanh(wx * inputNorm + wh * h + bh);
  }

  return hasil;
}

// ---- entry point terpadu ----

export function hitungPrediksi(
  transaksi: TransaksiPoint[],
  metode: MetodePrediksi = "moving_average",
  horizon = 1,
): HasilPrediksi {
  const mingguan = agregasiMingguan(transaksi);
  const jumlahMingguData = mingguan.length;

  const mingguTerakhir = mingguan[mingguan.length - 1];
  const periodeMulai = mingguTerakhir
    ? addWeeks(mingguTerakhir.periodeMulai, 1)
    : startOfWeek(new Date(), { weekStartsOn: 1 });
  const periodeAkhir = endOfWeek(periodeMulai, { weekStartsOn: 1 });

  if (jumlahMingguData < MIN_MINGGU_DATA) {
    return {
      cukupData: false,
      jumlahMingguData,
      prediksi: null,
      periodeMulai,
      periodeAkhir,
      metode,
      mingguan,
      prediksiSeri: [],
    };
  }

  const horizonAman = Math.max(1, Math.min(Math.round(horizon), MAX_HORIZON_MINGGU));
  const nilai = mingguan.map((b) => b.totalTerjual);

  let nilaiSeri: number[];
  switch (metode) {
    case "seasonal_naive":
      nilaiSeri = seasonalNaiveForecastSeries(nilai, horizonAman, DEFAULT_SEASON);
      break;
    case "sarima":
      nilaiSeri = holtWintersForecastSeries(nilai, horizonAman, DEFAULT_SEASON);
      break;
    case "xgboost":
      nilaiSeri = xgboostForecastSeries(nilai, horizonAman);
      break;
    case "lstm":
      nilaiSeri = lstmForecastSeries(nilai, horizonAman);
      break;
    case "moving_average":
    default:
      nilaiSeri = movingAverageForecastSeries(nilai, horizonAman);
      break;
  }

  const prediksiSeri: PeriodePrediksi[] = nilaiSeri.map((v, idx) => {
    const mulai = addWeeks(periodeMulai, idx);
    return {
      periodeMulai: mulai,
      periodeAkhir: endOfWeek(mulai, { weekStartsOn: 1 }),
      nilai: Math.round(v * 100) / 100,
    };
  });

  return {
    cukupData: true,
    jumlahMingguData,
    prediksi: prediksiSeri[0]?.nilai ?? null,
    periodeMulai,
    periodeAkhir,
    metode,
    mingguan,
    prediksiSeri,
  };
}

// Dipertahankan untuk kompatibilitas mundur (dipakai sebelum ada pilihan metode).
export function prediksiMovingAverage(transaksi: TransaksiPoint[], window = DEFAULT_WINDOW): HasilPrediksi {
  void window;
  return hitungPrediksi(transaksi, "moving_average");
}
