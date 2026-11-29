"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Info,
  Monitor,
  RefreshCw,
  Save,
  Smartphone,
  Tablet,
  TrendingUp,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { isValidGAId, normalizeGAId } from "@/lib/analytics";

interface DailyTrendItem {
  date: string;
  label: string;
  visits: number;
  unique_visitors: number;
}

interface TopPageItem {
  path: string;
  visits: number;
  unique_visitors: number;
}

interface ShareItem {
  name: string;
  visits: number;
  percentage: number;
}

interface RecentVisitItem {
  id: number;
  path: string;
  page_title: string;
  device_type: string;
  browser: string;
  os: string;
  referrer_domain: string;
  visited_at: string;
}

interface AnalyticsSummary {
  days: number;
  ga_measurement_id: string;
  ga_source: "database" | "env" | "unconfigured";
  overview: {
    total_visits: number;
    unique_visitors: number;
    today_visits: number;
    today_unique: number;
    period_visits: number;
    period_unique: number;
    active_now: number;
  };
  daily_trend: DailyTrendItem[];
  top_pages: TopPageItem[];
  devices: ShareItem[];
  referrers: ShareItem[];
  browsers: ShareItem[];
  recent_visits: RecentVisitItem[];
}

const ENV_GA_ID = normalizeGAId(process.env.NEXT_PUBLIC_GA_ID);

function getFriendlyPathLabel(path: string): string {
  if (path === "/") return "Beranda / Landing Page PMB";
  if (path === "/login") return "Masuk & Registrasi Akun";
  if (path === "/dashboard") return "Dashboard Calon Mahasiswa";
  if (path === "/dashboard/formulir") return "Formulir Pendaftaran PMB";
  if (path === "/dashboard/pembayaran") return "Pembayaran & Konfirmasi";
  if (path === "/dashboard/pengumuman") return "Pengumuman Hasil Seleksi";
  if (path === "/dashboard/cetak") return "Cetak Kartu / Bukti Kelulusan";
  if (path === "/verifikasi") return "Verifikasi Dokumen QR Publik";
  if (path.startsWith("/program-studi")) return "Detail Program Studi";
  return path;
}

function renderDeviceIcon(deviceType: string) {
  const lower = (deviceType || "").toLowerCase();
  if (lower === "mobile") return <Smartphone className="w-4 h-4 text-emerald-700" />;
  if (lower === "tablet") return <Tablet className="w-4 h-4 text-amber-700" />;
  return <Monitor className="w-4 h-4 text-slate-700" />;
}

function getDeviceLabel(deviceType: string): string {
  const lower = (deviceType || "").toLowerCase();
  if (lower === "mobile") return "Smartphone / Mobile";
  if (lower === "tablet") return "Tablet / iPad";
  return "Desktop / Laptop";
}

export default function AdminAnalyticsPanel({
  initialGaId = "",
  onGaIdSaved,
}: {
  initialGaId?: string;
  onGaIdSaved?: (nextGaId: string) => void;
}) {
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [gaIdInput, setGaIdInput] = useState(initialGaId || "");
  const [isSavingGa, setIsSavingGa] = useState(false);
  const [gaStatusFeedback, setGaStatusFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadAnalytics = useCallback(async (selectedDays: number) => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const res = await api.get(`/admin/analytics/summary?days=${selectedDays}`);
      const data = res?.data as AnalyticsSummary;
      setSummary(data || null);
      if (data?.ga_source === "database") {
        setGaIdInput(data.ga_measurement_id || "");
      } else if (initialGaId) {
        setGaIdInput(initialGaId);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal memuat data analitik pengunjung");
    } finally {
      setIsLoading(false);
    }
  }, [initialGaId]);

  useEffect(() => {
    loadAnalytics(days);
  }, [days, loadAnalytics]);

  useEffect(() => {
    if (initialGaId && !gaIdInput) {
      setGaIdInput(initialGaId);
    }
  }, [initialGaId, gaIdInput]);

  const effectiveGaInfo = useMemo(() => {
    const dbOrServerId = normalizeGAId(summary?.ga_measurement_id);
    if (isValidGAId(dbOrServerId)) {
      return {
        id: dbOrServerId,
        source: summary?.ga_source === "env" ? "Environment Backend (GA4_MEASUREMENT_ID)" : "Pengaturan CMS Database",
        active: true,
      };
    }
    if (isValidGAId(ENV_GA_ID)) {
      return {
        id: ENV_GA_ID,
        source: "Environment Frontend (NEXT_PUBLIC_GA_ID)",
        active: true,
      };
    }
    return {
      id: "",
      source: "Belum dikonfigurasi",
      active: false,
    };
  }, [summary]);

  const handleSaveGaId = async (e: React.FormEvent) => {
    e.preventDefault();
    setGaStatusFeedback(null);
    const normalized = normalizeGAId(gaIdInput);
    if (normalized !== "" && !isValidGAId(normalized)) {
      setGaStatusFeedback({
        type: "error",
        text: "Format Measurement ID tidak valid. Contoh format resmi Google Analytics 4: G-XXXXXXXXXX.",
      });
      return;
    }

    setIsSavingGa(true);
    try {
      await api.put("/admin/settings", { google_analytics_id: normalized });
      setGaIdInput(normalized);
      onGaIdSaved?.(normalized);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("pmb-ga-updated", { detail: { gaId: normalized } }));
      }
      setGaStatusFeedback({
        type: "success",
        text: normalized
          ? `Google Analytics 4 (${normalized}) berhasil disimpan dan aktif melacak seluruh halaman portal.`
          : "Measurement ID GA4 dikosongkan. Pencatatan statistik internal portal tetap berjalan.",
      });
      await loadAnalytics(days);
    } catch (err: any) {
      setGaStatusFeedback({
        type: "error",
        text: err?.message || "Gagal menyimpan Measurement ID Google Analytics",
      });
    } finally {
      setIsSavingGa(false);
    }
  };

  const dailyTrend = summary?.daily_trend || [];
  const maxTrendValue = useMemo(() => {
    const maxVal = dailyTrend.reduce((acc, d) => Math.max(acc, d.visits || 0), 0);
    return Math.max(maxVal, 1);
  }, [dailyTrend]);

  const overview = summary?.overview || {
    total_visits: 0,
    unique_visitors: 0,
    today_visits: 0,
    today_unique: 0,
    period_visits: 0,
    period_unique: 0,
    active_now: 0,
  };

  const avgDailyVisits = useMemo(() => {
    if (!dailyTrend.length) return "0";
    return (overview.period_visits / dailyTrend.length).toFixed(1);
  }, [dailyTrend.length, overview.period_visits]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. KONFIGURASI GOOGLE ANALYTICS 4 (GA4) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#0d3830]" />
                <span>Integrasi Google Analytics 4 (GA4)</span>
              </h3>
              {effectiveGaInfo.active ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  <span>GA4 Aktif ({effectiveGaInfo.id})</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                  <Info className="w-3.5 h-3.5 text-amber-600" />
                  <span>GA4 Belum Dikonfigurasi</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Masukkan <strong>Measurement ID GA4</strong> (<code className="px-1 py-0.5 bg-slate-100 rounded text-slate-800">G-XXXXXXXXXX</code>) agar seluruh kunjungan halaman &amp; event PMB otomatis terkirim ke akun Google Analytics Anda, sekaligus tetap tercatat pada statistik internal portal di bawah.
            </p>
          </div>

          <a
            href="https://analytics.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 transition inline-flex items-center gap-2 self-start lg:self-auto whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#0d3830]" />
            <span>Buka Google Analytics</span>
          </a>
        </div>

        <form onSubmit={handleSaveGaId} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Google Analytics Measurement ID (GA4)
            </label>
            <input
              type="text"
              value={gaIdInput}
              onChange={(e) => setGaIdInput(e.target.value.toUpperCase())}
              placeholder="Contoh: G-XXXXXXXXXX"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0d3830]"
            />
          </div>

          <div className="lg:col-span-4 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
            <p className="font-bold text-slate-700">Sumber Aktif Saat Ini:</p>
            <p className="mt-0.5 truncate">{effectiveGaInfo.source}</p>
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              disabled={isSavingGa}
              className="w-full px-4 py-2.5 bg-[#0d3830] hover:bg-[#165349] disabled:opacity-60 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4 text-emerald-300" />
              <span>{isSavingGa ? "Menyimpan..." : "Simpan ID GA4"}</span>
            </button>
          </div>
        </form>

        {gaStatusFeedback && (
          <div
            className={`p-3 rounded-xl text-xs font-medium border flex items-start gap-2 ${
              gaStatusFeedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{gaStatusFeedback.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5">
          <div>
            <span className="font-bold text-slate-800 block">1. Auto Page View Tracking</span>
            <span className="text-slate-500">Setiap perpindahan rute publik &amp; portal pendaftar otomatis dikirim ke <code>gtag.js</code>.</span>
          </div>
          <div>
            <span className="font-bold text-slate-800 block">2. Event Konversi PMB</span>
            <span className="text-slate-500">Event <code>submit_pendaftaran</code> &amp; <code>cetak_dokumen</code> terekam otomatis ke GA4.</span>
          </div>
          <div>
            <span className="font-bold text-slate-800 block">3. Privasi &amp; Non-PII</span>
            <span className="text-slate-500">Halaman <code>/admincms</code> dikecualikan agar metrik pengunjung publik tetap akurat.</span>
          </div>
        </div>
      </div>

      {/* 2. FILTER BAR & KPI SUMMARY PENGUNJUNG PORTAL */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#0d3830]" />
            <span>Statistik Pengunjung Portal (Real-Time Database)</span>
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Rekapitulasi kunjungan halaman publik &amp; portal mahasiswa secara langsung tanpa data simulasi.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  days === d
                    ? "bg-[#0d3830] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {d} Hari
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadAnalytics(days)}
            disabled={isLoading}
            className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 font-medium">
          {errorMsg}
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Sedang Aktif (15 Menit)</span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
              <Activity className="w-4 h-4 text-emerald-700" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-black text-slate-900">{overview.active_now}</p>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Pengunjung unik aktif dalam 15 menit terakhir</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Kunjungan Hari Ini</span>
            <span className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center">
              <Eye className="w-4 h-4 text-sky-700" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-black text-slate-900">{overview.today_visits}</p>
            <span className="text-xs font-bold text-slate-500">pageviews</span>
          </div>
          <p className="text-[11px] text-slate-500">
            <strong className="text-slate-800">{overview.today_unique}</strong> pengunjung unik hari ini
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Kunjungan {days} Hari</span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-amber-700" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-black text-slate-900">{overview.period_visits}</p>
            <span className="text-xs font-bold text-slate-500">({avgDailyVisits}/hari)</span>
          </div>
          <p className="text-[11px] text-slate-500">
            <strong className="text-slate-800">{overview.period_unique}</strong> pengunjung unik periode ini
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Total Sepanjang Waktu</span>
            <span className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center">
              <Users className="w-4 h-4 text-[#0d3830]" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-black text-slate-900">{overview.total_visits}</p>
            <span className="text-xs font-bold text-slate-500">views</span>
          </div>
          <p className="text-[11px] text-slate-500">
            <strong className="text-slate-800">{overview.unique_visitors}</strong> total pengunjung unik tercatat
          </p>
        </div>
      </div>

      {/* 3. GRAFIK TREN HARIAN */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h5 className="text-sm font-black text-slate-900">
              Grafik Tren Kunjungan Harian ({days} Hari Terakhir)
            </h5>
            <p className="text-xs text-slate-500">
              Perbandingan jumlah total tayangan halaman (pageviews) dan pengunjung unik per hari (WIB).
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="w-3 h-3 rounded-sm bg-[#0d3830]" />
              Pageviews
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="w-3 h-3 rounded-sm bg-emerald-400" />
              Pengunjung Unik
            </span>
          </div>
        </div>

        <div className="pt-2 overflow-x-auto">
          <div className="min-w-[520px] h-56 flex items-end gap-1.5 sm:gap-2 border-b border-slate-200 pb-2 px-1">
            {dailyTrend.map((d, idx) => {
              const visitHeight = Math.round(((d.visits || 0) / maxTrendValue) * 100);
              const uniqueHeight = Math.round(((d.unique_visitors || 0) / maxTrendValue) * 100);
              const showLabel =
                days <= 14 || idx === 0 || idx === dailyTrend.length - 1 || idx % 4 === 0;

              return (
                <div
                  key={d.date}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                  title={`${d.label}: ${d.visits} kunjungan, ${d.unique_visitors} pengunjung unik`}
                >
                  <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-44">
                    <div
                      className="w-full max-w-[14px] rounded-t-md bg-[#0d3830] group-hover:bg-[#165349] transition-all"
                      style={{ height: `${d.visits > 0 ? Math.max(visitHeight, 6) : 2}%` }}
                    />
                    <div
                      className="w-full max-w-[10px] rounded-t-md bg-emerald-400 group-hover:bg-emerald-500 transition-all"
                      style={{ height: `${d.unique_visitors > 0 ? Math.max(uniqueHeight, 5) : 2}%` }}
                    />
                  </div>
                  <span className="mt-2 text-[10px] font-medium text-slate-500 whitespace-nowrap h-4">
                    {showLabel ? d.label : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. BREAKDOWN: HALAMAN POPULER + PERANGKAT & REFERENSI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Pages */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h5 className="text-sm font-black text-slate-900">Halaman Paling Sering Dikunjungi</h5>
            <span className="text-[11px] font-bold text-slate-400">{days} Hari Terakhir</span>
          </div>

          {summary?.top_pages && summary.top_pages.length > 0 ? (
            <div className="space-y-3">
              {summary.top_pages.map((page) => {
                const maxPageVisits = summary.top_pages[0]?.visits || 1;
                const widthPct = Math.max(Math.round((page.visits / maxPageVisits) * 100), 4);
                return (
                  <div key={page.path} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{getFriendlyPathLabel(page.path)}</p>
                        <p className="text-[10px] font-mono text-slate-400 truncate">{page.path}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="font-black text-slate-900">{page.visits}</span>
                        <span className="text-[10px] text-slate-500 ml-1">({page.unique_visitors} unik)</span>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0d3830] rounded-full transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-8 text-center">
              Belum ada kunjungan halaman yang tercatat pada rentang waktu ini.
            </p>
          )}
        </div>

        {/* Devices, Browsers & Referrers */}
        <div className="lg:col-span-5 space-y-6">
          {/* Devices */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
            <h5 className="text-sm font-black text-slate-900">Perangkat Pengunjung</h5>
            {summary?.devices && summary.devices.length > 0 ? (
              <div className="space-y-3">
                {summary.devices.map((dev) => (
                  <div key={dev.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                        {renderDeviceIcon(dev.name)}
                        <span>{getDeviceLabel(dev.name)}</span>
                      </span>
                      <span className="font-bold text-slate-700">
                        {dev.visits} ({dev.percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.max(Math.round(dev.percentage), 3)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Belum ada data perangkat.</p>
            )}
          </div>

          {/* Referrers & Browsers */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
            <h5 className="text-sm font-black text-slate-900">Sumber Trafik &amp; Browser</h5>
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sumber Kunjungan</p>
              {summary?.referrers && summary.referrers.length > 0 ? (
                summary.referrers.slice(0, 5).map((ref) => (
                  <div key={ref.name} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 truncate pr-2">{ref.name}</span>
                    <span className="font-bold text-slate-900 flex-shrink-0">{ref.visits}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">Belum ada sumber referensi.</p>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Browser Teratas</p>
              <div className="flex flex-wrap gap-1.5">
                {summary?.browsers && summary.browsers.length > 0 ? (
                  summary.browsers.map((br) => (
                    <span
                      key={br.name}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold border border-slate-200"
                    >
                      {br.name}: {br.visits}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">Belum ada data browser.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. AKTIVITAS KUNJUNGAN TERBARU */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h5 className="text-sm font-black text-slate-900">Aktivitas Kunjungan Terbaru (Anonim)</h5>
            <p className="text-xs text-slate-500">15 akses halaman terakhir yang tercatat oleh portal (tanpa menyimpan PII).</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                <th className="p-3.5">Waktu</th>
                <th className="p-3.5">Halaman</th>
                <th className="p-3.5">Perangkat &amp; OS</th>
                <th className="p-3.5">Browser</th>
                <th className="p-3.5">Sumber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!summary?.recent_visits || summary.recent_visits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Belum ada log kunjungan portal yang tercatat.
                  </td>
                </tr>
              ) : (
                summary.recent_visits.map((visit) => (
                  <tr key={visit.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                      {new Date(visit.visited_at).toLocaleString("id-ID")}
                    </td>
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900">{getFriendlyPathLabel(visit.path)}</p>
                      <p className="text-[10px] font-mono text-slate-400">{visit.path}</p>
                    </td>
                    <td className="p-3.5 text-slate-700 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        {renderDeviceIcon(visit.device_type)}
                        <span>
                          {visit.device_type || "desktop"} • {visit.os || "-"}
                        </span>
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-700 whitespace-nowrap">{visit.browser || "-"}</td>
                    <td className="p-3.5 text-slate-600">{visit.referrer_domain || "Direct / Ketik Langsung"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
