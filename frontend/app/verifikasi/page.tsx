"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  GraduationCap,
  FileText,
  Award,
} from "lucide-react";
import { api } from "@/lib/api";

interface VerifyResult {
  nomor_pendaftaran: string;
  nama_lengkap: string;
  program_studi: string;
  jenjang: string;
  jalur_pendaftaran: string;
  gelombang: string;
  tahun_akademik: string;
  status_pendaftaran: string;
  status_label: string;
  kartu_sah: boolean;
  kelulusan_sah: boolean;
  tanggal_pengesahan?: string;
}

function VerifikasiContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nomorParam = searchParams.get("no")?.trim() || "";
  const docParam = searchParams.get("doc") === "kelulusan" ? "kelulusan" : "kartu";

  const [manualNo, setManualNo] = useState(nomorParam);
  const [activeNo, setActiveNo] = useState(nomorParam);
  const [activeDoc, setActiveDoc] = useState<"kartu" | "kelulusan">(docParam);
  const [isLoading, setIsLoading] = useState(Boolean(nomorParam));
  const [data, setData] = useState<VerifyResult | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    setManualNo(nomorParam);
    setActiveNo(nomorParam);
    setActiveDoc(docParam);
  }, [nomorParam, docParam]);

  useEffect(() => {
    const verify = async () => {
      if (!activeNo) {
        setData(null);
        setErrorMessage("");
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setErrorMessage("");
      try {
        const res = await api.get<VerifyResult>(
          `/public/verifikasi?no=${encodeURIComponent(activeNo)}`
        );
        if (res.data) {
          setData(res.data);
        } else {
          setData(null);
          setErrorMessage("Data verifikasi dokumen tidak ditemukan.");
        }
      } catch (err: any) {
        setData(null);
        setErrorMessage(
          err?.message || "Nomor registrasi tidak terdaftar di database resmi PMB STAICI."
        );
      } finally {
        setIsLoading(false);
      }
    };

    verify();
  }, [activeNo]);

  const handleManualCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualNo.trim();
    if (!cleaned) return;
    setActiveNo(cleaned);
    router.replace(`/verifikasi?no=${encodeURIComponent(cleaned)}&doc=${activeDoc}`);
  };

  const handleDocSwitch = (nextDoc: "kartu" | "kelulusan") => {
    setActiveDoc(nextDoc);
    if (activeNo) {
      router.replace(`/verifikasi?no=${encodeURIComponent(activeNo)}&doc=${nextDoc}`);
    }
  };

  const isKelulusan = activeDoc === "kelulusan";
  const isDocValid = data
    ? isKelulusan
      ? data.kelulusan_sah
      : data.kartu_sah
    : false;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-8 font-sans text-slate-900">
      <div className="max-w-xl w-full bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
        {/* Header Kampus */}
        <div
          className={`text-white px-6 py-5 flex items-center gap-4 transition-colors ${
            isKelulusan ? "bg-[#0d3830]" : "bg-slate-900"
          }`}
        >
          <div className="relative w-12 h-12 bg-white rounded-xl p-1 flex-shrink-0">
            <Image
              src="/logo-staici.png"
              alt="Logo STAICI"
              fill
              className="object-contain p-1"
            />
          </div>
          <div>
            <span
              className={`text-[10px] uppercase tracking-widest font-bold block ${
                isKelulusan ? "text-emerald-200" : "text-slate-300"
              }`}
            >
              {isKelulusan
                ? "Verifikasi Surat Keterangan Kelulusan"
                : "Verifikasi Kartu Tanda Bukti Peserta"}
            </span>
            <h1 className="text-base sm:text-lg font-extrabold font-serif leading-tight">
              PMB STAI Cendekia Insani Situbondo
            </h1>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Form Cek Manual jika ingin memeriksa nomor registrasi lain / akses langsung */}
          <form onSubmit={handleManualCheck} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={manualNo}
              onChange={(e) => setManualNo(e.target.value)}
              placeholder="Masukkan Nomor Registrasi (cth: PMB-2026-0001)"
              className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:border-[#0d3830]"
            />
            <select
              value={activeDoc}
              onChange={(e) => handleDocSwitch(e.target.value === "kelulusan" ? "kelulusan" : "kartu")}
              className="px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0d3830]"
            >
              <option value="kartu">Kartu Peserta</option>
              <option value="kelulusan">Bukti Kelulusan</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#0d3830] hover:bg-[#165349] text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Verifikasi
            </button>
          </form>

          {!activeNo ? (
            <div className="text-center py-6 text-xs text-slate-500">
              Masukkan nomor registrasi PMB atau pindai QR Code pada Kartu Peserta / Surat Kelulusan untuk memverifikasi keaslian dokumen.
            </div>
          ) : isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-600 text-sm font-semibold">
              <RefreshCw className="w-6 h-6 animate-spin text-[#0d3830]" />
              <span>Memeriksa keaslian dokumen ke server PMB...</span>
            </div>
          ) : errorMessage || !data ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center mx-auto">
                <XCircle className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-black text-rose-900 font-serif">
                  DOKUMEN TIDAK TERVERIFIKASI
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {errorMessage}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Status Verifikasi Spesifik Jenis Dokumen */}
              {isDocValid ? (
                <div
                  className={`p-4 rounded-2xl flex items-start gap-3 border ${
                    isKelulusan
                      ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                      : "bg-sky-50/80 border-sky-300 text-sky-950"
                  }`}
                >
                  {isKelulusan ? (
                    <Award className="w-6 h-6 text-emerald-700 flex-shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 text-sky-700 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2
                        className={`font-black text-sm sm:text-base ${
                          isKelulusan ? "text-[#0d3830]" : "text-sky-950"
                        }`}
                      >
                        {isKelulusan
                          ? "SURAT KELULUSAN SAH & TERVERIFIKASI"
                          : "KARTU PESERTA SAH & TERVERIFIKASI"}
                      </h2>
                      <span
                        className={`px-2 py-0.5 text-white text-[10px] font-mono font-bold rounded-md uppercase ${
                          isKelulusan ? "bg-[#0d3830]" : "bg-sky-700"
                        }`}
                      >
                        {isKelulusan ? "LULUS PMB" : "PESERTA SAH"}
                      </span>
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        isKelulusan ? "text-emerald-900" : "text-sky-900"
                      }`}
                    >
                      {isKelulusan
                        ? `Surat Keterangan Kelulusan Nomor SKL/${data.nomor_pendaftaran}/STAICI sah diterbitkan secara elektronik oleh Panitia PMB STAI Cendekia Insani Situbondo.`
                        : `Kartu Tanda Bukti Pendaftaran & Peserta PMB (${data.nomor_pendaftaran}) sah digunakan sebagai identitas peserta seleksi.`}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-3 text-amber-950">
                  <AlertCircle className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h2 className="font-black text-sm sm:text-base text-amber-950">
                      {isKelulusan
                        ? "SURAT KELULUSAN BELUM BERLAKU SAH"
                        : "KARTU PESERTA BELUM BERLAKU SAH"}
                    </h2>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      {isKelulusan
                        ? "Nomor registrasi ditemukan, namun status peserta saat ini BELUM dinyatakan Lolos Seleksi sehingga Surat Keterangan Kelulusan belum diterbitkan."
                        : "Nomor registrasi ditemukan, namun administrasi berkas atau verifikasi panitia belum tuntas."}
                    </p>
                  </div>
                </div>
              )}

              {/* Detail Dokumen Terverifikasi (Berbeda antara Surat Kelulusan vs Kartu Peserta) */}
              {isKelulusan ? (
                <div className="bg-emerald-50/40 border-2 border-[#0d3830]/30 rounded-2xl p-4 sm:p-5 space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between border-b border-[#0d3830]/15 pb-2.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#0d3830] flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#0d3830]" />
                      <span>Surat Keterangan Kelulusan</span>
                    </span>
                    <span className="font-mono font-bold text-[11px] bg-white px-2.5 py-1 rounded-lg border border-emerald-300 text-[#0d3830]">
                      SKL/{data.nomor_pendaftaran}/STAICI
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Nama Diterima</span>
                      <span className="sm:col-span-2 font-bold text-slate-900 uppercase break-words">
                        <span className="hidden sm:inline">: </span>{data.nama_lengkap}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">No. Registrasi</span>
                      <span className="sm:col-span-2 font-mono font-bold text-slate-800 break-all">
                        <span className="hidden sm:inline">: </span>{data.nomor_pendaftaran}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Prodi Diterima</span>
                      <span className="sm:col-span-2 font-bold text-[#0d3830] break-words">
                        <span className="hidden sm:inline">: </span>{data.program_studi} ({data.jenjang})
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Jalur &amp; Gelombang</span>
                      <span className="sm:col-span-2 text-slate-800">
                        <span className="hidden sm:inline">: </span>{data.jalur_pendaftaran || "Reguler"} • {data.gelombang} ({data.tahun_akademik})
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Keputusan Seleksi</span>
                      <span className="sm:col-span-2 font-extrabold text-emerald-800">
                        <span className="hidden sm:inline">: </span>{data.kelulusan_sah ? "DITERIMA / LOLOS SELEKSI" : data.status_label}
                      </span>
                    </div>
                    {data.tanggal_pengesahan && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                        <span className="text-slate-500">Tgl Penetapan</span>
                        <span className="sm:col-span-2 text-slate-700">
                          <span className="hidden sm:inline">: </span>
                          {new Date(data.tanggal_pengesahan).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-sky-700" />
                      <span>Kartu Tanda Bukti &amp; Peserta PMB</span>
                    </span>
                    <span className="font-mono font-bold text-xs bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-900">
                      {data.nomor_pendaftaran}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Nama Peserta</span>
                      <span className="sm:col-span-2 font-bold text-slate-900 uppercase break-words">
                        <span className="hidden sm:inline">: </span>{data.nama_lengkap}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Prodi Pilihan</span>
                      <span className="sm:col-span-2 font-bold text-slate-800 break-words">
                        <span className="hidden sm:inline">: </span>{data.program_studi} ({data.jenjang})
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Jalur Masuk</span>
                      <span className="sm:col-span-2 text-slate-800">
                        <span className="hidden sm:inline">: </span>{data.jalur_pendaftaran || "Reguler"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Gelombang / TA</span>
                      <span className="sm:col-span-2 text-slate-800">
                        <span className="hidden sm:inline">: </span>{data.gelombang} ({data.tahun_akademik})
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Status Administrasi</span>
                      <span className="sm:col-span-2 font-bold text-sky-900">
                        <span className="hidden sm:inline">: </span>{data.kartu_sah ? "Berkas & Administrasi Sah" : data.status_label}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-2">
                      <span className="text-slate-500">Kegunaan Kartu</span>
                      <span className="sm:col-span-2 text-slate-700">
                        <span className="hidden sm:inline">: </span>Bukti pendaftaran resmi &amp; identitas peserta ujian/wawancara PMB
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                <ShieldCheck className="w-4 h-4 text-[#0d3830] flex-shrink-0" />
                <span>
                  Dokumen ini dilengkapi pengesahan &amp; tanda tangan elektronik Panitia PMB STAI Cendekia Insani Situbondo.
                </span>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex justify-center">
            <Link
              href="/"
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda PMB STAICI</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VerifikasiDokumenPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
          <div className="flex items-center gap-3 text-slate-600 font-semibold text-sm">
            <RefreshCw className="w-5 h-5 animate-spin text-[#0d3830]" />
            <span>Memuat verifikasi dokumen...</span>
          </div>
        </div>
      }
    >
      <VerifikasiContent />
    </Suspense>
  );
}
